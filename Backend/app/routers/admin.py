"""Admin endpoints: overview, users (students / teachers / admins), departments,
sessions (semesters), courses, course offerings, sections (teacher allocations),
enrolments, materials moderation and exam coverage for any course."""

import re

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field

from ..db import Db, get_db
from ..security import CurrentUser, hash_password, require_admin
from ..services import academic, exam
from ..services.removal import delete_material

router = APIRouter(prefix="/admin", tags=["admin"])

DEFAULT_PASSWORD = "Curio@123"
EMAIL_RE = r"^[^\s@]+@[^\s@]+\.[^\s@]+$"


# ----------------------------------------------------------------- overview


@router.get("/overview")
def overview(_: CurrentUser = Depends(require_admin), db: Db = Depends(get_db)):
    session = academic.active_session(db)
    counts = db.one(
        """
        SELECT
          (SELECT COUNT(*) FROM users WHERE role = 'student')                 AS students,
          (SELECT COUNT(*) FROM users WHERE role = 'teacher')                 AS teachers,
          (SELECT COUNT(*) FROM users WHERE status = 'suspended')             AS suspended,
          (SELECT COUNT(*) FROM courses)                                      AS courses,
          (SELECT COUNT(*) FROM allocations)                                  AS sections,
          (SELECT COUNT(*) FROM materials)                                    AS materials,
          (SELECT COUNT(*) FROM materials WHERE processing_status = 'indexed') AS indexed,
          (SELECT COUNT(*) FROM materials WHERE processing_status = 'failed')  AS failed,
          (SELECT COUNT(*) FROM materials WHERE processing_status IN ('pending', 'processing')) AS processing,
          (SELECT COUNT(*) FROM materials WHERE visibility = 'pending_approval') AS pending_reviews,
          (SELECT COUNT(*) FROM chat_history WHERE created_at >= DATEADD(day, -7, SYSDATETIME())) AS tutor_questions_week,
          (SELECT COUNT(*) FROM quiz_attempts WHERE finished_at >= DATEADD(day, -7, SYSDATETIME())) AS quizzes_week
        """
    )
    recent = db.all(
        academic.MATERIAL_SELECT.replace("FROM materials m", ", c.course_code FROM materials m")
        + """
        LEFT JOIN allocations al     ON al.allocation_id = m.allocation_id
        LEFT JOIN offered_courses oc ON oc.offered_id = COALESCE(m.offered_id, al.offered_id)
        LEFT JOIN courses c          ON c.course_id = oc.course_id
        ORDER BY m.upload_date DESC OFFSET 0 ROWS FETCH NEXT 6 ROWS ONLY
        """
    )
    window = exam.exam_window(session) if session else None
    return {
        "session": _session_out(session) if session else None,
        "exam_period": {"exam": window["exam"], "label": window["label"], "from_week": window["from_week"], "to_week": window["to_week"]}
        if window else None,
        "counts": counts,
        "recent_materials": [
            {"id": str(r["material_id"]), "title": r["title"], "course_code": r["course_code"], "uploader": r["uploader_name"],
             "uploader_role": r["uploader_role"], "status": r["processing_status"], "uploaded_at": r["upload_date"]}
            for r in recent
        ],
    }


# ----------------------------------------------------------------- departments


@router.get("/departments")
def departments(_: CurrentUser = Depends(require_admin), db: Db = Depends(get_db)):
    return {"items": [{"id": str(d["dept_id"]), "name": d["dept_name"]} for d in db.all("SELECT dept_id, dept_name FROM departments ORDER BY dept_name")]}


class DepartmentIn(BaseModel):
    name: str = Field(min_length=2, max_length=100)


