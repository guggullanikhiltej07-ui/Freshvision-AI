# FreshVision AI — Python FastAPI Backend

Complete FastAPI backend prepared for EfficientNet-B0 freshness classification, Grad-CAM visual explanations, SQLite history storage, and ReportLab/Pandas PDF & CSV report exports.

## Quick Start

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

Interactive Swagger documentation is available at `http://localhost:8000/docs`.

## Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/` | Health check and model readiness |
| POST | `/api/predict` | Upload produce image (`multipart/form-data`, field `image`) |
| POST | `/api/gradcam` | Regenerate Grad-CAM overlay for an inspection ID |
| GET | `/api/history` | List inspection records (supports `freshness`, `produce_type`) |
| GET | `/api/history/{id}` | Retrieve a single inspection |
| DELETE | `/api/history/{id}` | Delete an inspection record |
| GET | `/api/reports/pdf/{id}` | Download PDF report with original + Grad-CAM images |
| GET | `/api/reports/csv` | Export CSV report |
| GET | `/api/images/{filename}` | Serve uploaded or Grad-CAM image safely |

## Sample Request

```bash
curl -X POST http://localhost:8000/api/predict -F "image=@apple.jpg"
```

## Connecting the React Frontend

Set `VITE_API_BASE_URL=http://localhost:8000` in your frontend environment file to point Axios directly at this FastAPI server. Note that the live preview inside this workspace uses the integrated Express + Gemini Vision server on port 3000.
