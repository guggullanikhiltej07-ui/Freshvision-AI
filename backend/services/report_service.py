from io import BytesIO
import pandas as pd
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.pdfgen import canvas
from config import settings
from models import Inspection


def generate_pdf_report(record: Inspection) -> BytesIO:
    buffer = BytesIO()
    pdf = canvas.Canvas(buffer, pagesize=A4)
    width, height = A4

    pdf.setFillColor(colors.HexColor("#166534"))
    pdf.rect(0, height - 30 * mm, width, 30 * mm, fill=1, stroke=0)
    pdf.setFillColor(colors.white)
    pdf.setFont("Helvetica-Bold", 20)
    pdf.drawString(20 * mm, height - 15 * mm, "FreshVision AI")
    pdf.setFont("Helvetica", 10)
    pdf.drawString(20 * mm, height - 22 * mm, f"Inspection Report #{record.id}")

    y = height - 48 * mm
    pdf.setFillColor(colors.HexColor("#1F2937"))
    pdf.setFont("Helvetica-Bold", 14)
    pdf.drawString(20 * mm, y, f"Produce: {record.produce_type}")
    y -= 8 * mm

    status_hex = "#15803D" if record.freshness == "Fresh" else "#DC2626"
    pdf.setFillColor(colors.HexColor(status_hex))
    pdf.setFont("Helvetica-Bold", 13)
    pdf.drawString(20 * mm, y, f"Freshness Status: {record.freshness.upper()}  ({record.confidence:.2f}%)")
    y -= 8 * mm
    pdf.setFillColor(colors.HexColor("#4B5563"))
    pdf.setFont("Helvetica", 10)
    pdf.drawString(20 * mm, y, f"Inspected: {record.created_at.strftime('%Y-%m-%d %H:%M UTC')}")

    orig_path = settings.UPLOAD_DIR / record.image_filename
    grad_path = settings.GRADCAM_DIR / record.gradcam_filename
    img_y = y - 82 * mm
    if orig_path.exists():
        pdf.drawImage(str(orig_path), 20 * mm, img_y, width=80 * mm, height=70 * mm, preserveAspectRatio=True)
    if grad_path.exists():
        pdf.drawImage(str(grad_path), 110 * mm, img_y, width=80 * mm, height=70 * mm, preserveAspectRatio=True)

    pdf.setFont("Helvetica", 9)
    pdf.setFillColor(colors.HexColor("#6B7280"))
    pdf.drawCentredString(60 * mm, img_y - 6 * mm, "Original Image")
    pdf.drawCentredString(150 * mm, img_y - 6 * mm, "Grad-CAM Heatmap")

    pdf.showPage()
    pdf.save()
    buffer.seek(0)
    return buffer


def _neutralize_formula(val: object) -> str:
    text = str(val or "")
    stripped = text.lstrip(" \t\r")
    if stripped.startswith(("=", "+", "-", "@")):
        return f"'{text}"
    return text


def generate_csv_report(records: list[Inspection]) -> BytesIO:
    rows = [
        {
            "Inspection ID": r.id,
            "Produce Name": _neutralize_formula(r.produce_type),
            "Freshness Status": _neutralize_formula(r.freshness),
            "Confidence Score (%)": round(r.confidence, 2),
            "Inspection Date": r.created_at.isoformat(),
            "Image Filename": _neutralize_formula(r.image_filename),
        }
        for r in records
    ]
    df = pd.DataFrame(rows)
    out = BytesIO()
    df.to_csv(out, index=False, encoding="utf-8")
    out.seek(0)
    return out
