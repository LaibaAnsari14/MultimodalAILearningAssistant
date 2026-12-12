"""
Exam preparation: which weeks an exam covers, and which topics every teacher of
a course has taught ("common topics").

Exam windows
  * Defaults: mid-term exam ("mids") weeks 1-8, final exam ("finals") week 9 to
    the last teaching week (Fall 2026: weeks 9-17; finals are held 26-31 Dec).
  * Any teacher of the course can change the weeks of either exam for the
    semester (table exam_settings, one row per course + session + exam). The
    exam is common to every section, so the change applies to all teachers
    and students of the course. Ranges may overlap (e.g. a comprehensive final).
  * The exam shown first follows the current week: up to the mid-term's last
    week -> mids, after it -> finals.

Common topics
  A course can be taught by several teachers (one per section, across
  departments). Every teacher marks what they have taught in the Topic Tracker
  (covered_topics, per section). A topic is *common* when EVERY teacher of the
  course has marked it taught in at least one of their sections. A topic is a
  sub-topic of a week lecture, or the lecture itself if it has no sub-topics.
  By default an exam covers the common topics of its weeks.

Topic changes (table exam_topic_overrides)
  Any teacher of the course can include or exclude single topics or whole
  lectures for an exam, from any week: e.g. add week 4 (or one topic of it)
  to the final, or drop a topic from the mid-term. A change is stored only
  when it differs from the default, and applies to every section.

Exam topics = (common topics of the exam weeks) + included - excluded.
Exam summaries, quizzes and shared materials use only the exam topics.
"""

from ..db import Db
from . import academic

MIDS_LAST_WEEK = 8
EXAM_LABELS = {"mids": "Mid-term exam", "finals": "Final exam"}
MAX_WEEK = 20


# ----------------------------------------------------------------- exam window


def default_weeks(session: dict | None) -> dict[str, tuple[int, int]]:
    """Mid-term weeks 1-8; final weeks 9 to the semester's last teaching week."""
    week = academic.academic_week(session)
    total = max(MIDS_LAST_WEEK + 1, week["total"] if week else 16)
    return {"mids": (1, MIDS_LAST_WEEK), "finals": (MIDS_LAST_WEEK + 1, total)}


def max_week(session: dict | None) -> int:
    """Highest week a teacher can pick: the semester length (at least 16)."""
    week = academic.academic_week(session)
    return min(MAX_WEEK, max(16, week["total"] if week else 16))


def saved_weeks(db: Db, course_id: int, session_id: int) -> dict:
    """{exam: {from_week, to_week, updated_by}} for the exams a teacher has changed."""
    rows = db.all(
        """
        SELECT es.exam_type, es.from_week, es.to_week, COALESCE(t.tname, ad.aname, u.email) AS updated_by
        FROM exam_settings es
        LEFT JOIN users u    ON u.user_id = es.updated_by
        LEFT JOIN teachers t ON t.teacher_id = es.updated_by
        LEFT JOIN admins ad  ON ad.admin_id = es.updated_by
        WHERE es.course_id = ? AND es.session_id = ?
        """,
        course_id, session_id,
    )
    return {r["exam_type"]: r for r in rows}


def exam_window(session: dict | None, exam: str | None = None, db: Db | None = None, course_id: int | None = None) -> dict:
    """{exam, label, default_exam, from_week, to_week, custom, updated_by, current_week, total_weeks, max_week}.

    With db + course_id, the weeks a teacher saved for that course are used;
    otherwise the defaults (1-8 / 9-last teaching week)."""
    week = academic.academic_week(session) or {"current": 1, "total": 16}
    defaults = default_weeks(session)
    saved = saved_weeks(db, course_id, session["session_id"]) if db is not None and course_id and session else {}
    weeks = {e: (saved[e]["from_week"], saved[e]["to_week"]) if e in saved else defaults[e] for e in EXAM_LABELS}
    default = "mids" if week["current"] <= weeks["mids"][1] else "finals"
    exam = exam if exam in EXAM_LABELS else default
    first, last = weeks[exam]
    return {
        "exam": exam, "label": EXAM_LABELS[exam], "default_exam": default,
        "from_week": first, "to_week": last,
        "custom": exam in saved, "updated_by": saved[exam]["updated_by"] if exam in saved else None,
        "default_from_week": defaults[exam][0], "default_to_week": defaults[exam][1],
        "current_week": week["current"], "total_weeks": week["total"], "max_week": max_week(session),
    }


