import asyncio
import hashlib
import io

from googleapiclient.discovery import build
from googleapiclient.http import MediaIoBaseDownload
from google.oauth2.credentials import Credentials

from app.core.exceptions import DriveAPIError
from app.services import storage


class FileService:
    """Copy Drive attachments to private storage without a persistent disk."""

    def __init__(self, credentials: Credentials):
        self.drive_service = build("drive", "v3", credentials=credentials)

    def _read_drive(self, drive_id: str) -> bytes:
        request = self.drive_service.files().get_media(fileId=drive_id, supportsAllDrives=True)
        buffer = io.BytesIO()
        downloader = MediaIoBaseDownload(buffer, request)
        done = False
        while not done:
            _, done = downloader.next_chunk(num_retries=2)
        return buffer.getvalue()

    async def download_file(self, drive_id: str, file_id: str, user_id: str) -> tuple[str, int, str]:
        try:
            content = await asyncio.to_thread(self._read_drive, drive_id)
        except Exception as exc:
            raise DriveAPIError("Could not download the Drive attachment") from exc
        key = await storage.upload(user_id, file_id, content)
        return key, len(content), hashlib.sha256(content).hexdigest()
