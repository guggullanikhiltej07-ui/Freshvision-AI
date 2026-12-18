from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from database import get_db
from models import Inspection
from services.report_service import generate_csv_report, generate_pdf_report

router = APIRouter(prefix="/api/reports", tags=["Reports"])


@router.get("/pdf/{inspection_id}")
def download_pdf(inspection_id: int, db: Session = Depends(get_db)):
    record = db.query(Inspection).filter(Inspection.id == inspection_id).first()
    if not record:
        raise HTTPException(status_code=404, detail="Inspection record not found.")
    pdf_stream = generate_pdf_report(record)
    return StreamingResponse(
        pdf_stream,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="FreshVision_{record.id}.pdf"'},
    )


@router.get("/csv")
def download_csv(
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
    csv_stream = generate_csv_report(records)
    return StreamingResponse(
        csv_stream,
        media_type="text/csv",
        headers={"Content-Disposition": 'attachment; filename="FreshVision_Inspections.csv"'},
    )