@router.post("/departments")
def add_department(body: DepartmentIn, _: CurrentUser = Depends(require_admin), db: Db = Depends(get_db)):
    if db.scalar("SELECT COUNT(*) FROM departments WHERE LOWER(dept_name) = LOWER(?)", body.name.strip()):
        raise HTTPException(409, "This department already exists.")
    dept_id = db.insert("INSERT INTO departments (dept_name) OUTPUT INSERTED.dept_id VALUES (?)", body.name.strip())
    return {"id": str(dept_id)}


# ----------------------------------------------------------------- users

USER_SELECT = """
    SELECT u.user_id, u.role, u.email, u.status, u.created_at, u.last_login_at,
           COALESCE(s.sname, t.tname, a.aname, u.email) AS name,
           s.roll_number, s.semester_no, s.section_name, t.employee_id, t.designation, a.access_level,
           COALESCE(s.dept_id, t.dept_id) AS dept_id, d.dept_name
    FROM users u
    LEFT JOIN students s    ON s.student_id = u.user_id
    LEFT JOIN teachers t    ON t.teacher_id = u.user_id
    LEFT JOIN admins a      ON a.admin_id = u.user_id
    LEFT JOIN departments d ON d.dept_id = COALESCE(s.dept_id, t.dept_id)
"""


def _user_out(r: dict) -> dict:
    return {
        "id": str(r["user_id"]), "role": r["role"], "name": r["name"], "email": r["email"], "status": r["status"],
        "roll_number": r["roll_number"], "employee_id": r["employee_id"], "semester": r["semester_no"], "section": r["section_name"],
        "designation": r["designation"], "access_level": r["access_level"],
        "department": {"id": str(r["dept_id"]), "name": r["dept_name"]} if r["dept_id"] else None,
        "created_at": r["created_at"], "last_login_at": r["last_login_at"],
    }


@router.get("/users")
def users(
    role: str | None = Query(default=None, pattern="^(student|teacher|admin)$"),
    q: str = Query(default="", max_length=100),
    status: str | None = Query(default=None, pattern="^(active|suspended)$"),
    _: CurrentUser = Depends(require_admin),
    db: Db = Depends(get_db),
):
    where, params = ["1 = 1"], []
    if role:
        where.append("u.role = ?")
        params.append(role)
    if status:
        where.append("u.status = ?")
        params.append(status)
    if q.strip():
        like = f"%{q.strip()}%"
        where.append("(u.email LIKE ? OR s.sname LIKE ? OR t.tname LIKE ? OR a.aname LIKE ? OR s.roll_number LIKE ? OR t.employee_id LIKE ?)")
        params += [like] * 6
    rows = db.all(
        USER_SELECT.replace("SELECT u.user_id", "SELECT TOP 300 u.user_id")
        + f" WHERE {' AND '.join(where)} ORDER BY u.role, COALESCE(s.roll_number, t.employee_id, u.email)",
        *params,
    )
    total = db.scalar(
        "SELECT COUNT(*) FROM users u LEFT JOIN students s ON s.student_id = u.user_id LEFT JOIN teachers t ON t.teacher_id = u.user_id "
        f"LEFT JOIN admins a ON a.admin_id = u.user_id WHERE {' AND '.join(where)}",
        *params,
    )
    return {"total": total, "items": [_user_out(r) for r in rows]}


class UserIn(BaseModel):
    role: str = Field(pattern="^(student|teacher|admin)$")
    name: str = Field(min_length=2, max_length=100)
    email: str = Field(pattern=EMAIL_RE, max_length=150)
    password: str = Field(default="", max_length=100)
    roll_number: str = Field(default="", max_length=30)   # students: 2023-ARID-1259
    employee_id: str = Field(default="", max_length=30)   # teachers: BIIT419
    dept_id: str = ""
    semester_no: int | None = Field(default=None, ge=1, le=12)
    section_name: str = Field(default="", max_length=10)
    designation: str = Field(default="", max_length=100)


