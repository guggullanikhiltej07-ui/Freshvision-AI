from pathlib import Path
import cv2
import numpy as np
import tensorflow as tf
from config import settings
from services.prediction_service import prediction_service


def _find_last_conv_layer(model: tf.keras.Model) -> str:
    for layer in reversed(model.layers):
        if isinstance(layer, (tf.keras.layers.Conv2D, tf.keras.layers.DepthwiseConv2D)):
            return layer.name
    # Fallback for EfficientNet top activation layer
    for candidate in ("top_conv", "block7a_project_conv"):
        try:
            model.get_layer(candidate)
            return candidate
        except ValueError:
            continue
    raise ValueError("No convolutional layer found in EfficientNet-B0 model for Grad-CAM.")


def generate_gradcam_overlay(
    original_path: Path,
    preprocessed_batch: np.ndarray,
    class_idx: int,
    output_filename: str,
) -> Path:
    model = prediction_service.model
    last_conv_name = _find_last_conv_layer(model)

    grad_model = tf.keras.models.Model(
        inputs=model.inputs,
        outputs=[model.get_layer(last_conv_name).output, model.output],
    )

    with tf.GradientTape() as tape:
        conv_outputs, predictions = grad_model(preprocessed_batch)
        loss = predictions[:, class_idx]

    grads = tape.gradient(loss, conv_outputs)
    pooled_grads = tf.reduce_mean(grads, axis=(0, 1, 2))
    conv_map = conv_outputs[0]
    heatmap = conv_map @ pooled_grads[..., tf.newaxis]
    heatmap = tf.squeeze(heatmap)
    heatmap = tf.maximum(heatmap, 0) / (tf.math.reduce_max(heatmap) + 1e-8)
    heatmap_np = heatmap.numpy()

    original_bgr = cv2.imread(str(original_path))
    if original_bgr is None:
        raise ValueError("Could not read original image for Grad-CAM overlay.")

    resized_map = cv2.resize(heatmap_np, (original_bgr.shape[1], original_bgr.shape[0]))
    colored_map = cv2.applyColorMap(np.uint8(255 * resized_map), cv2.COLORMAP_JET)
    overlay = cv2.addWeighted(original_bgr, 0.58, colored_map, 0.42, 0)

    out_path = settings.GRADCAM_DIR / output_filename
    cv2.imwrite(str(out_path), overlay)
    return out_path
