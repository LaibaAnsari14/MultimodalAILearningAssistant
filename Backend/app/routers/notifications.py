"""Notifications for any signed-in user (mounted at /students/me and /teachers/me)."""

from fastapi import APIRouter, Depends, HTTPException

from ..db import Db, get_db
from ..security import CurrentUser, current_user

router = APIRouter(tags=["notifications"])

LIST_SQL = """
    SELECT TOP 100 n.notification_id, n.text_message, n.is_read, n.created_at, n.audience, n.kind, n.title,
           n.action_type, n.action_label, n.target_id, n.sender_id, n.allocation_id,
           t.tname AS teacher_name,
           CASE WHEN a.teacher_id = n.sender_id THEN 1 ELSE 0 END AS is_allocated,
           c.course_code, c.course_name, oc.semester, a.section_name
    FROM notifications n
    LEFT JOIN teachers t         ON t.teacher_id = n.sender_id
    LEFT JOIN allocations a      ON a.allocation_id = n.allocation_id
    LEFT JOIN offered_courses oc ON oc.offered_id = a.offered_id
    LEFT JOIN courses c          ON c.course_id = oc.course_id
    WHERE n.user_id = ?
    ORDER BY n.created_at DESC
"""


def _to_api(r: dict) -> dict:
    return {
        "id": str(r["notification_id"]),
        "audience": r["audience"] or "system",
        "kind": r["kind"] or "info",
        "title": r["title"] or r["text_message"][:80],
        "message": r["text_message"],
        "created_at": r["created_at"],
        "allocation_id": r["allocation_id"],
        "target_id": r["target_id"],
        "read": bool(r["is_read"]),
        "teacher": {"name": r["teacher_name"], "is_allocated": bool(r["is_allocated"])} if r["teacher_name"] else None,
        "course": {"code": r["course_code"], "name": r["course_name"], "semester": r["semester"], "section": r["section_name"]}
        if r["course_code"] else None,
        "action": {"type": r["action_type"], "target_id": r["target_id"], "label": r["action_label"] or "Open"}
        if r["action_type"] else None,
    }


def list_notifications(user: CurrentUser = Depends(current_user), db: Db = Depends(get_db)):
    return [_to_api(r) for r in db.all(LIST_SQL, user.id)]


def mark_read(notification_id: int, user: CurrentUser = Depends(current_user), db: Db = Depends(get_db)):
    if not db.execute("UPDATE notifications SET is_read = 1 WHERE notification_id = ? AND user_id = ?", notification_id, user.id):
        raise HTTPException(404, "Notification not found.")
    return {}


def mark_all_read(user: CurrentUser = Depends(current_user), db: Db = Depends(get_db)):
    db.execute("UPDATE notifications SET is_read = 1 WHERE user_id = ? AND is_read = 0", user.id)
    return {}


for prefix in ("/students/me", "/teachers/me"):
    router.add_api_route(f"{prefix}/notifications", list_notifications, methods=["GET"])
    router.add_api_route(f"{prefix}/notifications/{{notification_id}}/read", mark_read, methods=["POST"])
    router.add_api_route(f"{prefix}/notifications/read-all", mark_all_read, methods=["POST"])