@router.post("/users")
def create_user(body: UserIn, _: CurrentUser = Depends(require_admin), db: Db = Depends(get_db)):
    email = body.email.strip().lower()
    if db.scalar("SELECT COUNT(*) FROM users WHERE LOWER(email) = ?", email):
        raise HTTPException(409, "An account with this email already exists.")
    password = body.password or DEFAULT_PASSWORD
    if len(password) < 8:
        raise HTTPException(422, "Use a password of at least 8 characters.")
    dept_id = int(body.dept_id) if body.dept_id.isdigit() else None

    if body.role == "student":
        roll = body.roll_number.strip().upper()
        if not re.match(r"^\d{4}-ARID-\d{3,5}$", roll):
            raise HTTPException(422, "Enter the ARID number in the format 2023-ARID-1259.")
        if db.scalar("SELECT COUNT(*) FROM students WHERE roll_number = ?", roll):
            raise HTTPException(409, "A student with this ARID number already exists.")
        if not body.semester_no or not body.section_name.strip():
            raise HTTPException(422, "Choose the student's semester and section.")
    if body.role == "teacher":
        emp = body.employee_id.strip().upper()
        if not emp:
            raise HTTPException(422, "Enter the teacher's employee ID.")
        if db.scalar("SELECT COUNT(*) FROM teachers WHERE employee_id = ?", emp):
            raise HTTPException(409, "A teacher with this employee ID already exists.")

    user_id = db.insert(
        "INSERT INTO users (email, password_hash, role, status) OUTPUT INSERTED.user_id VALUES (?, ?, ?, 'active')",
        email, hash_password(password), body.role,
    )
    if body.role == "student":
        db.execute(
            "INSERT INTO students (student_id, sname, roll_number, dept_id, semester_no, section_name) VALUES (?, ?, ?, ?, ?, ?)",
            user_id, body.name.strip(), body.roll_number.strip().upper(), dept_id, body.semester_no, body.section_name.strip().upper(),
        )
    elif body.role == "teacher":
        db.execute(
            "INSERT INTO teachers (teacher_id, tname, employee_id, dept_id, designation) VALUES (?, ?, ?, ?, ?)",
            user_id, body.name.strip(), body.employee_id.strip().upper(), dept_id, body.designation.strip() or None,
        )
    else:
        db.execute("INSERT INTO admins (admin_id, aname, access_level) VALUES (?, ?, 'full')", user_id, body.name.strip())
    return {"id": str(user_id), "password": None if body.password else DEFAULT_PASSWORD}


class UserPatch(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=100)
    email: str | None = Field(default=None, pattern=EMAIL_RE, max_length=150)
    status: str | None = Field(default=None, pattern="^(active|suspended)$")
    dept_id: str | None = None
    semester_no: int | None = Field(default=None, ge=1, le=12)
    section_name: str | None = Field(default=None, max_length=10)
    designation: str | None = Field(default=None, max_length=100)


@router.patch("/users/{user_id}")
def update_user(user_id: int, body: UserPatch, me: CurrentUser = Depends(require_admin), db: Db = Depends(get_db)):
    u = db.one("SELECT user_id, role FROM users WHERE user_id = ?", user_id)
    if not u:
        raise HTTPException(404, "User not found.")
    if body.status == "suspended" and user_id == me.id:
        raise HTTPException(422, "You can't suspend your own account.")
    if body.email:
        if db.scalar("SELECT COUNT(*) FROM users WHERE LOWER(email) = LOWER(?) AND user_id <> ?", body.email.strip(), user_id):
            raise HTTPException(409, "Another account already uses this email.")
        db.execute("UPDATE users SET email = ? WHERE user_id = ?", body.email.strip().lower(), user_id)
    if body.status:
        db.execute("UPDATE users SET status = ? WHERE user_id = ?", body.status, user_id)
    dept_id = int(body.dept_id) if body.dept_id and body.dept_id.isdigit() else None
    if u["role"] == "student":
        if body.name:
            db.execute("UPDATE students SET sname = ? WHERE student_id = ?", body.name.strip(), user_id)
        if body.dept_id is not None:
            db.execute("UPDATE students SET dept_id = ? WHERE student_id = ?", dept_id, user_id)
        if body.semester_no:
            db.execute("UPDATE students SET semester_no = ? WHERE student_id = ?", body.semester_no, user_id)
        if body.section_name:
            db.execute("UPDATE students SET section_name = ? WHERE student_id = ?", body.section_name.strip().upper(), user_id)
    elif u["role"] == "teacher":
        if body.name:
            db.execute("UPDATE teachers SET tname = ? WHERE teacher_id = ?", body.name.strip(), user_id)
        if body.dept_id is not None:
            db.execute("UPDATE teachers SET dept_id = ? WHERE teacher_id = ?", dept_id, user_id)
        if body.designation is not None:
            db.execute("UPDATE teachers SET designation = ? WHERE teacher_id = ?", body.designation.strip() or None, user_id)
    elif body.name:
        db.execute("UPDATE admins SET aname = ? WHERE admin_id = ?", body.name.strip(), user_id)
    return _user_out(db.one(USER_SELECT + " WHERE u.user_id = ?", user_id))