def set_weeks(db: Db, course_id: int, session_id: int, exam: str, from_week: int, to_week: int, user_id: int) -> None:
    """Save the weeks of one exam for the course (all sections). Defaults -> row removed."""
    db.execute("DELETE FROM exam_settings WHERE course_id = ? AND session_id = ? AND exam_type = ?", course_id, session_id, exam)
    if (from_week, to_week) != default_weeks(academic.get_session(db, session_id))[exam]:
        db.execute(
            "INSERT INTO exam_settings (course_id, session_id, exam_type, from_week, to_week, updated_by) VALUES (?, ?, ?, ?, ?, ?)",
            course_id, session_id, exam, from_week, to_week, user_id,
        )


# ----------------------------------------------------------------- teachers of a course


def course_sections(db: Db, course_id: int, session_id: int) -> list[dict]:
    """Every section (allocation) of the course in this session, across departments."""
    return db.all(
        """
        SELECT a.allocation_id, a.section_name, a.teacher_id, t.tname, oc.offered_id, oc.semester, d.dept_name
        FROM allocations a
        JOIN offered_courses oc ON oc.offered_id = a.offered_id
        JOIN teachers t         ON t.teacher_id = a.teacher_id
        LEFT JOIN departments d ON d.dept_id = oc.dept_id
        WHERE oc.course_id = ? AND oc.session_id = ?
        ORDER BY t.tname, d.dept_name, a.section_name
        """,
        course_id, session_id,
    )


def course_teachers(db: Db, course_id: int, session_id: int) -> list[dict]:
    teachers: dict[int, dict] = {}
    for s in course_sections(db, course_id, session_id):
        t = teachers.setdefault(s["teacher_id"], {"id": s["teacher_id"], "name": s["tname"], "allocation_ids": [], "sections": []})
        t["allocation_ids"].append(s["allocation_id"])
        t["sections"].append(f"{s['dept_name'] or ''} {s['section_name']}".strip())
    return list(teachers.values())


# ----------------------------------------------------------------- coverage


def topic_overrides(db: Db, course_id: int, session_id: int, exam: str) -> dict[int, bool]:
    """{topic_id: included} for the topics a teacher included or excluded for this exam."""
    rows = db.all(
        "SELECT topic_id, included FROM exam_topic_overrides WHERE course_id = ? AND session_id = ? AND exam_type = ?",
        course_id, session_id, exam,
    )
    return {r["topic_id"]: bool(r["included"]) for r in rows}


