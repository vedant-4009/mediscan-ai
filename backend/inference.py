"""
model.py
--------
The MediScan hybrid inference engine.

It combines two *real* models:

1. **Multi-disease engine** — TorchXRayVision ``densenet121-res224-all``,
   a DenseNet-121 pretrained on a union of large public chest-X-ray datasets
   (NIH ChestX-ray14, CheXpert, MIMIC-CXR, PadChest, …). It outputs an
   independent probability for up to 18 pathologies.

2. **Pneumonia specialist** — the project's original Keras / VGG16 binary
   classifier (``model/mediscan_model.h5``), kept as a dedicated second
   opinion for pneumonia.

Both models are loaded lazily and independently. If one fails to load
(e.g. a dependency is missing) the engine still serves predictions from the
other, and reports the problem in the response metadata rather than crashing.

A module-level ``predict_image`` function and ``model`` object are exported
for backwards compatibility with the original code base.
"""

import os
import threading
import time

from diseases import (
    DISEASE_INFO,
    friendly_name,
    describe,
    category_of,
    build_recommendation,
)

MODEL_DIR = os.path.join(os.path.dirname(__file__), "model")
KERAS_MODEL_PATH = os.path.join(MODEL_DIR, "mediscan_model.h5")

# Probability (0-1) at or above which a finding is considered "flagged".
# Configurable via env var without touching code.
DETECTION_THRESHOLD = float(os.environ.get("MEDISCAN_THRESHOLD", "0.5"))

# TorchXRayVision weight set to use. Kept configurable for easy swapping.
XRV_WEIGHTS = os.environ.get("MEDISCAN_XRV_WEIGHTS", "densenet121-res224-all")