class PasswordIn(BaseModel):
    password: str = Field(default="", max_length=100)


@router.post("/users/{user_id}/password")
def reset_user_password(user_id: int, body: PasswordIn, _: CurrentUser = Depends(require_admin), db: Db = Depends(get_db)):
    password = body.password or DEFAULT_PASSWORD
    if len(password) < 8:
        raise HTTPException(422, "Use a password of at least 8 characters.")
    if not db.execute("UPDATE users SET password_hash = ? WHERE user_id = ?", hash_password(password), user_id):
        raise HTTPException(404, "User not found.")
    return {"ok": True, "password": None if body.password else DEFAULT_PASSWORD}


# ----------------------------------------------------------------- sessions


def _session_out(s: dict) -> dict:
    week = academic.academic_week(s) if s.get("start_date") else None
    return {
        "id": str(s["session_id"]), "name": s["session_name"], "active": bool(s.get("is_active", True)),
        "start_date": s["start_date"], "end_date": s["end_date"],
        "term": academic.term_label(s["start_date"], s["session_name"]),
        "current_week": week["current"] if week else None, "total_weeks": week["total"] if week else None,
    }


@router.get("/sessions")
def sessions(_: CurrentUser = Depends(require_admin), db: Db = Depends(get_db)):
    rows = db.all("SELECT session_id, session_name, is_active, start_date, end_date, teaching_end_date, finals_start_date, finals_end_date FROM sessions ORDER BY start_date DESC")
    return {"items": [_session_out(r) for r in rows]}


class SessionIn(BaseModel):
    name: str = Field(min_length=2, max_length=50)
    start_date: str = Field(pattern=r"^\d{4}-\d{2}-\d{2}$")
    end_date: str = Field(pattern=r"^\d{4}-\d{2}-\d{2}$")
    activate: bool = False


@router.post("/sessions")
def add_session(body: SessionIn, _: CurrentUser = Depends(require_admin), db: Db = Depends(get_db)):
    if body.end_date <= body.start_date:
        raise HTTPException(422, "The end date must be after the start date.")
    if body.activate:
        db.execute("UPDATE sessions SET is_active = 0")
    session_id = db.insert(
        "INSERT INTO sessions (session_name, is_active, start_date, end_date) OUTPUT INSERTED.session_id VALUES (?, ?, ?, ?)",
        body.name.strip(), 1 if body.activate else 0, body.start_date, body.end_date,
    )
    return {"id": str(session_id)}


@router.post("/sessions/{session_id}/activate")
def activate_session(session_id: int, _: CurrentUser = Depends(require_admin), db: Db = Depends(get_db)):
    if not db.scalar("SELECT COUNT(*) FROM sessions WHERE session_id = ?", session_id):
        raise HTTPException(404, "Session not found.")
    db.execute("UPDATE sessions SET is_active = CASE WHEN session_id = ? THEN 1 ELSE 0 END", session_id)
    return {"ok": True}