def coverage(db: Db, course_id: int, session_id: int, window: dict) -> dict:
    """Lectures of the exam with, for every topic, which teachers taught it and
    whether it is in the exam.

    A topic (sub-topic, or a lecture without sub-topics) is in the exam when it
    is common and in the exam weeks, unless a teacher included / excluded it.

    Returns {
      teachers: [{id, name, sections, taught_count}],
      lectures: lectures in the exam weeks, plus lectures from other weeks with
                an included topic: [{id, week_no, title, status, in_window, included_count, topics: [...]}],
      other_lectures: lectures outside the exam weeks with nothing included (can be added),
      exam_unit_ids: ids of the topics in the exam,
      full_lecture_ids: lectures whose every topic is in the exam,
      lecture_ids_with_exam_topics: lectures with at least one topic in the exam,
      defaults: {topic_id: in the exam without any teacher change},
    }
    """
    teachers = course_teachers(db, course_id, session_id)
    allocation_teacher = {a: t["id"] for t in teachers for a in t["allocation_ids"]}
    taught: dict[int, set[int]] = {}  # topic_id -> teacher ids
    if allocation_teacher:
        marks = ",".join("?" * len(allocation_teacher))
        for r in db.all(
            f"SELECT topic_id, allocation_id FROM covered_topics WHERE is_taught = 1 AND allocation_id IN ({marks})",
            *allocation_teacher.keys(),
        ):
            taught.setdefault(r["topic_id"], set()).add(allocation_teacher[r["allocation_id"]])

    names = {t["id"]: t["name"] for t in teachers}
    all_teachers = set(names)
    overrides = topic_overrides(db, course_id, session_id, window["exam"])
    defaults: dict[int, bool] = {}

    def unit(topic: dict, in_window: bool) -> dict:
        by = taught.get(topic["topic_id"], set())
        common = bool(all_teachers) and all_teachers <= by
        default = in_window and common
        included = overrides.get(topic["topic_id"], default)
        defaults[topic["topic_id"]] = default
        return {
            "id": topic["topic_id"], "title": topic["topic_name"], "common": common, "included": included,
            "change": None if included == default else ("added" if included else "removed"),
            "taught_by": [names[i] for i in sorted(by) if i in names],
        }

    topics = academic.course_topics(db, course_id, session_id)
    lectures, others, exam_units, full, with_exam = [], [], [], [], []
    for p in (t for t in topics if t["parent_topic_id"] is None):
        in_window = window["from_week"] <= p["week_no"] <= window["to_week"]
        children = [unit(c, in_window) for c in topics if c["parent_topic_id"] == p["topic_id"]]
        own = unit(p, in_window)
        units = children or [own]
        common = [u for u in units if u["common"]]
        included = [u for u in units if u["included"]]
        status = "common" if len(common) == len(units) else "partial" if common else "none"
        lecture = {
            "id": p["topic_id"], "week_no": p["week_no"], "title": p["topic_name"], "status": status,
            "in_window": in_window, "common_count": len(common), "topic_count": len(units),
            "included_count": len(included),
            "included": own["included"] if not children else len(included) == len(units),
            "change": own["change"] if not children else None,
            "taught_by": own["taught_by"] if not children else sorted({n for u in children for n in u["taught_by"]}),
            "topics": children,
        }
        if not in_window and not included:
            others.append(lecture)
            continue
        lectures.append(lecture)
        exam_units += [u["id"] for u in included]
        if included:
            with_exam.append(p["topic_id"])
        if len(included) == len(units):
            full.append(p["topic_id"])

    for t in teachers:
        t["taught_count"] = sum(1 for tid, by in taught.items() if t["id"] in by)
    return {
        "teachers": teachers, "lectures": lectures, "other_lectures": others, "exam_unit_ids": exam_units,
        "full_lecture_ids": full, "lecture_ids_with_exam_topics": with_exam, "defaults": defaults,
    }


def set_topics(db: Db, course_id: int, session_id: int, window: dict, topic_ids: list[int], include: bool, user_id: int) -> None:
    """Include or exclude topics for one exam (all sections). A lecture id stands for
    all its sub-topics. A change that matches the default is removed instead."""
    cov = coverage(db, course_id, session_id, window)
    children: dict[int, list[int]] = {}
    for l in cov["lectures"] + cov["other_lectures"]:
        children[l["id"]] = [t["id"] for t in l["topics"]] or [l["id"]]
    units = {u for tid in topic_ids for u in children.get(tid, [tid])}
    unknown = units - cov["defaults"].keys()
    if unknown:
        raise ValueError("Some topics don't belong to this course.")
    for u in units:
        db.execute(
            "DELETE FROM exam_topic_overrides WHERE course_id = ? AND session_id = ? AND exam_type = ? AND topic_id = ?",
            course_id, session_id, window["exam"], u,
        )
        if include != cov["defaults"][u]:
            db.execute(
                "INSERT INTO exam_topic_overrides (course_id, session_id, exam_type, topic_id, included, updated_by) "
                "VALUES (?, ?, ?, ?, ?, ?)",
                course_id, session_id, window["exam"], u, 1 if include else 0, user_id,
            )


def reset_topics(db: Db, course_id: int, session_id: int, exam: str) -> None:
    db.execute("DELETE FROM exam_topic_overrides WHERE course_id = ? AND session_id = ? AND exam_type = ?", course_id, session_id, exam)


def _lecture_payload(l: dict) -> dict:
    return {
        "id": str(l["id"]), "week_no": l["week_no"], "title": l["title"], "status": l["status"],
        "in_window": l["in_window"], "common_count": l["common_count"], "topic_count": l["topic_count"],
        "included_count": l["included_count"], "included": l["included"], "change": l["change"],
        "taught_by": l["taught_by"],
        "topics": [
            {"id": str(t["id"]), "title": t["title"], "common": t["common"], "included": t["included"],
             "change": t["change"], "taught_by": t["taught_by"]}
            for t in l["topics"]
        ],
    }


