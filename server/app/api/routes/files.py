import logging
from sqlalchemy import select

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
import uuid
from pathlib import Path
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.database import get_db
from app.models.database import Course, File as FileModel
from app.services import storage
import httpx
from app.api.routes.auth import get_current_user
from app.processing.document_processor import SUPPORTED_DOCUMENT_FORMATS
from app.processing.image_processor import SUPPORTED_IMAGE_FORMATS
import os

logger = logging.getLogger(__name__)
router = APIRouter()

ALL_SUPPORTED = (
    {'.pdf'}
    | SUPPORTED_IMAGE_FORMATS
    | SUPPORTED_DOCUMENT_FORMATS
)
MAX_UPLOAD = 100 * 1024 * 1024  

def _file_type(filename: str) -> str:
    ext = os.path.splitext(filename)[1].lower()
    if ext == '.pdf': return 'pdf'
    if ext in SUPPORTED_IMAGE_FORMATS: return 'image'
    if ext in SUPPORTED_DOCUMENT_FORMATS: return 'text'
    return 'unknown'


@router.post("/upload")
async def upload_file(
    file: UploadFile = File(...),
    course_id: str = Form(...),
    user = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Upload a local file and associate it with a course.
    Saves to private Supabase Storage and creates a File record in the database.
    """
    course = await db.scalar(
        select(Course.id).where(Course.id == course_id, Course.user_id == user.id, Course.is_active.is_(True))
    )
    if not course:
        raise HTTPException(404, "Course not found")

    fname = Path(file.filename or "").name
    extension = Path(fname).suffix.lower()
    if extension not in ALL_SUPPORTED or len(fname) > 512:
        raise HTTPException(415, "Choose a PDF, DOCX, PPTX, TXT, Markdown or supported image file.")

    content = await file.read(MAX_UPLOAD + 1)
    if not content:
        raise HTTPException(400, "The file is empty.")
    if len(content) > MAX_UPLOAD:
        raise HTTPException(413, "File exceeds 100 MB.")

    file_id = str(uuid.uuid4())
    try:
        key = await storage.upload(user.id, file_id, content)
    except httpx.HTTPError as exc:
        raise HTTPException(502, "Could not save this file to storage.") from exc
    ftype = _file_type(fname)

    # Create DB record
    new_file = FileModel(
        id=file_id,
        user_id=user.id,
        course_id=course_id,
        drive_name=fname,
        mime_type=file.content_type,
        storage_key=key,
        file_size=len(content),
        detected_type=ftype,
        processing_status="pending"
    )
    
    try:
        db.add(new_file)
        await db.commit()
    except Exception:
        await storage.discard(key)
        raise
    
    return {
        "status": "success",
        "file_id": new_file.id,
        "file_name": fname,
        "processing_status": "pending"
    }


@router.get("/supported-formats")
async def get_supported_formats(_user=Depends(get_current_user)):
    return {
        "pdf": [".pdf"],
        "image": sorted(SUPPORTED_IMAGE_FORMATS),
        "document": sorted(SUPPORTED_DOCUMENT_FORMATS),
    }