# ----------------------------------------------------------------- courses, offerings, sections


@router.get("/courses")
def courses(session_id: int | None = Query(default=None), _: CurrentUser = Depends(require_admin), db: Db = Depends(get_db)):
    """Courses with their offerings (per department/semester) and sections in one session."""
    session = (
        db.one("SELECT session_id, session_name, is_active, start_date, end_date, teaching_end_date, finals_start_date, finals_end_date FROM sessions WHERE session_id = ?", session_id)
        if session_id else academic.active_session(db)
    )
    sid = session["session_id"] if session else -1
    offerings = db.all(
        """
        SELECT oc.offered_id, oc.course_id, oc.semester, d.dept_id, d.dept_name
        FROM offered_courses oc JOIN departments d ON d.dept_id = oc.dept_id
        WHERE oc.session_id = ? ORDER BY d.dept_name, oc.semester
        """,
        sid,
    )
    sections = db.all(
        """
        SELECT a.allocation_id, a.offered_id, a.section_name, a.teacher_id, t.tname,
               (SELECT COUNT(*) FROM enrollments e WHERE e.allocation_id = a.allocation_id) AS students
        FROM allocations a JOIN teachers t ON t.teacher_id = a.teacher_id
        JOIN offered_courses oc ON oc.offered_id = a.offered_id
        WHERE oc.session_id = ? ORDER BY a.section_name
        """,
        sid,
    )
    out = []
    for c in db.all("SELECT course_id, course_code, course_name FROM courses ORDER BY course_code"):
        offs = []
        for o in (o for o in offerings if o["course_id"] == c["course_id"]):
            offs.append({
                "id": str(o["offered_id"]), "semester": o["semester"],
                "department": {"id": str(o["dept_id"]), "name": o["dept_name"]},
                "sections": [
                    {"id": str(s["allocation_id"]), "section": s["section_name"],
                     "teacher": {"id": str(s["teacher_id"]), "name": s["tname"]}, "students": s["students"]}
                    for s in sections if s["offered_id"] == o["offered_id"]
                ],
            })
        out.append({
            "id": str(c["course_id"]), "code": c["course_code"], "name": c["course_name"],
            "abbreviation": academic.abbreviation(c["course_name"]), "offerings": offs,
            "teachers": sorted({s["teacher"]["name"] for o in offs for s in o["sections"]}),
        })
    return {"session": _session_out(session) if session else None, "items": out}


class CourseIn(BaseModel):
    code: str = Field(min_length=2, max_length=20)
    name: str = Field(min_length=2, max_length=150)


@router.post("/courses")
def add_course(body: CourseIn, _: CurrentUser = Depends(require_admin), db: Db = Depends(get_db)):
    code = body.code.strip().upper()
    if db.scalar("SELECT COUNT(*) FROM courses WHERE course_code = ?", code):
        raise HTTPException(409, "A course with this code already exists.")
    course_id = db.insert("INSERT INTO courses (course_code, course_name) OUTPUT INSERTED.course_id VALUES (?, ?)", code, body.name.strip())
    return {"id": str(course_id)}


@router.patch("/courses/{course_id}")
def update_course(course_id: int, body: CourseIn, _: CurrentUser = Depends(require_admin), db: Db = Depends(get_db)):
    code = body.code.strip().upper()
    if db.scalar("SELECT COUNT(*) FROM courses WHERE course_code = ? AND course_id <> ?", code, course_id):
        raise HTTPException(409, "Another course already uses this code.")
    if not db.execute("UPDATE courses SET course_code = ?, course_name = ? WHERE course_id = ?", code, body.name.strip(), course_id):
        raise HTTPException(404, "Course not found.")
    return {"ok": True}


