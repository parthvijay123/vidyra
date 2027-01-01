import uuid
from datetime import datetime, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, BackgroundTasks
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update, func, and_
from pydantic import BaseModel, ConfigDict

from app.api.routes.auth import get_current_user
from app.core.database import get_db
from app.core.exceptions import ClassroomAPIError, DriveAPIError, to_http_exception
from app.services.google_auth import GoogleAuthService
from app.services.classroom_service import ClassroomService
from app.services.file_service import FileService
from app.core.utils import detect_file_type
from app.models.database import User, Course, File

router = APIRouter()
auth_service = GoogleAuthService()

class CourseResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    classroom_id: str
    name: str
    section: Optional[str] = None
    description: Optional[str] = None
    last_synced: Optional[datetime] = None
    sync_status: str
    total_files: int
    processed_files: int

class FileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    drive_id: Optional[str] = None
    drive_name: str
    detected_type: Optional[str] = None
    processing_status: str
    file_size: Optional[int] = None
    web_view_link: Optional[str] = None

class SyncStatusResponse(BaseModel):
    course_id: str
    status: str
    message: str
    total_files: int
    downloaded_files: int

@router.get("/courses", response_model=List[CourseResponse])
async def list_courses(
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    List all synced courses for the user.
    """
    # Count stored files, including uploads, instead of relying on stale sync counters.
    result = await db.execute(
        select(Course, func.count(File.id), func.count(File.id).filter(File.processing_status == "completed"))
        .outerjoin(File, and_(File.course_id == Course.id, File.user_id == user.id, File.is_deleted.is_(False)))
        .where(Course.user_id == user.id, Course.is_active.is_(True))
        .group_by(Course.id)
        .order_by(Course.last_synced.desc().nulls_last(), Course.name)
    )
    return [
        CourseResponse.model_validate(course).model_copy(update={"total_files": total, "processed_files": ready})
        for course, total, ready in result
    ]


@router.post("/courses/sync")
async def sync_courses_from_classroom(
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Sync courses from Google Classroom.
    Creates/updates Course records in database.
    """
    try:
        creds = await auth_service.get_valid_credentials(db, user.id)
        
        classroom_service = ClassroomService(creds)
        
        classroom_courses = await classroom_service.list_courses()
        
        synced_courses = []
        
        for classroom_course in classroom_courses:
            result = await db.execute(
                select(Course).where(
                    Course.user_id == user.id,
                    Course.classroom_id == classroom_course['id']
                )
            )
            course = result.scalar_one_or_none()
            
            if course:
                course.name = classroom_course.get('name', 'Untitled Course')
                course.section = classroom_course.get('section')
                course.description = classroom_course.get('descriptionHeading')
                course.room = classroom_course.get('room')
                course.owner_id = classroom_course.get('ownerId')
                course.updated_at = datetime.now(timezone.utc)
            else:
                course = Course(
                    id=str(uuid.uuid4()),
                    user_id=user.id,
                    classroom_id=classroom_course['id'],
                    name=classroom_course.get('name', 'Untitled Course'),
                    section=classroom_course.get('section'),
                    description=classroom_course.get('descriptionHeading'),
                    room=classroom_course.get('room'),
                    owner_id=classroom_course.get('ownerId')
                )
                db.add(course)
            
            synced_courses.append(course)
        
        await db.flush()
        
        return {
            "message": f"Synced {len(synced_courses)} courses",
            "courses": [CourseResponse.model_validate(c) for c in synced_courses]
        }
    
    except ClassroomAPIError as e:
        raise to_http_exception(e)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Failed to sync courses: {str(e)}"
        )


