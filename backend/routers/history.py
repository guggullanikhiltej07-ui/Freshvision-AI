from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from database import get_db
from models import Inspection
from schemas import InspectionOut

router = APIRouter(prefix="/api", tags=["History"])


def _serialize(r: Inspection) -> InspectionOut:
    return InspectionOut(
        id=r.id,
        produce_type=r.produce_type,
        freshness=r.freshness,
        confidence=r.confidence,
        image_filename=r.image_filename,
        gradcam_filename=r.gradcam_filename,
        original_image=f"/api/images/{r.image_filename}",
        gradcam_image=f"/api/images/{r.gradcam_filename}",
        created_at=r.created_at,
    )


@router.get("/history", response_model=list[InspectionOut])
def list_history(
    freshness: str | None = Query(default=None),
    produce_type: str | None = Query(default=None),
    db: Session = Depends(get_db),
):
    query = db.query(Inspection)
    if freshness and freshness.lower() != "all":
        query = query.filter(Inspection.freshness.ilike(freshness))
    if produce_type and produce_type.lower() != "all":
        query = query.filter(Inspection.produce_type.ilike(f"%{produce_type}%"))
    records = query.order_by(Inspection.created_at.desc()).all()
    return [_serialize(r) for r in records]


@router.get("/history/{inspection_id}", response_model=InspectionOut)
def get_history_item(inspection_id: int, db: Session = Depends(get_db)):
    record = db.query(Inspection).filter(Inspection.id == inspection_id).first()
    if not record:
        raise HTTPException(status_code=404, detail="Inspection record not found.")
    return _serialize(record)


@router.delete("/history/{inspection_id}")
def delete_history_item(inspection_id: int, db: Session = Depends(get_db)):
    record = db.query(Inspection).filter(Inspection.id == inspection_id).first()
    if not record:
        raise HTTPException(status_code=404, detail="Inspection record not found.")
    db.delete(record)
    db.commit()
    return {"success": True, "deleted_id": inspection_id}