class OfferingIn(BaseModel):
    course_id: str
    session_id: str = ""  # empty -> active session
    semester: int = Field(ge=1, le=12)
    dept_id: str


@router.post("/offerings")
def add_offering(body: OfferingIn, _: CurrentUser = Depends(require_admin), db: Db = Depends(get_db)):
    session_id = int(body.session_id) if body.session_id.isdigit() else (academic.active_session(db) or {}).get("session_id")
    if not session_id:
        raise HTTPException(422, "Create and activate a session first.")
    if db.scalar(
        "SELECT COUNT(*) FROM offered_courses WHERE course_id = ? AND session_id = ? AND dept_id = ? AND semester = ?",
        int(body.course_id), session_id, int(body.dept_id), body.semester,
    ):
        raise HTTPException(409, "This course is already offered to that department and semester.")
    offered_id = db.insert(
        "INSERT INTO offered_courses (course_id, session_id, semester, dept_id) OUTPUT INSERTED.offered_id VALUES (?, ?, ?, ?)",
        int(body.course_id), session_id, body.semester, int(body.dept_id),
    )
    return {"id": str(offered_id)}


class AllocationIn(BaseModel):
    offered_id: str
    teacher_id: str
    section_name: str = Field(min_length=1, max_length=10)


def _check_teacher(db: Db, teacher_id: str) -> int:
    if not teacher_id.isdigit() or not db.scalar("SELECT COUNT(*) FROM teachers WHERE teacher_id = ?", int(teacher_id)):
        raise HTTPException(422, "Choose a teacher.")
    return int(teacher_id)


@router.post("/allocations")
def add_allocation(body: AllocationIn, _: CurrentUser = Depends(require_admin), db: Db = Depends(get_db)):
    teacher_id = _check_teacher(db, body.teacher_id)
    section = body.section_name.strip().upper()
    if db.scalar("SELECT COUNT(*) FROM allocations WHERE offered_id = ? AND section_name = ?", int(body.offered_id), section):
        raise HTTPException(409, f"Section {section} already exists for this offering.")
    allocation_id = db.insert(
        "INSERT INTO allocations (teacher_id, offered_id, section_name) OUTPUT INSERTED.allocation_id VALUES (?, ?, ?)",
        teacher_id, int(body.offered_id), section,
    )
    return {"id": str(allocation_id)}


class AllocationPatch(BaseModel):
    teacher_id: str


@router.patch("/allocations/{allocation_id}")
def reassign_allocation(allocation_id: int, body: AllocationPatch, _: CurrentUser = Depends(require_admin), db: Db = Depends(get_db)):
    """Give a section to another teacher (topic coverage and materials stay with the section)."""
    teacher_id = _check_teacher(db, body.teacher_id)
    if not db.execute("UPDATE allocations SET teacher_id = ? WHERE allocation_id = ?", teacher_id, allocation_id):
        raise HTTPException(404, "Section not found.")
    return {"ok": True}


@router.delete("/allocations/{allocation_id}")
def delete_allocation(allocation_id: int, _: CurrentUser = Depends(require_admin), db: Db = Depends(get_db)):
    if db.scalar("SELECT COUNT(*) FROM enrollments WHERE allocation_id = ?", allocation_id):
        raise HTTPException(409, "Remove the enrolled students first.")
    if db.scalar("SELECT COUNT(*) FROM materials WHERE allocation_id = ?", allocation_id):
        raise HTTPException(409, "This section has uploaded materials. Delete them first.")
    db.execute("DELETE FROM covered_topics WHERE allocation_id = ?", allocation_id)
    db.execute("UPDATE notifications SET allocation_id = NULL WHERE allocation_id = ?", allocation_id)
    if not db.execute("DELETE FROM allocations WHERE allocation_id = ?", allocation_id):
        raise HTTPException(404, "Section not found.")
    return {"ok": True}


# ----------------------------------------------------------------- enrolments


