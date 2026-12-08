"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { BookOpen, ChevronRight, Pencil, Plus, Trash2, UserCog, Users } from "lucide-react";

import ROUTES from "@/config/routes";
import adminService from "@/services/adminService";
import useAsyncData from "@/hooks/useAsyncData";

import Card from "@/components/ui/Card";
import ErrorState from "@/components/ui/ErrorState";
import FilterInput from "@/components/ui/FilterInput";
import TextField from "@/components/form/TextField";
import SelectField from "@/components/form/SelectField";
import { AdminHeader, AdminPage, Button, ConfirmDialog, EmptyState, Modal, Notice, Skeleton } from "@/components/admin/AdminUI";

const fetchCourses = () => adminService.listCourses();
const fetchDepartments = () => adminService.listDepartments();
const fetchTeachers = () => adminService.listUsers({ role: "teacher" }).then((r) => r.items);

const SEMESTERS = Array.from({ length: 12 }, (_, i) => ({ value: String(i + 1), label: `Semester ${i + 1}` }));

/**
 * One modal for every course/offering/section form.
 * dialog.type: course | offering | section | reassign
 */
function CourseFormModal({ dialog, departments, teachers, onClose, onSaved }) {
  const { type, course, offering, section } = dialog ?? {};
  const [values, setValues] = useState({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!dialog) return;
    setError("");
    setValues({
      code: course?.code ?? "",
      name: course?.name ?? "",
      deptId: "",
      semester: "",
      teacherId: section?.teacher.id ?? "",
      section: "",
    });
  }, [dialog, course, section]);

  const set = (key) => (e) => setValues((v) => ({ ...v, [key]: e?.target ? e.target.value : e }));

  const teacherOptions = teachers.map((t) => ({
    value: t.id,
    label: `${t.name}${t.employeeId ? ` (${t.employeeId})` : ""}${t.status === "suspended" ? " – suspended" : ""}`,
  }));

  const config = {
    course: {
      title: course ? `Edit ${course.code}` : "Add course",
      submit: course ? "Save changes" : "Add course",
      check: () => (values.code.trim().length < 2 ? "Enter the course code." : values.name.trim().length < 2 ? "Enter the course name." : ""),
      run: () =>
        course
          ? adminService.updateCourse(course.id, { code: values.code.trim(), name: values.name.trim() })
          : adminService.createCourse({ code: values.code.trim(), name: values.name.trim() }),
    },
    offering: {
      title: `Offer ${course?.code ?? "course"}`,
      submit: "Add offering",
      check: () => (!values.deptId ? "Choose a department." : !values.semester ? "Choose a semester." : ""),
      run: () => adminService.addOffering({ courseId: course.id, deptId: values.deptId, semester: values.semester }),
    },
    section: {
      title: "Add section",
      submit: "Add section",
      check: () => (!values.section?.trim() ? "Enter the section name, e.g. A." : !values.teacherId ? "Choose a teacher." : ""),
      run: () => adminService.addSection({ offeredId: offering.id, teacherId: values.teacherId, section: values.section.trim() }),
    },
    reassign: {
      title: `Reassign section ${section?.section ?? ""}`,
      submit: "Reassign",
      check: () => (!values.teacherId ? "Choose a teacher." : ""),
      run: () => adminService.reassignSection(section.id, values.teacherId),
    },
  }[type];

  const submit = async (e) => {
    e.preventDefault();
    const problem = config.check();
    if (problem) return setError(problem);
    setBusy(true);
    setError("");
    try {
      await config.run();
      onSaved();
      onClose();
    } catch (err) {
      setError(err.message || "Couldn’t save. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  if (!dialog || !config) return null;
  return (
    <Modal
      open
      title={config.title}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" form="admin-course-form" disabled={busy}>
            {busy ? "Saving…" : config.submit}
          </Button>
        </>
      }
    >
      <form id="admin-course-form" onSubmit={submit} className="space-y-3.5" noValidate>
        {type === "course" && (
          <>
            <TextField id="c-code" label="Course code" placeholder="CS-632" value={values.code ?? ""} onChange={set("code")} autoComplete="off" />
            <TextField id="c-name" label="Course name" placeholder="Multimodal AI" value={values.name ?? ""} onChange={set("name")} autoComplete="off" />
          </>
        )}

        {type === "offering" && (
          <>
            <p className="text-[13px] text-curio-muted">
              Offer <span className="font-semibold text-curio-ink">{course.name}</span> to a department and semester in the active session.
            </p>
            <SelectField
              id="o-dept"
              label="Department"
              placeholder={departments.length ? "Choose a department" : "No departments yet"}
              options={departments.map((d) => ({ value: d.id, label: d.name }))}
              value={values.deptId ?? ""}
              onChange={set("deptId")}
            />
            <SelectField id="o-sem" label="Semester" placeholder="Choose a semester" options={SEMESTERS} value={values.semester ?? ""} onChange={set("semester")} />
          </>
        )}

        {type === "section" && (
          <>
            <p className="text-[13px] text-curio-muted">
              {course.code} · {offering.department.name} · Semester {offering.semester}
            </p>
            <TextField id="s-name" label="Section" placeholder="A" maxLength={10} value={values.section ?? ""} onChange={set("section")} autoComplete="off" />
            <SelectField
              id="s-teacher"
              label="Teacher"
              placeholder={teachers.length ? "Choose a teacher" : "No teachers yet"}
              options={teacherOptions}
              value={values.teacherId ?? ""}
              onChange={set("teacherId")}
            />
          </>
        )}

        {type === "reassign" && (
          <>
            <p className="text-[13px] text-curio-muted">
              {course.code} · {offering.department.name} · Semester {offering.semester}. Topic coverage and materials stay with the section.
            </p>
            <SelectField id="r-teacher" label="New teacher" placeholder="Choose a teacher" options={teacherOptions} value={values.teacherId ?? ""} onChange={set("teacherId")} />
          </>
        )}

        <Notice>{error}</Notice>
        <button type="submit" className="hidden" aria-hidden="true" tabIndex={-1} />
      </form>
    </Modal>
  );
}

function SectionRow({ section, onReassign, onDelete }) {
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-[12px] bg-curio-canvas px-3 py-2.5">
      <Link
        href={ROUTES.admin.section(section.id)}
        className="group flex-1 min-w-[180px] flex items-center gap-3 rounded-[8px] focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent"
      >
        <span className="w-[34px] h-[34px] rounded-[10px] bg-white text-curio-primary text-[14px] font-bold flex items-center justify-center flex-shrink-0">
          {section.section}
        </span>
        <span className="flex-1 min-w-0">
          <span className="block text-[13.5px] font-semibold text-curio-ink truncate group-hover:text-curio-accent">{section.teacher.name}</span>
          <span className="flex items-center gap-1 text-[11.5px] text-curio-muted">
            <Users className="w-3 h-3" aria-hidden="true" />
            {section.students} {section.students === 1 ? "student" : "students"}
          </span>
        </span>
        <ChevronRight className="w-4 h-4 text-curio-muted transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
      </Link>
      <div className="flex gap-1">
        <Button variant="ghost" size="sm" icon={UserCog} onClick={onReassign}>
          Reassign
        </Button>
        <Button variant="dangerGhost" size="sm" icon={Trash2} onClick={onDelete} aria-label={`Delete section ${section.section}`}>
          Delete
        </Button>
      </div>
    </li>
  );
}

