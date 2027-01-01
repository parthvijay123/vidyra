"""Private Supabase Storage. Only the backend sends the bucket token."""
import httpx

from app.core.config import settings

BUCKET = "vidyra-files"


def client() -> httpx.AsyncClient:
    if not (settings.SUPABASE_URL.startswith("https://") and settings.SUPABASE_PUBLISHABLE_KEY and settings.STORAGE_TOKEN):
        raise RuntimeError("Supabase Storage is not configured")
    return httpx.AsyncClient(
        base_url=settings.SUPABASE_URL.rstrip("/") + "/storage/v1/object/",
        headers={"apikey": settings.SUPABASE_PUBLISHABLE_KEY, "x-vidyra-storage": settings.STORAGE_TOKEN},
        timeout=90,
    )


async def upload(user_id: str, file_id: str, data: bytes) -> str:
    key = f"{user_id}/{file_id}"
    async with client() as api:
        response = await api.post(
            f"{BUCKET}/{key}", content=data,
            headers={"Content-Type": "application/octet-stream", "x-upsert": "true"},
        )
        response.raise_for_status()
    return key


async def download(user_id: str, file_id: str, key: str) -> bytes:
    if key != f"{user_id}/{file_id}":
        raise ValueError("File does not belong to this account")
    async with client() as api:
        response = await api.get(f"authenticated/{BUCKET}/{key}")
        response.raise_for_status()
        return response.content


async def discard(key: str) -> None:
    """Clean up an upload if its database insert failed."""
    async with client() as api:
        response = await api.request("DELETE", BUCKET, json={"prefixes": [key]})
        response.raise_for_status()