def _allocation_row(db: Db, allocation_id: int) -> dict:
    row = db.one(
        """
        SELECT a.allocation_id, a.section_name, t.tname, c.course_code, c.course_name, oc.semester, d.dept_name
        FROM allocations a JOIN teachers t ON t.teacher_id = a.teacher_id
        JOIN offered_courses oc ON oc.offered_id = a.offered_id JOIN courses c ON c.course_id = oc.course_id
        JOIN departments d ON d.dept_id = oc.dept_id WHERE a.allocation_id = ?
        """,
        allocation_id,
    )
    if not row:
        raise HTTPException(404, "Section not found.")
    return row


@router.get("/allocations/{allocation_id}/students")
def section_students(allocation_id: int, _: CurrentUser = Depends(require_admin), db: Db = Depends(get_db)):
    a = _allocation_row(db, allocation_id)
    rows = db.all(
        "SELECT s.student_id, s.sname, s.roll_number, u.email, u.status, e.enrolled_at FROM enrollments e "
        "JOIN students s ON s.student_id = e.student_id JOIN users u ON u.user_id = s.student_id "
        "WHERE e.allocation_id = ? ORDER BY s.roll_number",
        allocation_id,
    )
    return {
        "section": {"id": str(allocation_id), "section": a["section_name"], "teacher": a["tname"], "course_code": a["course_code"],
                    "course_name": a["course_name"], "semester": a["semester"], "department": a["dept_name"]},
        "students": [{"id": str(r["student_id"]), "name": r["sname"], "roll_number": r["roll_number"], "email": r["email"],
                      "status": r["status"], "enrolled_at": r["enrolled_at"]} for r in rows],
    }


class EnrolIn(BaseModel):
    roll_numbers: str = Field(min_length=1, max_length=20000)  # separated by commas, spaces or new lines


@router.post("/allocations/{allocation_id}/students")
def enrol_students(allocation_id: int, body: EnrolIn, _: CurrentUser = Depends(require_admin), db: Db = Depends(get_db)):
    _allocation_row(db, allocation_id)
    course_id = db.scalar(
        "SELECT oc.course_id FROM allocations a JOIN offered_courses oc ON oc.offered_id = a.offered_id WHERE a.allocation_id = ?",
        allocation_id,
    )
    added, already, not_found, other_section = [], [], [], []
    for roll in dict.fromkeys(r.strip().upper() for r in re.split(r"[\s,;]+", body.roll_numbers) if r.strip()):
        student_id = db.scalar("SELECT student_id FROM students WHERE roll_number = ?", roll)
        if not student_id:
            not_found.append(roll)
            continue
        if db.scalar("SELECT COUNT(*) FROM enrollments WHERE student_id = ? AND allocation_id = ?", student_id, allocation_id):
            already.append(roll)
            continue
        # One section per course: a student can't be in two sections of the same course.
        if db.scalar(
            "SELECT COUNT(*) FROM enrollments e JOIN allocations a ON a.allocation_id = e.allocation_id "
            "JOIN offered_courses oc ON oc.offered_id = a.offered_id WHERE e.student_id = ? AND oc.course_id = ?",
            student_id, course_id,
        ):
            other_section.append(roll)
            continue
        db.execute("INSERT INTO enrollments (student_id, allocation_id) VALUES (?, ?)", student_id, allocation_id)
        added.append(roll)
    return {"added": added, "already_enrolled": already, "not_found": not_found, "in_other_section": other_section}


@router.delete("/allocations/{allocation_id}/students/{student_id}")
def unenrol_student(allocation_id: int, student_id: int, _: CurrentUser = Depends(require_admin), db: Db = Depends(get_db)):
    if not db.execute("DELETE FROM enrollments WHERE allocation_id = ? AND student_id = ?", allocation_id, student_id):
        raise HTTPException(404, "This student isn't enrolled in the section.")
    return {"ok": True}


# ----------------------------------------------------------------- materials