def coverage_payload(cov: dict, editable: bool = False) -> dict:
    """JSON shape shared by the student, teacher and admin exam screens.
    editable adds the lectures of other weeks a teacher can add to the exam."""
    units = [t for l in cov["lectures"] for t in (l["topics"] or [l])]
    payload = {
        "teachers": [
            {"id": str(t["id"]), "name": t["name"], "sections": t["sections"], "taught_count": t["taught_count"]}
            for t in cov["teachers"]
        ],
        "lectures": [_lecture_payload(l) for l in cov["lectures"]],
        "exam_topics_count": len(cov["exam_unit_ids"]),
        "common_topics_count": sum(l["common_count"] for l in cov["lectures"] if l["in_window"]),
        "added_count": sum(1 for u in units if u["change"] == "added"),
        "removed_count": sum(1 for u in units if u["change"] == "removed"),
    }
    if editable:
        payload["other_lectures"] = [_lecture_payload(l) for l in cov["other_lectures"]]
    return payload


def exam_topic_names(db: Db, cov: dict) -> list[str]:
    ids = cov["exam_unit_ids"]
    if not ids:
        return []
    marks = ",".join("?" * len(ids))
    return [r["topic_name"] for r in db.all(f"SELECT topic_name FROM topics WHERE topic_id IN ({marks}) ORDER BY week_no, topic_id", *ids)]


# ----------------------------------------------------------------- materials


def exam_material_ids(db: Db, course_id: int, session_id: int, cov: dict) -> list[int]:
    """Indexed, public teacher uploads (from any teacher of the course) linked to a
    lecture that has at least one exam topic."""
    lecture_ids = cov["lecture_ids_with_exam_topics"]
    if not lecture_ids:
        return []
    marks = ",".join("?" * len(lecture_ids))
    rows = db.all(
        f"""
        SELECT m.material_id FROM materials m
        JOIN users u ON u.user_id = m.uploaded_by AND u.role = 'teacher'
        LEFT JOIN allocations a ON a.allocation_id = m.allocation_id
        JOIN offered_courses oc ON oc.offered_id = COALESCE(m.offered_id, a.offered_id)
        WHERE oc.course_id = ? AND oc.session_id = ? AND m.visibility = 'public'
          AND m.processing_status = 'indexed' AND m.topic_id IN ({marks})
        ORDER BY m.upload_date
        """,
        course_id, session_id, *lecture_ids,
    )
    return [r["material_id"] for r in rows]


def exam_chunks(db: Db, material_ids: list[int], cov: dict) -> list[dict]:
    """Chunks of the exam materials that belong to exam topics."""
    if not material_ids:
        return []
    ids = ",".join(str(int(i)) for i in material_ids)
    units = cov["exam_unit_ids"] or [0]
    full = cov["full_lecture_ids"] or [0]
    return db.all(
        f"""
        SELECT dc.chunk_id, dc.topic_id, dc.chunk_text AS text, dc.page_number AS page, dc.section_heading AS heading, dc.material_id
        FROM document_chunks dc JOIN materials m ON m.material_id = dc.material_id
        WHERE dc.material_id IN ({ids})
          AND (dc.topic_id IN ({','.join('?' * len(units))})
               OR ((dc.topic_id IS NULL OR dc.topic_id = m.topic_id) AND m.topic_id IN ({','.join('?' * len(full))})))
        ORDER BY m.topic_id, dc.material_id, dc.chunk_index
        """,
        *units, *full,
    )


def student_can_see_exam_material(db: Db, student_id: int, material_id: int) -> bool:
    """Students may open another teacher's lecture material when it covers an exam
    topic of a course they are enrolled in (for either exam)."""
    course = academic.material_course(db, material_id)
    if not course or not course["course_id"]:
        return False
    if not any(a["course_id"] == course["course_id"] and a["session_id"] == course["session_id"]
               for a in academic.student_allocations(db, student_id)):
        return False
    session = academic.get_session(db, course["session_id"])
    for exam in EXAM_LABELS:
        cov = coverage(db, course["course_id"], course["session_id"], exam_window(session, exam, db, course["course_id"]))
        if material_id in exam_material_ids(db, course["course_id"], course["session_id"], cov):
            return True
    return False
