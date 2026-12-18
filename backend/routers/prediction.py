from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from sqlalchemy.orm import Session
from config import settings
from database import get_db
from models import Inspection
from schemas import GradcamRequest, GradcamResponse, PredictionResponse
from services.gradcam_service import generate_gradcam_overlay
from services.image_processing import load_and_preprocess_image
from services.prediction_service import prediction_service
from utils.validators import generate_unique_filename, safe_resolve_path, validate_upload

router = APIRouter(prefix="/api", tags=["Prediction"])


@router.post("/predict", response_model=PredictionResponse)
async def predict_freshness(image: UploadFile = File(...), db: Session = Depends(get_db)):
    raw_bytes = await image.read()
    ext = validate_upload(image, raw_bytes)
    _, preprocessed = load_and_preprocess_image(raw_bytes)

    produce_type, freshness, confidence, class_idx = prediction_service.predict(preprocessed)

    orig_filename = generate_unique_filename(ext, prefix="produce")
    orig_path = safe_resolve_path(settings.UPLOAD_DIR, orig_filename)
    orig_path.write_bytes(raw_bytes)

    grad_filename = generate_unique_filename(".jpg", prefix="gradcam")
    generate_gradcam_overlay(orig_path, preprocessed, class_idx, grad_filename)

    record = Inspection(
        image_filename=orig_filename,
        gradcam_filename=grad_filename,
        produce_type=produce_type,
        freshness=freshness,
        confidence=confidence,
    )
    db.add(record)
    db.commit()
    db.refresh(record)

    return PredictionResponse(
        success=True,
        inspection_id=record.id,
        produce_type=record.produce_type,
        freshness=record.freshness,
        confidence=record.confidence,
        original_image=f"/api/images/{orig_filename}",
        gradcam_image=f"/api/images/{grad_filename}",
        message="Inspection completed successfully",
    )


@router.post("/gradcam", response_model=GradcamResponse)
def regenerate_gradcam(payload: GradcamRequest, db: Session = Depends(get_db)):
    record = db.query(Inspection).filter(Inspection.id == payload.inspection_id).first()
    if not record:
        raise HTTPException(status_code=404, detail="Inspection not found.")
    orig_path = safe_resolve_path(settings.UPLOAD_DIR, record.image_filename)
    if not orig_path.exists():
        raise HTTPException(status_code=404, detail="Source image missing.")
    _, preprocessed = load_and_preprocess_image(orig_path.read_bytes())
    _, _, _, class_idx = prediction_service.predict(preprocessed)
    grad_filename = generate_unique_filename(".jpg", prefix="gradcam")
    generate_gradcam_overlay(orig_path, preprocessed, class_idx, grad_filename)
    record.gradcam_filename = grad_filename
    db.commit()
    return GradcamResponse(success=True, inspection_id=record.id, gradcam_image=f"/api/images/{grad_filename}")
