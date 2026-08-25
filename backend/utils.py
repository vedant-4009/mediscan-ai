"""
utils.py
--------
Image loading, validation and preprocessing helpers.

Two preprocessing pipelines are provided:

* ``preprocess_image``      -> the original Keras / VGG16 pipeline
                               (224x224x3, scaled to [0, 1]).  UNCHANGED so the
                               existing pneumonia model keeps working.
* ``preprocess_for_xrv``    -> the TorchXRayVision pipeline (1x1x224x224,
                               scaled to the [-1024, 1024] range the pretrained
                               DenseNet expects).

Heavy ML imports (torch / torchxrayvision) are done lazily *inside* the
functions that need them so that importing this module stays cheap and so a
missing optional dependency never crashes the whole server.
"""

import io
import numpy as np
from PIL import Image, UnidentifiedImageError


class InvalidImageError(ValueError):
    """Raised when an uploaded file cannot be read as an image."""


# ---------------------------------------------------------------------------
# Loading & validation
# ---------------------------------------------------------------------------
def load_pil_image(image_bytes: bytes) -> Image.Image:
    """
    Open raw bytes as a PIL image, raising :class:`InvalidImageError` for
    anything that is not a decodable image. Handles truncated / corrupt files.
    """
    if not image_bytes:
        raise InvalidImageError("The uploaded file is empty.")
    try:
        img = Image.open(io.BytesIO(image_bytes))
        img.load()  # force decode now so corrupt files fail here
    except (UnidentifiedImageError, OSError, ValueError) as exc:
        raise InvalidImageError(
            "The uploaded file could not be read as an image. "
            "Please upload a valid PNG or JPG X-ray."
        ) from exc
    return img


def preprocess_image(image_bytes: bytes) -> np.ndarray:
    """Keras / VGG16 pipeline: (1, 224, 224, 3) float in [0, 1]."""
    image = load_pil_image(image_bytes).convert("RGB")
    image = image.resize((224, 224))
    image_array = np.array(image) / 255.0
    image_array = np.expand_dims(image_array, axis=0)
    return image_array


def to_grayscale_array(image_bytes: bytes) -> np.ndarray:
    """Return the image as a 2-D grayscale uint8 array (H, W)."""
    image = load_pil_image(image_bytes).convert("L")
    return np.array(image)


def preprocess_for_xrv(image_bytes: bytes):
    """
    TorchXRayVision pipeline.

    Returns a torch tensor of shape (1, 1, 224, 224) normalised to the
    [-1024, 1024] range used by the pretrained models.

    torch / torchvision / torchxrayvision are imported lazily.
    """
    import torch
    import torchvision
    import torchxrayvision as xrv

    arr = to_grayscale_array(image_bytes).astype(np.float32)  # (H, W), 0-255

    # xrv.datasets.normalize maps a [0, maxval] image to [-1024, 1024].
    arr = xrv.datasets.normalize(arr, 255)

    arr = arr[None, ...]  # add channel dim -> (1, H, W)

    transform = torchvision.transforms.Compose(
        [
            xrv.datasets.XRayCenterCrop(),
            xrv.datasets.XRayResizer(224),
        ]
    )
    arr = transform(arr)  # (1, 224, 224)

    tensor = torch.from_numpy(arr).unsqueeze(0)  # (1, 1, 224, 224)
    return tensor.float()


# ---------------------------------------------------------------------------
# Quality assessment (used for graceful "low quality image" warnings)
# ---------------------------------------------------------------------------
def assess_image_quality(image_bytes: bytes) -> dict:
    """
    Cheap heuristics to warn about images that are unlikely to give a
    reliable result (too small, near-blank, or extremely low contrast).

    This never blocks a prediction — it only surfaces warnings the API can
    pass on to the user.
    """
    image = load_pil_image(image_bytes).convert("L")
    width, height = image.size
    arr = np.asarray(image, dtype=np.float32)

    contrast = float(arr.std())
    mean_intensity = float(arr.mean())

    warnings = []
    if min(width, height) < 100:
        warnings.append(
            "Image resolution is very low (under 100px). Results may be unreliable."
        )
    if contrast < 12:
        warnings.append(
            "Image has very low contrast and may not be a diagnostic X-ray."
        )
    if mean_intensity > 245 or mean_intensity < 8:
        warnings.append(
            "Image appears almost blank (over- or under-exposed)."
        )

    return {
        "width": width,
        "height": height,
        "contrast_std": round(contrast, 2),
        "mean_intensity": round(mean_intensity, 2),
        "warnings": warnings,
    }
