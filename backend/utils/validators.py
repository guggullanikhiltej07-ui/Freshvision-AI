import re
import uuid
from pathlib import Path
from fastapi import HTTPException, UploadFile
from config import settings

SAFE_FILENAME_RE = re.compile(r"^[a-zA-Z0-9._-]+$")


def validate_upload(file: UploadFile, content: bytes) -> str:
    if not file.filename:
        raise HTTPException(status_code=400, detail="Missing uploaded filename.")
    ext = Path(file.filename).suffix.lower()
    if ext not in settings.ALLOWED_EXTENSIONS:
        raise HTTPException(status_code=400, detail="Only JPG, JPEG, and PNG files are allowed.")
    if len(content) == 0:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")
    if len(content) > settings.MAX_UPLOAD_SIZE_BYTES:
        raise HTTPException(status_code=400, detail="Uploaded file exceeds 10 MB limit.")

    is_jpeg = content[:3] == b"\xff\xd8\xff"
    is_png = content[:8] == b"\x89PNG\r\n\x1a\n"
    if not (is_jpeg or is_png):
        raise HTTPException(status_code=400, detail="File signature does not match JPG or PNG.")
    return ".png" if is_png else ".jpg"


def generate_unique_filename(ext: str, prefix: str = "fv") -> str:
    return f"{prefix}_{uuid.uuid4().hex}{ext}"


def safe_resolve_path(base_dir: Path, filename: str) -> Path:
    if not filename or not SAFE_FILENAME_RE.match(filename):
        raise HTTPException(status_code=400, detail="Invalid filename.")
    resolved_base = base_dir.resolve()
    resolved = (resolved_base / filename).resolve()
    if resolved_base not in resolved.parents:
        raise HTTPException(status_code=400, detail="Unsafe file path.")
    return resolved
