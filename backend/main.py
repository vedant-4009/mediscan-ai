"""
main.py
-------
FastAPI application exposing the MediScan hybrid inference engine.

Endpoints
    GET  /health    -> liveness + model-load status
    GET  /diseases  -> catalogue of conditions the app can report
    POST /predict   -> analyse an uploaded chest X-ray

The /predict response is backwards-compatible with the original app
(``diagnosis``, ``confidence``, ``recommendation``, ``heatmap``) and adds
the richer multi-disease fields (``predictions``, ``primary``, ``normal``,
``models``, ``quality``).
"""

import logging

from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from inference import engine, predict_image
from diseases import list_supported
from utils import InvalidImageError, assess_image_quality

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("mediscan")

# Reject absurdly large uploads early (15 MB is plenty for an X-ray).
MAX_UPLOAD_BYTES = 15 * 1024 * 1024

app = FastAPI(
    title="MediScan AI",
    description="Multi-disease chest X-ray analysis (educational/research use).",
    version="2.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health_check():
    """Liveness probe plus which models actually loaded."""
    try:
        status = engine.status()
    except Exception as e:  # noqa: BLE001
        status = {"error": str(e)}
    return {"status": "MediScan AI is running!", "models": status}


@app.get("/diseases")
def diseases():
    """Return the catalogue of supported findings."""
    supported = list_supported()
    return {"count": len(supported), "diseases": supported}


@app.post("/predict")
async def predict(file: UploadFile = File(...)):
    # ---- basic request validation -------------------------------------
    if file is None:
        raise HTTPException(status_code=400, detail="No file was uploaded.")

    content_type = (file.content_type or "").lower()
    if content_type and not content_type.startswith("image/"):
        raise HTTPException(
            status_code=400,
            detail=(
                f"Unsupported file type '{file.content_type}'. "
                "Please upload a PNG or JPG image."
            ),
        )

    image_bytes = await file.read()
    if not image_bytes:
        raise HTTPException(status_code=400, detail="The uploaded file is empty.")
    if len(image_bytes) > MAX_UPLOAD_BYTES:
        raise HTTPException(
            status_code=413,
            detail="Image is too large. Please upload a file under 15 MB.",
        )

    # ---- quality assessment (never blocks, only warns) ----------------
    try:
        quality = assess_image_quality(image_bytes)
    except InvalidImageError as e:
        raise HTTPException(status_code=400, detail=str(e))

    # ---- inference -----------------------------------------------------
    try:
        result = predict_image(image_bytes)
    except InvalidImageError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except RuntimeError as e:
        # No models available / not installed.
        logger.error("Prediction unavailable: %s", e)
        raise HTTPException(status_code=503, detail=str(e))
    except Exception as e:  # noqa: BLE001
        logger.exception("Unexpected prediction error")
        raise HTTPException(
            status_code=500,
            detail=f"Failed to analyse the image: {e}",
        )

    result["quality"] = quality
    result["filename"] = file.filename
    return result


if __name__ == "__main__":
    # Convenience entry point:  python main.py
    import uvicorn

    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=False)