@router.get("/materials")
def materials(
    q: str = Query(default="", max_length=100),
    status: str | None = Query(default=None, pattern="^(pending|processing|indexed|failed)$"),
    _: CurrentUser = Depends(require_admin),
    db: Db = Depends(get_db),
):
    where, params = ["1 = 1"], []
    if status:
        where.append("m.processing_status = ?")
        params.append(status)
    if q.strip():
        where.append("(m.title LIKE ? OR c.course_code LIKE ? OR c.course_name LIKE ? OR s.sname LIKE ? OR t.tname LIKE ?)")
        params += [f"%{q.strip()}%"] * 5
    rows = db.all(
        academic.MATERIAL_SELECT.replace("SELECT m.material_id", "SELECT TOP 200 m.material_id").replace(
            "FROM materials m", ", c.course_code, c.course_name, al.section_name, tp.week_no FROM materials m"
        )
        + f"""
        LEFT JOIN allocations al     ON al.allocation_id = m.allocation_id
        LEFT JOIN offered_courses oc ON oc.offered_id = COALESCE(m.offered_id, al.offered_id)
        LEFT JOIN courses c          ON c.course_id = oc.course_id
        LEFT JOIN topics tp          ON tp.topic_id = m.topic_id
        WHERE {' AND '.join(where)} ORDER BY m.upload_date DESC
        """,
        *params,
    )
    return {
        "items": [
            {
                "id": str(r["material_id"]), "title": r["title"], "type": academic.ui_material_type(r["file_type"]),
                "course": {"code": r["course_code"], "name": r["course_name"]} if r["course_code"] else None,
                "section": r["section_name"] or ("All sections" if r["uploader_role"] == "teacher" else None),
                "week_no": r["week_no"], "uploader": {"name": r["uploader_name"], "role": r["uploader_role"]},
                "visibility": r["visibility"], "status": r["processing_status"], "error": r["error_message"],
                "size_bytes": r["file_size_bytes"], "uploaded_at": r["upload_date"],
            }
            for r in rows
        ]
    }


@router.delete("/materials/{material_id}")
def remove_material(material_id: int, _: CurrentUser = Depends(require_admin), db: Db = Depends(get_db)):
    status = db.scalar("SELECT processing_status FROM materials WHERE material_id = ?", material_id)
    if status is None:
        raise HTTPException(404, "Material not found.")
    if status == "processing":
        raise HTTPException(409, "This material is still being processed. Try again when it's finished.")
    delete_material(db, material_id)
    return {"ok": True}


# ----------------------------------------------------------------- exam coverage


@router.get("/exam-coverage")
def exam_coverage(
    course_id: int | None = Query(default=None),
    exam_type: str | None = Query(default=None, alias="exam", pattern="^(mids|finals)$"),
    _: CurrentUser = Depends(require_admin),
    db: Db = Depends(get_db),
):
    """Common topics (taught by every teacher) of any course in the active session."""
    session = academic.active_session(db)
    if not session:
        return {"courses": [], "course": None}
    course_rows = db.all(
        "SELECT DISTINCT c.course_id, c.course_code, c.course_name FROM courses c "
        "JOIN offered_courses oc ON oc.course_id = c.course_id WHERE oc.session_id = ? ORDER BY c.course_code",
        session["session_id"],
    )
    if not course_rows:
        return {"courses": [], "course": None}
    c = next((r for r in course_rows if r["course_id"] == course_id), course_rows[0])
    window = exam.exam_window(session, exam_type, db, c["course_id"])
    cov = exam.coverage(db, c["course_id"], session["session_id"], window)
    return {
        "courses": [{"id": str(r["course_id"]), "code": r["course_code"], "title": r["course_name"]} for r in course_rows],
        "course": {"id": str(c["course_id"]), "code": c["course_code"], "title": c["course_name"]},
        **window,
        **exam.coverage_payload(cov),
    }
