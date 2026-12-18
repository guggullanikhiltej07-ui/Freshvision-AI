import io
import numpy as np
from PIL import Image, UnidentifiedImageError
from tensorflow.keras.applications.efficientnet import preprocess_input
from fastapi import HTTPException
from config import settings


def load_and_preprocess_image(raw_bytes: bytes) -> tuple[Image.Image, np.ndarray]:
    try:
        image = Image.open(io.BytesIO(raw_bytes)).convert("RGB")
    except (UnidentifiedImageError, OSError) as exc:
        raise HTTPException(status_code=400, detail="Invalid or corrupted image file.") from exc

    resized = image.resize(settings.IMAGE_SIZE, Image.Resampling.BILINEAR)
    array = np.asarray(resized, dtype=np.float32)
    batch = np.expand_dims(array, axis=0)
    normalized = preprocess_input(batch)
    return image, normalized
