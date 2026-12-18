from pathlib import Path
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    APP_NAME: str = "FreshVision AI Backend"
    BASE_DIR: Path = Path(__file__).resolve().parent
    UPLOAD_DIR: Path = BASE_DIR / "uploads"
    GRADCAM_DIR: Path = BASE_DIR / "gradcam"
    REPORTS_DIR: Path = BASE_DIR / "generated_reports"
    MODEL_DIR: Path = BASE_DIR / "ml_models" / "efficientnet_b0"
    MODEL_PATH: Path = MODEL_DIR / "freshvision_efficientnet_b0.keras"
    LABELS_PATH: Path = MODEL_DIR / "class_labels.json"
    DATABASE_URL: str = f"sqlite:///{(BASE_DIR / 'freshvision.db').as_posix()}"
    MAX_UPLOAD_SIZE_BYTES: int = 10 * 1024 * 1024
    ALLOWED_EXTENSIONS: tuple[str, ...] = (".jpg", ".jpeg", ".png")
    ALLOWED_ORIGINS: list[str] = ["http://localhost:3000", "http://127.0.0.1:3000", "http://localhost:5173"]
    IMAGE_SIZE: tuple[int, int] = (224, 224)

    model_config = {"env_prefix": "FRESHVISION_", "env_file": ".env", "extra": "ignore"}


settings = Settings()

for directory in (settings.UPLOAD_DIR, settings.GRADCAM_DIR, settings.REPORTS_DIR, settings.MODEL_DIR):
    directory.mkdir(parents=True, exist_ok=True)
