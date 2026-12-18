import json
from pathlib import Path
import numpy as np
import tensorflow as tf
from fastapi import HTTPException
from config import settings


class PredictionService:
    def __init__(self) -> None:
        self._model: tf.keras.Model | None = None
        self._labels: list[str] = []

    def load_model(self) -> None:
        if self._model is not None:
            return
        if not settings.MODEL_PATH.exists():
            raise HTTPException(
                status_code=503,
                detail=(
                    f"Trained EfficientNet-B0 model weights not found at {settings.MODEL_PATH.name}. "
                    "See backend/ml_models/efficientnet_b0/README.md for setup instructions."
                ),
            )
        if not settings.LABELS_PATH.exists():
            raise HTTPException(
                status_code=503,
                detail=f"Class labels file not found at {settings.LABELS_PATH.name}.",
            )
        with Path(settings.LABELS_PATH).open("r", encoding="utf-8") as fh:
            data = json.load(fh)
        if not isinstance(data, list) or not all(isinstance(item, str) for item in data):
            raise HTTPException(status_code=500, detail="class_labels.json must be a JSON array of label strings.")
        self._labels = data
        self._model = tf.keras.models.load_model(str(settings.MODEL_PATH))

    @property
    def model(self) -> tf.keras.Model:
        self.load_model()
        assert self._model is not None
        return self._model

    def predict(self, preprocessed_batch: np.ndarray) -> tuple[str, str, float, int]:
        preds = self.model.predict(preprocessed_batch, verbose=0)[0]
        class_idx = int(np.argmax(preds))
        confidence = round(float(preds[class_idx]) * 100.0, 2)
        raw_label = self._labels[class_idx] if class_idx < len(self._labels) else "Unknown"
        produce_type, freshness = self._parse_label(raw_label)
        return produce_type, freshness, confidence, class_idx

    @staticmethod
    def _parse_label(label: str) -> tuple[str, str]:
        cleaned = label.strip().replace("-", "_")
        lower = cleaned.lower()
        if lower.startswith("fresh_"):
            return cleaned[6:].replace("_", " ").title(), "Fresh"
        if lower.startswith("rotten_"):
            return cleaned[7:].replace("_", " ").title(), "Rotten"
        if "rotten" in lower:
            return cleaned.replace("rotten", "").replace("_", " ").strip().title() or "Produce", "Rotten"
        return cleaned.replace("fresh", "").replace("_", " ").strip().title() or "Produce", "Fresh"


prediction_service = PredictionService()
