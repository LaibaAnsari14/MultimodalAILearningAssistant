"""Profile photos for any signed-in user (student, teacher or admin).

The photo is checked and re-encoded with Pillow (square crop, 512 px JPEG,
metadata stripped), saved under uploads/avatars and served publicly by a random
file name, so <img> tags can load it without a token.
"""

import io
import re
import secrets

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from fastapi.responses import FileResponse
from PIL import Image, ImageOps, UnidentifiedImageError

from ..config import settings
from ..db import Db, get_db
from ..security import CurrentUser, current_user

router = APIRouter(tags=["profile photo"])

AVATAR_DIR = settings.upload_dir / "avatars"
AVATAR_DIR.mkdir(parents=True, exist_ok=True)
MAX_BYTES = 5 * 1024 * 1024
SIZE = 512
NAME_RE = re.compile(r"^\d+-[A-Za-z0-9_-]{8,40}\.jpg$")
URL_PREFIX = "/avatars/"


def _remove_file(url: str | None) -> None:
    if url and url.startswith(URL_PREFIX):
        name = url[len(URL_PREFIX):]
        if NAME_RE.match(name):
            (AVATAR_DIR / name).unlink(missing_ok=True)


@router.post("/users/me/avatar")
async def upload_avatar(file: UploadFile = File(...), user: CurrentUser = Depends(current_user), db: Db = Depends(get_db)):
    """Set the signed-in user's profile photo (JPEG, PNG or WebP, up to 5 MB)."""
    data = await file.read(MAX_BYTES + 1)
    if len(data) > MAX_BYTES:
        raise HTTPException(413, "The photo must be 5 MB or smaller.")
    try:
        img = Image.open(io.BytesIO(data))
        if img.format not in ("JPEG", "PNG", "WEBP"):
            raise HTTPException(415, "Use a JPG, PNG or WebP photo.")
        img = ImageOps.exif_transpose(img)
        img = ImageOps.fit(img.convert("RGB"), (SIZE, SIZE), Image.LANCZOS)
    except (UnidentifiedImageError, OSError, Image.DecompressionBombError) as e:
        raise HTTPException(415, "That file isn't a photo we can read. Use a JPG, PNG or WebP image.") from e

    name = f"{user.id}-{secrets.token_urlsafe(12)}.jpg"
    img.save(AVATAR_DIR / name, "JPEG", quality=88, optimize=True)
    old = db.scalar("SELECT avatar_url FROM users WHERE user_id = ?", user.id)
    url = URL_PREFIX + name
    db.execute("UPDATE users SET avatar_url = ? WHERE user_id = ?", url, user.id)
    _remove_file(old)
    return {"avatar_url": url}


@router.delete("/users/me/avatar")
def remove_avatar(user: CurrentUser = Depends(current_user), db: Db = Depends(get_db)):
    """Remove the profile photo (initials are shown instead)."""
    old = db.scalar("SELECT avatar_url FROM users WHERE user_id = ?", user.id)
    db.execute("UPDATE users SET avatar_url = NULL WHERE user_id = ?", user.id)
    _remove_file(old)
    return {"avatar_url": None}


@router.get("/avatars/{name}", include_in_schema=False)
def get_avatar(name: str):
    if not NAME_RE.match(name) or not (AVATAR_DIR / name).is_file():
        raise HTTPException(404, "Photo not found.")
    return FileResponse(AVATAR_DIR / name, media_type="image/jpeg", headers={"Cache-Control": "public, max-age=31536000, immutable"})
