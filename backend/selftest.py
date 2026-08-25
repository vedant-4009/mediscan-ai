"""
selftest.py
-----------
Local smoke test for the MediScan backend. Run this on a machine where the
dependencies from requirements.txt are installed to confirm the models load
and the prediction pipeline returns a well-formed result.

Usage:
    python selftest.py                 # uses a synthetic test image
    python selftest.py path/to/xray.png  # uses a real X-ray

It exits with code 0 on success, 1 on failure.
"""

import io
import sys
import json


def _make_synthetic_xray_bytes():
    """Create a simple grayscale chest-shaped test image (no real pathology)."""
    import numpy as np
    from PIL import Image

    h = w = 512
    yy, xx = np.mgrid[0:h, 0:w]
    cx, cy = w / 2, h / 2
    # two darker "lung" ellipses on a lighter background
    img = np.full((h, w), 90, dtype=np.float32)
    for sign in (-1, 1):
        ex = cx + sign * 120
        mask = ((xx - ex) / 90) ** 2 + ((yy - cy) / 160) ** 2 < 1
        img[mask] = 35
    img += np.random.normal(0, 6, size=img.shape)
    img = np.clip(img, 0, 255).astype("uint8")

    buf = io.BytesIO()
    Image.fromarray(img).save(buf, format="PNG")
    return buf.getvalue()


def main():
    if len(sys.argv) > 1:
        with open(sys.argv[1], "rb") as f:
            image_bytes = f.read()
        print(f"Using image: {sys.argv[1]} ({len(image_bytes)} bytes)")
    else:
        image_bytes = _make_synthetic_xray_bytes()
        print(f"Using synthetic test image ({len(image_bytes)} bytes)")

    from inference import engine

    print("\nModel status:")
    print(json.dumps(engine.status(), indent=2))

    print("\nRunning prediction...")
    result = engine.predict(image_bytes)

    # ---- validate the response shape ----
    required = ["diagnosis", "confidence", "recommendation", "heatmap",
                "predictions", "primary", "normal", "models"]
    missing = [k for k in required if k not in result]
    assert not missing, f"Missing keys in result: {missing}"
    assert isinstance(result["predictions"], list), "predictions must be a list"

    print("\n--- Result summary ---")
    print(f"Headline diagnosis : {result['diagnosis']} ({result['confidence']}%)")
    print(f"Normal             : {result['normal']}")
    print(f"Inference time     : {result.get('elapsedMs', '?')} ms")
    print(f"Heatmap generated  : {bool(result['heatmap'])}")
    print(f"Total pathologies  : {len(result['predictions'])}")
    print("\nTop findings:")
    for p in result["predictions"][:8]:
        flag = "  <== flagged" if p["flagged"] else ""
        print(f"  {p['label']:<28} {p['confidence']:>6.2f}%{flag}")

    print("\nSELF-TEST PASSED ✅")
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except AssertionError as e:
        print(f"\nSELF-TEST FAILED ❌  {e}")
        sys.exit(1)
    except Exception as e:  # noqa: BLE001
        print(f"\nSELF-TEST ERROR ❌  {type(e).__name__}: {e}")
        sys.exit(1)
