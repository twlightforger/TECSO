import uuid

from fastapi import APIRouter, Depends, HTTPException, UploadFile
import httpx

from ..config import (MAX_UPLOAD_BYTES, UPLOAD_DIR, SUPABASE_URL,
                      SUPABASE_SERVICE_ROLE_KEY, SUPABASE_STORAGE_BUCKET)
from ..deps import get_current_user
from ..models import User

router = APIRouter(prefix="/api/uploads", tags=["uploads"])

# Decide the type from the file's first bytes, never from the client-supplied name or MIME type.
SIGNATURES = [
    (b"\x89PNG\r\n\x1a\n", ".png"),
    (b"\xff\xd8\xff", ".jpg"),
    (b"GIF87a", ".gif"),
    (b"GIF89a", ".gif"),
]


def _detect(head: bytes) -> str | None:
    for sig, ext in SIGNATURES:
        if head.startswith(sig):
            return ext
    if head[:4] == b"RIFF" and head[8:12] == b"WEBP":
        return ".webp"
    return None


@router.post("", status_code=201)
async def upload_image(file: UploadFile, user: User = Depends(get_current_user)):
    data = await file.read(MAX_UPLOAD_BYTES + 1)
    if len(data) > MAX_UPLOAD_BYTES:
        raise HTTPException(413, f"Image is too large. Maximum size is {MAX_UPLOAD_BYTES // (1024 * 1024)} MB.")
    ext = _detect(data[:16])
    if ext is None:
        raise HTTPException(415, "Only PNG, JPG, GIF or WebP images are allowed.")
    name = f"{uuid.uuid4().hex}{ext}"

    # Production: upload through the backend so the service-role key never reaches
    # the browser. The configured bucket must be public for product image URLs.
    if SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY:
        endpoint = f"{SUPABASE_URL}/storage/v1/object/{SUPABASE_STORAGE_BUCKET}/{name}"
        headers = {
            "Authorization": f"Bearer {SUPABASE_SERVICE_ROLE_KEY}",
            "apikey": SUPABASE_SERVICE_ROLE_KEY,
            "Content-Type": "image/jpeg" if ext == ".jpg" else (
                "image/png" if ext == ".png" else "image/gif" if ext == ".gif" else "image/webp"
            ),
            "x-upsert": "false",
        }
        try:
            async with httpx.AsyncClient(timeout=30) as client:
                response = await client.post(endpoint, content=data, headers=headers)
            if response.status_code not in (200, 201):
                # Do not silently save to ephemeral local disk when production
                # storage was explicitly configured but failed.
                raise HTTPException(502, "Image storage is unavailable. Check the Supabase Storage bucket and server credentials.")
        except httpx.HTTPError:
            raise HTTPException(502, "Could not connect to Supabase Storage. Please try again.")
        return {"url": f"{SUPABASE_URL}/storage/v1/object/public/{SUPABASE_STORAGE_BUCKET}/{name}"}

    # Local development fallback. Set SUPABASE_URL and the server-only key in
    # backend/.env to use persistent object storage in production.
    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    (UPLOAD_DIR / name).write_bytes(data)
    return {"url": f"/uploads/{name}"}
