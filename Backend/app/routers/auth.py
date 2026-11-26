"""Sign in / sign out / password reset."""

import hashlib
import logging
import re
import secrets
from datetime import datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from ..config import settings
from ..db import Db, get_db
from ..security import CurrentUser, create_token, current_user, hash_password, verify_password

router = APIRouter(prefix="/auth", tags=["auth"])
log = logging.getLogger("curio.auth")


class LoginIn(BaseModel):
    email: str  # email, ARID roll number or employee id
    password: str


class ForgotIn(BaseModel):
    arid_number: str


class ResetIn(BaseModel):
    token: str
    password: str


def _find_user(db: Db, identifier: str) -> dict | None:
    ident = identifier.strip()
    return db.one(
        """
        SELECT u.user_id, u.email, u.password_hash, u.role, u.status,
               COALESCE(s.sname, t.tname, a.aname, u.email) AS name
        FROM users u
        LEFT JOIN students s ON s.student_id = u.user_id
        LEFT JOIN teachers t ON t.teacher_id = u.user_id
        LEFT JOIN admins   a ON a.admin_id   = u.user_id
        WHERE LOWER(u.email) = LOWER(?) OR s.roll_number = ? OR t.employee_id = ?
        """,
        ident, ident.upper(), ident.upper(),
    )


@router.post("/login")
def login(body: LoginIn, db: Db = Depends(get_db)):
    user = _find_user(db, body.email)
    if not user or not verify_password(body.password, user["password_hash"]):
        raise HTTPException(401, "Incorrect email or password.")
    if user["status"] != "active":
        raise HTTPException(403, "This account is suspended. Contact the administrator.")
    db.execute("UPDATE users SET last_login_at = SYSDATETIME() WHERE user_id = ?", user["user_id"])
    return {
        "access_token": create_token(user["user_id"], user["role"]),
        "user": {"id": str(user["user_id"]), "email": user["email"], "name": user["name"], "role": user["role"]},
    }


@router.post("/logout")
def logout(_: CurrentUser = Depends(current_user)):
    # Tokens are stateless; the client discards it.
    return {}


def _mask(email: str) -> str:
    local, _, domain = email.partition("@")
    return f"{local[:1]}••••@{domain}"


@router.post("/forgot-password")
def forgot_password(body: ForgotIn, db: Db = Depends(get_db)):
    if not re.match(r"^\d{4}-ARID-\d{3,5}$", body.arid_number.strip(), re.I):
        raise HTTPException(422, "Use the format 2023-ARID-1259.")
    user = db.one(
        "SELECT u.user_id, u.email FROM users u JOIN students s ON s.student_id = u.user_id WHERE s.roll_number = ?",
        body.arid_number.strip().upper(),
    )
    if not user:
        raise HTTPException(404, "No student account was found for this ARID number.")

    token = secrets.token_urlsafe(32)
    db.execute(
        "INSERT INTO password_resets (user_id, token_hash, expires_at) VALUES (?, ?, ?)",
        user["user_id"], hashlib.sha256(token.encode()).hexdigest(),
        datetime.now() + timedelta(minutes=settings.password_reset_minutes),
    )
    # No mail server is configured yet: log the link so it can be used in development.
    log.warning("Password reset link for %s: http://localhost:3000/reset-password?token=%s", user["email"], token)
    return {
        "masked_email": _mask(user["email"]),
        "expires_in_minutes": settings.password_reset_minutes,
        "resend_after_seconds": settings.password_reset_resend_seconds,
    }


@router.post("/reset-password")
def reset_password(body: ResetIn, db: Db = Depends(get_db)):
    if len(body.password) < 8:
        raise HTTPException(422, "Use at least 8 characters.")
    row = db.one(
        "SELECT reset_id, user_id FROM password_resets WHERE token_hash = ? AND used_at IS NULL AND expires_at > SYSDATETIME()",
        hashlib.sha256(body.token.encode()).hexdigest(),
    )
    if not row:
        raise HTTPException(400, "This reset link is invalid or has expired.")
    db.execute("UPDATE users SET password_hash = ? WHERE user_id = ?", hash_password(body.password), row["user_id"])
    db.execute("UPDATE password_resets SET used_at = SYSDATETIME() WHERE reset_id = ?", row["reset_id"])
    return {"ok": True}
