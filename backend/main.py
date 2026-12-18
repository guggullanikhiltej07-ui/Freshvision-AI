from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from config import settings
from database import Base, engine
from routers import history, prediction, reports
from utils.validators import safe_resolve_path

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title=settings.APP_NAME,
    description="AI-powered fruit and vegetable freshness detection API with EfficientNet-B0 and Grad-CAM.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)

app.include_router(prediction.router)
app.include_router(history.router)
app.include_router(reports.router)


@app.get("/")
def health_check():
    return {
        "status": "ok",
        "service": settings.APP_NAME,
        "model_ready": settings.MODEL_PATH.exists(),
    }


@app.get("/api/images/{filename}")
def get_image(filename: str):
    grad_path = safe_resolve_path(settings.GRADCAM_DIR, filename)
    if grad_path.exists():
        return FileResponse(grad_path)
    upload_path = safe_resolve_path(settings.UPLOAD_DIR, filename)
    if upload_path.exists():
        return FileResponse(upload_path)
    raise HTTPException(status_code=404, detail="Image not found.")
