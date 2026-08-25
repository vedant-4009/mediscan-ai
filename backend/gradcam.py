"""
gradcam.py
----------
Grad-CAM heat-map generation.

Two implementations are provided:

* ``generate_gradcam``        -> the ORIGINAL Keras / VGG16 implementation,
                                 kept unchanged so the pneumonia model keeps
                                 producing the same explanations it always did.
* ``generate_gradcam_torch``  -> a Grad-CAM for the TorchXRayVision DenseNet,
                                 targeting whichever pathology the multi-disease
                                 model considered most likely.

Both return a base64-encoded JPEG (heat-map overlaid on the X-ray) or an
empty string on failure, so a Grad-CAM problem never breaks a prediction.
"""

import base64

import numpy as np
import cv2

from utils import preprocess_image, to_grayscale_array


# ---------------------------------------------------------------------------
# Original Keras / VGG16 Grad-CAM  (pneumonia specialist)  — unchanged behaviour
# ---------------------------------------------------------------------------
def generate_gradcam(image_bytes, model):
    try:
        import tensorflow as tf

        processed = preprocess_image(image_bytes)
        _ = model(processed)
        last_conv_layer = model.get_layer("vgg16").get_layer("block5_conv3")
        grad_model = tf.keras.models.Model(
            inputs=model.inputs,
            outputs=[last_conv_layer.output, model.output],
        )
        with tf.GradientTape() as tape:
            conv_outputs, predictions = grad_model(processed)
            loss = predictions[:, 0]
        grads = tape.gradient(loss, conv_outputs)
        pooled_grads = tf.reduce_mean(grads, axis=(0, 1, 2))
        conv_outputs = conv_outputs[0]
        heatmap = conv_outputs @ pooled_grads[..., tf.newaxis]
        heatmap = tf.squeeze(heatmap)
        heatmap = tf.maximum(heatmap, 0) / (tf.math.reduce_max(heatmap) + 1e-8)
        heatmap = heatmap.numpy()
        nparr = np.frombuffer(image_bytes, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        img = cv2.resize(img, (224, 224))
        heatmap_resized = cv2.resize(heatmap, (224, 224))
        heatmap_colored = cv2.applyColorMap(
            np.uint8(255 * heatmap_resized), cv2.COLORMAP_JET
        )
        superimposed = cv2.addWeighted(img, 0.6, heatmap_colored, 0.4, 0)
        _, buffer = cv2.imencode(".jpg", superimposed)
        return base64.b64encode(buffer).decode("utf-8")
    except Exception as e:  # noqa: BLE001 - explanations are best-effort
        print(f"Gradcam error: {e}")
        return ""


# ---------------------------------------------------------------------------
# TorchXRayVision DenseNet Grad-CAM  (multi-disease)
# ---------------------------------------------------------------------------
def _xrv_base_image(image_bytes):
    """
    Reconstruct the exact view the DenseNet 'saw' (centre-cropped square,
    resized to 224) as a 3-channel BGR uint8 image so the heat-map lines up.
    """
    gray = to_grayscale_array(image_bytes)  # (H, W) uint8
    h, w = gray.shape
    side = min(h, w)
    top = (h - side) // 2
    left = (w - side) // 2
    cropped = gray[top: top + side, left: left + side]
    resized = cv2.resize(cropped, (224, 224))
    return cv2.cvtColor(resized, cv2.COLOR_GRAY2BGR)


def generate_gradcam_torch(image_bytes, model, target_index):
    """
    Grad-CAM for the TorchXRayVision DenseNet.

    Parameters
    ----------
    image_bytes : bytes
        The raw uploaded image.
    model : torch.nn.Module
        A loaded ``xrv.models.DenseNet`` instance.
    target_index : int
        Index into ``model.pathologies`` for the class to explain (usually
        the top prediction).
    """
    try:
        import torch
        from utils import preprocess_for_xrv

        model.eval()

        tensor = preprocess_for_xrv(image_bytes)  # (1, 1, 224, 224)
        tensor.requires_grad_(True)

        # The last convolutional stage of the DenseNet is ``model.features``
        # (output shape ~ (1, 1024, 7, 7)).
        target_layer = getattr(model, "features", None)
        if target_layer is None:
            return ""

        captured = {}

        def forward_hook(_module, _inputs, output):
            captured["activation"] = output
            output.retain_grad()

        handle = target_layer.register_forward_hook(forward_hook)
        try:
            output = model(tensor)  # (1, num_pathologies), sigmoid probs
            if target_index is None or target_index >= output.shape[1]:
                target_index = int(torch.argmax(output[0]).item())
            score = output[0, target_index]

            model.zero_grad(set_to_none=True)
            score.backward()
        finally:
            handle.remove()

        activation = captured.get("activation")
        if activation is None or activation.grad is None:
            return ""

        acts = activation.detach()[0]      # (K, h, w)
        grads = activation.grad.detach()[0]  # (K, h, w)
        weights = grads.mean(dim=(1, 2))   # (K,)
        cam = torch.relu((weights[:, None, None] * acts).sum(dim=0))  # (h, w)
        cam = cam / (cam.max() + 1e-8)
        cam = cam.cpu().numpy()

        base = _xrv_base_image(image_bytes)  # (224, 224, 3) BGR
        cam_resized = cv2.resize(cam, (base.shape[1], base.shape[0]))
        cam_colored = cv2.applyColorMap(
            np.uint8(255 * cam_resized), cv2.COLORMAP_JET
        )
        superimposed = cv2.addWeighted(base, 0.6, cam_colored, 0.4, 0)
        ok, buffer = cv2.imencode(".jpg", superimposed)
        if not ok:
            return ""
        return base64.b64encode(buffer).decode("utf-8")
    except Exception as e:  # noqa: BLE001 - explanations are best-effort
        print(f"Torch Grad-CAM error: {e}")
        return ""
