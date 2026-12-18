from datetime import datetime
from pydantic import BaseModel, ConfigDict


class InspectionBase(BaseModel):
    produce_type: str
    freshness: str
    confidence: float


class InspectionOut(InspectionBase):
    id: int
    image_filename: str
    gradcam_filename: str
    original_image: str
    gradcam_image: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class PredictionResponse(BaseModel):
    success: bool
    inspection_id: int
    produce_type: str
    freshness: str
    confidence: float
    original_image: str
    gradcam_image: str
    message: str


class GradcamRequest(BaseModel):
    inspection_id: int


class GradcamResponse(BaseModel):
    success: bool
    inspection_id: int
    gradcam_image: str