@router.post("/courses/{course_id}/sync-files")
async def sync_course_files(
    course_id: str,
    background_tasks: BackgroundTasks,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Start background sync of course files.
    Downloads files from Drive and creates File records.
    """
    result = await db.execute(
        select(Course).where(Course.id == course_id, Course.user_id == user.id).with_for_update()
    )
    course = result.scalar_one_or_none()
    
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")
    
    if course.sync_status == "syncing":
        raise HTTPException(409, "A sync is already in progress.")
    course.sync_status = "syncing"
    await db.commit()
    
    background_tasks.add_task(
        _sync_course_files_background,
        user.id,
        course.id,
        course.classroom_id
    )
    
    return {
        "message": "File sync started in background",
        "course_id": course.id,
        "status": "syncing"
    }


@router.get("/courses/{course_id}/files", response_model=List[FileResponse])
async def list_course_files(
    course_id: str,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    List all files for a course.
    """
    result = await db.execute(
        select(Course).where(Course.id == course_id, Course.user_id == user.id)
    )
    course = result.scalar_one_or_none()
    
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")
    
    result = await db.execute(
        select(File).where(File.course_id == course_id, File.user_id == user.id, File.is_deleted.is_(False)).order_by(File.created_at.desc())
    )
    files = result.scalars().all()
    
    return [FileResponse.model_validate(f) for f in files]

async def _sync_course_files_background(user_id: str, course_id: str, classroom_id: str):
    """
    Background task to sync course files.
    """
    import logging
    logger = logging.getLogger(__name__)
    from app.core.database import AsyncSessionLocal
    
    async with AsyncSessionLocal() as db:
        try:
            creds = await auth_service.get_valid_credentials(db, user_id)
            
            classroom_service = ClassroomService(creds)
            file_service = FileService(creds)
            
            classroom_files = await classroom_service.get_all_course_files(classroom_id)
            logger.info(f"[sync] Found {len(classroom_files)} total files for classroom {classroom_id}")
            
            downloaded_count = 0
            skipped_count = 0
            failed_count = 0
            
            for cf in classroom_files:
                drive_id = cf.get('drive_id')
                if not drive_id:
                    logger.warning(f"[sync] Skipping file without drive_id: {cf.get('drive_name', 'Unknown')}")
                    skipped_count += 1
                    continue

                if drive_id.startswith('link_'):
                    logger.debug(f"[sync] Skipping non-Drive file: {cf['drive_name']}")
                    skipped_count += 1
                    continue
                
                result = await db.execute(
                    select(File).where(
                        File.user_id == user_id,
                        File.drive_id == drive_id
                    )
                )
                existing_file = result.scalar_one_or_none()
                
                if existing_file and existing_file.storage_key:
                    skipped_count += 1
                    continue

                try:
                    # Older records used a machine-local path. Keep their IDs and indexes.
                    record = existing_file or File(
                        id=str(uuid.uuid4()), user_id=user_id, course_id=course_id,
                        drive_id=drive_id, drive_name=cf["drive_name"], mime_type=cf["mime_type"],
                        web_view_link=cf["web_view_link"],
                        detected_type=detect_file_type(cf["mime_type"], cf["drive_name"]),
                        processing_status="pending",
                    )
                    key, size, digest = await file_service.download_file(drive_id, record.id, user_id)
                    record.storage_key = key
                    record.file_size = size
                    record.file_hash = digest
                    db.add(record)
                    await db.commit()
                    downloaded_count += 1
                except DriveAPIError as e:
                    failed_count += 1
                    logger.warning(f"[sync] Download FAILED for {cf['drive_name']}: {e}")
                    continue
                except Exception as e:
                    await db.rollback()
                    failed_count += 1
                    logger.error(f"[sync] Unexpected error for {cf['drive_name']}: {e}")
                    continue
            
            await db.execute(
                update(Course)
                .where(Course.id == course_id)
                .values(
                    sync_status="failed" if failed_count else "completed",
                    sync_error=f"{failed_count} downloads failed" if failed_count else None,
                    last_synced=datetime.now(timezone.utc),
                    total_files=len(classroom_files),
                    updated_at=datetime.now(timezone.utc)
                )
            )
            
            await db.commit()
            logger.info(
                f"[sync] Complete: {downloaded_count} downloaded, "
                f"{skipped_count} skipped, {len(classroom_files)} total"
            )
        
        except Exception as e:
            await db.rollback()
            logger.error(f"[sync] Background sync FAILED: {e}", exc_info=True)
            await db.execute(
                update(Course)
                .where(Course.id == course_id)
                .values(
                    sync_status="failed",
                    sync_error=str(e),
                    updated_at=datetime.now(timezone.utc)
                )
            )
            await db.commit()