class MediScanEngine:
    """Loads and runs the hybrid model set (thread-safe, lazy)."""

    def __init__(self):
        self._lock = threading.Lock()
        self._loaded = False
        self.xrv_model = None
        self.xrv_pathologies = []
        self.xrv_error = None
        self.keras_model = None
        self.keras_error = None

    # -- loading ---------------------------------------------------------
    def load(self):
        if self._loaded:
            return
        with self._lock:
            if self._loaded:
                return
            self._load_xrv()
            self._load_keras()
            self._loaded = True

    def _load_xrv(self):
        try:
            import torchxrayvision as xrv

            model = xrv.models.DenseNet(weights=XRV_WEIGHTS)
            model.eval()
            self.xrv_model = model
            # Keep only the named pathologies this weight set actually predicts.
            self.xrv_pathologies = list(model.pathologies)
            named = [p for p in self.xrv_pathologies if p]
            print(
                f"[MediScan] TorchXRayVision '{XRV_WEIGHTS}' loaded "
                f"({len(named)} pathologies)."
            )
        except Exception as e:  # noqa: BLE001
            self.xrv_error = str(e)
            print(f"[MediScan] TorchXRayVision model failed to load: {e}")

    def _load_keras(self):
        try:
            if not os.path.exists(KERAS_MODEL_PATH):
                self.keras_error = "mediscan_model.h5 not found"
                print(f"[MediScan] Keras model not found at {KERAS_MODEL_PATH}")
                return
            import tensorflow as tf

            self.keras_model = tf.keras.models.load_model(KERAS_MODEL_PATH)
            print("[MediScan] Keras pneumonia specialist loaded.")
        except Exception as e:  # noqa: BLE001
            self.keras_error = str(e)
            print(f"[MediScan] Keras pneumonia model failed to load: {e}")

    # -- status ----------------------------------------------------------
    def status(self):
        self.load()
        return {
            "multiDiseaseModel": {
                "name": f"TorchXRayVision DenseNet ({XRV_WEIGHTS})",
                "loaded": self.xrv_model is not None,
                "error": self.xrv_error,
                "pathologyCount": len([p for p in self.xrv_pathologies if p]),
            },
            "pneumoniaSpecialist": {
                "name": "Keras VGG16 CNN (pneumonia binary)",
                "loaded": self.keras_model is not None,
                "error": self.keras_error,
            },
            "detectionThreshold": DETECTION_THRESHOLD,
        }

    # -- inference -------------------------------------------------------
    def _run_xrv(self, image_bytes):
        """Return a sorted list of prediction dicts + the raw pathology order."""
        import torch
        from utils import preprocess_for_xrv

        tensor = preprocess_for_xrv(image_bytes)
        with torch.no_grad():
            out = self.xrv_model(tensor)[0]
        probs = out.detach().cpu().numpy().tolist()

        preds = []
        for name, p in zip(self.xrv_pathologies, probs):
            if not name:  # skip pathologies this weight set doesn't predict
                continue
            pct = round(float(p) * 100, 2)
            preds.append(
                {
                    "id": name,
                    "label": friendly_name(name),
                    "confidence": pct,
                    "probability": round(float(p), 4),
                    "flagged": float(p) >= DETECTION_THRESHOLD,
                    "category": category_of(name),
                    "description": describe(name),
                }
            )
        preds.sort(key=lambda d: d["confidence"], reverse=True)
        return preds

    def _run_keras(self, image_bytes):
        from utils import preprocess_image

        processed = preprocess_image(image_bytes)
        pred = self.keras_model.predict(processed, verbose=0)
        conf = float(pred[0][0])
        if conf >= 0.5:
            label, score = "PNEUMONIA", conf * 100.0
        else:
            label, score = "NORMAL", (1.0 - conf) * 100.0
        return {
            "name": "Keras VGG16 CNN (pneumonia binary)",
            "type": "binary",
            "label": label,
            "confidence": round(score, 2),
            "pneumoniaProbability": round(conf * 100.0, 2),
        }

    def predict(self, image_bytes):
        """
        Run the hybrid pipeline on raw image bytes.

        Returns a dict that is backwards-compatible with the original API
        (``diagnosis``, ``confidence``, ``recommendation``, ``heatmap``) and
        adds the richer multi-disease fields (``predictions``, ``primary``,
        ``normal``, ``models``).
        """
        self.load()
        if self.xrv_model is None and self.keras_model is None:
            raise RuntimeError(
                "No models are available. Check the server logs — the ML "
                "dependencies may not be installed or the model weights may "
                "be missing. Errors: "
                f"xrv={self.xrv_error!r}, keras={self.keras_error!r}"
            )

        started = time.time()
        result = {
            "diagnosis": "NORMAL",
            "confidence": 0.0,
            "recommendation": "",
            "heatmap": "",
            "predictions": [],
            "primary": None,
            "normal": True,
            "models": {},
        }

        # -- Multi-disease (TorchXRayVision) -----------------------------
        top_index = None
        preds = []
        if self.xrv_model is not None:
            preds = self._run_xrv(image_bytes)
            result["predictions"] = preds
            result["models"]["multiDisease"] = {
                "name": f"TorchXRayVision DenseNet ({XRV_WEIGHTS})",
                "type": "multi-label",
                "pathologyCount": len(preds),
            }
            if preds:
                top = preds[0]
                try:
                    top_index = self.xrv_pathologies.index(top["id"])
                except ValueError:
                    top_index = None

        # -- Pneumonia specialist (Keras) --------------------------------
        pneumonia_specialist = None
        if self.keras_model is not None:
            try:
                pneumonia_specialist = self._run_keras(image_bytes)
                result["models"]["pneumoniaSpecialist"] = pneumonia_specialist
            except Exception as e:  # noqa: BLE001
                result["models"]["pneumoniaSpecialist"] = {"error": str(e)}

        # -- Headline diagnosis (back-compat) ----------------------------
        flagged = [p for p in preds if p["flagged"]]
        if preds:
            if flagged:
                result["diagnosis"] = flagged[0]["label"]
                result["confidence"] = flagged[0]["confidence"]
                result["normal"] = False
            else:
                result["diagnosis"] = "No significant findings"
                result["confidence"] = preds[0]["confidence"]
                result["normal"] = True
            result["primary"] = {
                "id": preds[0]["id"],
                "label": preds[0]["label"],
                "confidence": preds[0]["confidence"],
                "flagged": preds[0]["flagged"],
            }
            result["recommendation"] = build_recommendation(
                flagged, pneumonia_specialist
            )
        elif pneumonia_specialist and "label" in pneumonia_specialist:
            # Only the Keras model is available.
            label = pneumonia_specialist["label"]
            result["diagnosis"] = label
            result["confidence"] = pneumonia_specialist["confidence"]
            result["normal"] = label == "NORMAL"
            result["primary"] = {
                "id": label,
                "label": "Pneumonia" if label == "PNEUMONIA" else "Normal",
                "confidence": pneumonia_specialist["confidence"],
                "flagged": label == "PNEUMONIA",
            }
            result["recommendation"] = (
                "Pneumonia detected by the dedicated model. Please consult a "
                "doctor for confirmation."
                if label == "PNEUMONIA"
                else "No signs of pneumonia detected by the dedicated model."
            )

        # -- Grad-CAM explanation ----------------------------------------
        if self.xrv_model is not None and top_index is not None:
            from gradcam import generate_gradcam_torch

            result["heatmap"] = generate_gradcam_torch(
                image_bytes, self.xrv_model, top_index
            )
        elif self.keras_model is not None:
            from gradcam import generate_gradcam

            result["heatmap"] = generate_gradcam(image_bytes, self.keras_model)

        result["elapsedMs"] = int((time.time() - started) * 1000)
        return result


# ---------------------------------------------------------------------------
# Module-level singleton + backwards-compatible helpers
# ---------------------------------------------------------------------------
engine = MediScanEngine()

# ``model`` used to be the raw Keras model. Some old code (e.g. main.py's
# original Grad-CAM call) referenced it. We now expose the engine instead;
# main.py has been updated to use the engine directly.
model = engine


def predict_image(image_bytes):
    """Backwards-compatible entry point returning the full hybrid result."""
    return engine.predict(image_bytes)
