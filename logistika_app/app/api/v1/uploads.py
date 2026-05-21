import asyncio
import secrets
from pathlib import Path

from fastapi import APIRouter, File, UploadFile
from pydantic import BaseModel

from app.core.exceptions import ValidationError

router = APIRouter(prefix="/uploads", tags=["Uploads"])

UPLOAD_DIR = Path("uploads")
UPLOAD_DIR.mkdir(exist_ok=True)

MAX_BYTES = 5 * 1024 * 1024  # 5 MB
ALLOWED_EXT = {".jpg", ".jpeg", ".png", ".webp", ".heic", ".pdf"}


class UploadResponse(BaseModel):
    url: str
    filename: str
    size: int


def _save_sync(path: Path, data: bytes) -> None:
    path.write_bytes(data)


@router.post("", response_model=UploadResponse)
async def upload_file(file: UploadFile = File(...)):
    name = file.filename or "upload"
    ext = Path(name).suffix.lower()
    if ext not in ALLOWED_EXT:
        raise ValidationError(
            f"Ruxsat etilmagan format. Ruxsat: {', '.join(sorted(ALLOWED_EXT))}"
        )

    data = await file.read()
    if len(data) > MAX_BYTES:
        raise ValidationError("Fayl juda katta. Maksimum 5 MB.")
    if not data:
        raise ValidationError("Fayl bo'sh.")

    if file.content_type and not (
        file.content_type.startswith("image/") or file.content_type == "application/pdf"
    ):
        raise ValidationError("Faqat rasm yoki PDF qabul qilinadi.")

    filename = f"{secrets.token_urlsafe(16)}{ext}"
    path = UPLOAD_DIR / filename
    await asyncio.to_thread(_save_sync, path, data)

    return UploadResponse(
        url=f"/uploads/{filename}",
        filename=filename,
        size=len(data),
    )