/** Admin screen: courses — offerings and sections of the active session, with management actions. */
export default function AdminCoursesScreen() {
  const { data, loading, error, reload } = useAsyncData(fetchCourses);
  const departments = useAsyncData(fetchDepartments);
  const teachers = useAsyncData(fetchTeachers);
  const [filter, setFilter] = useState("");
  const [dialog, setDialog] = useState(null);
  const [pendingDelete, setPendingDelete] = useState(null); // {course, offering, section}
  const [deleteState, setDeleteState] = useState({ busy: false, error: "" });
  const [notice, setNotice] = useState("");

  const courses = useMemo(() => {
    const term = filter.trim().toLowerCase();
    return (data?.items ?? []).filter(
      (c) =>
        !term ||
        `${c.code} ${c.name} ${c.abbreviation} ${c.teachers.join(" ")} ${c.offerings.map((o) => o.department.name).join(" ")}`
          .toLowerCase()
          .includes(term)
    );
  }, [data, filter]);

  const confirmDelete = async () => {
    setDeleteState({ busy: true, error: "" });
    try {
      await adminService.deleteSection(pendingDelete.section.id);
      setNotice(`Section ${pendingDelete.section.section} of ${pendingDelete.course.code} was deleted.`);
      setPendingDelete(null);
      setDeleteState({ busy: false, error: "" });
      reload();
    } catch (err) {
      setDeleteState({ busy: false, error: err.message || "Couldn’t delete the section." });
    }
  };

  const session = data?.session;

  return (
    <AdminPage>
      <AdminHeader
        title="Courses"
        subtitle={
          session
            ? `${session.term || session.name}${session.currentWeek ? ` · Week ${session.currentWeek} of ${session.totalWeeks}` : ""}`
            : "Offerings and sections of the active session"
        }
        action={
          <Button icon={Plus} onClick={() => setDialog({ type: "course" })}>
            Add course
          </Button>
        }
      />

      {loading && !data ? (
        <Skeleton heights={[50, 160, 160, 120]} />
      ) : error && !data ? (
        <ErrorState title="Couldn’t load courses" message={error.message} onRetry={reload} />
      ) : (
        <>
          {!session && (
            <div className="mt-4">
              <Notice>
                No session is active, so offerings and sections can’t be added.{" "}
                <Link href={ROUTES.admin.sessions} className="font-semibold underline">
                  Activate a session
                </Link>
              </Notice>
            </div>
          )}
          {notice && (
            <div className="mt-4">
              <Notice tone="success" onClose={() => setNotice("")}>
                {notice}
              </Notice>
            </div>
          )}

          <FilterInput className="mt-4" value={filter} onChange={setFilter} placeholder="Search course, teacher or department" />

          {courses.length === 0 ? (
            <EmptyState
              icon={BookOpen}
              title={filter ? "No matching courses" : "No courses yet"}
              message={filter ? `Nothing matches “${filter}”.` : "Add a course, then offer it to a department and semester."}
            />
          ) : (
            <ul className="mt-4 space-y-3">
              {courses.map((c) => (
                <Card as="li" key={c.id} className="px-4 py-4 lg:px-5">
                  <div className="flex flex-wrap items-start gap-3">
                    <div className="flex-1 min-w-[200px]">
                      <p className="text-[12.5px] font-bold text-curio-accent">
                        {c.code}
                        {c.abbreviation && ` • ${c.abbreviation}`}
                      </p>
                      <p className="text-[15.5px] lg:text-[16.5px] font-bold text-curio-ink">{c.name}</p>
                      {c.teachers.length > 0 && <p className="text-[12px] text-curio-muted">Taught by {c.teachers.join(", ")}</p>}
                    </div>
                    <div className="flex gap-1.5">
                      <Button variant="secondary" size="sm" icon={Pencil} onClick={() => setDialog({ type: "course", course: c })}>
                        Edit
                      </Button>
                      <Button variant="secondary" size="sm" icon={Plus} disabled={!session} onClick={() => setDialog({ type: "offering", course: c })}>
                        Offering
                      </Button>
                    </div>
                  </div>

                  {c.offerings.length === 0 ? (
                    <p className="mt-3 text-[12.5px] text-curio-muted">Not offered in this session yet.</p>
                  ) : (
                    <div className="mt-3 space-y-3">
                      {c.offerings.map((o) => (
                        <div key={o.id} className="border-t border-[#EEF0F6] pt-3">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="flex-1 min-w-[160px] text-[13.5px] font-semibold text-curio-ink">
                              {o.department.name} · Semester {o.semester}
                            </p>
                            <Button variant="ghost" size="sm" icon={Plus} onClick={() => setDialog({ type: "section", course: c, offering: o })}>
                              Add section
                            </Button>
                          </div>
                          {o.sections.length === 0 ? (
                            <p className="mt-1 text-[12px] text-curio-muted">No sections yet. Add one and assign a teacher.</p>
                          ) : (
                            <ul className="mt-2 grid gap-2 md:grid-cols-2">
                              {o.sections.map((s) => (
                                <SectionRow
                                  key={s.id}
                                  section={s}
                                  onReassign={() => setDialog({ type: "reassign", course: c, offering: o, section: s })}
                                  onDelete={() => {
                                    setDeleteState({ busy: false, error: "" });
                                    setPendingDelete({ course: c, offering: o, section: s });
                                  }}
                                />
                              ))}
                            </ul>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </Card>
              ))}
            </ul>
          )}
        </>
      )}

      <CourseFormModal
        dialog={dialog}
        departments={departments.data ?? []}
        teachers={teachers.data ?? []}
        onClose={() => setDialog(null)}
        onSaved={reload}
      />
      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete section?"
        message={
          pendingDelete &&
          `Section ${pendingDelete.section.section} of ${pendingDelete.course.code} (${pendingDelete.offering.department.name}, semester ${pendingDelete.offering.semester}) will be removed. Sections with enrolled students or uploaded materials can’t be deleted.`
        }
        busy={deleteState.busy}
        error={deleteState.error}
        onConfirm={confirmDelete}
        onClose={() => setPendingDelete(null)}
      />
    </AdminPage>
  );
}
