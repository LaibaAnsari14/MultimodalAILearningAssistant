"""
Creates notification rows. `audience`:
  teacher    -> announcement from a teacher (shown under "From your teacher")
  suggestion -> personal revision suggestion
  system     -> status/system messages (upload processed, review requests...)
"""

from ..db import Db


def notify(
    db: Db,
    user_id: int,
    *,
    title: str,
    message: str,
    audience: str = "system",
    kind: str | None = None,
    action_type: str | None = None,
    action_label: str | None = None,
    target_id: str | int | None = None,
    sender_id: int | None = None,
    allocation_id: int | None = None,
) -> None:
    db.execute(
        """
        INSERT INTO notifications (user_id, text_message, audience, kind, title, action_type, action_label,
                                   target_id, sender_id, allocation_id)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        user_id, message, audience, kind, title, action_type, action_label,
        None if target_id is None else str(target_id), sender_id, allocation_id,
    )


def notify_students_of_material(db: Db, material: dict, teacher_name: str) -> int:
    """Tell every student in the target section(s) about a new teacher material."""
    if material.get("allocation_id"):
        students = db.all("SELECT student_id, allocation_id FROM enrollments WHERE allocation_id = ?", material["allocation_id"])
    else:
        students = db.all(
            "SELECT e.student_id, e.allocation_id FROM enrollments e JOIN allocations a ON a.allocation_id = e.allocation_id "
            "WHERE a.offered_id = ?",
            material["offered_id"],
        )
    kind = {"audio": "audio", "image": "image", "images": "image", "video": "video"}.get(material["file_type"], "pdf")
    label = {"audio": "Listen to notes", "video": "Watch video"}.get(kind, "View material")
    noun = {"audio": "audio", "video": "video", "image": "images"}.get(kind, "material")
    for s in students:
        notify(
            db,
            s["student_id"],
            title=f"New {noun}: {material['title']}",
            message=f"{teacher_name} shared “{material['title']}”.",
            audience="teacher",
            kind=kind,
            action_type="open_material",
            action_label=label,
            target_id=material["material_id"],
            sender_id=material.get("uploaded_by"),
            allocation_id=s["allocation_id"],  # the student's own section (course + section shown in the UI)
        )
    return len(students)
