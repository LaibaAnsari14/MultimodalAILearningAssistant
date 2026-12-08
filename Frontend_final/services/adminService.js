/**
 * Admin Service — overview, users, departments, sessions, courses / offerings /
 * sections, enrolments, materials moderation and exam coverage.
 * Talks to the real API (admin screens have no mock data). Returns camelCase UI models.
 */

import { ENDPOINTS, USE_MOCK_API } from "@/config/api";
import ApiService from "./apiClient";
import { toCoverage } from "./examService";

function ensureApi() {
  if (USE_MOCK_API) throw new Error("Admin screens need the backend (set NEXT_PUBLIC_USE_MOCK_API=false).");
}

/** Drops empty values so they don't end up as `?q=&status=` in query strings. */
const clean = (params) => Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== ""));

const toSession = (s) =>
  s && {
    id: s.id,
    name: s.name,
    active: s.active,
    startDate: s.start_date,
    endDate: s.end_date,
    term: s.term,
    currentWeek: s.current_week,
    totalWeeks: s.total_weeks,
  };

const toUser = (u) => ({
  id: u.id,
  role: u.role,
  name: u.name,
  email: u.email,
  status: u.status,
  rollNumber: u.roll_number,
  employeeId: u.employee_id,
  semester: u.semester,
  section: u.section,
  designation: u.designation,
  accessLevel: u.access_level,
  department: u.department, // {id, name} | null
  createdAt: u.created_at,
  lastLoginAt: u.last_login_at,
});

const toCourse = (c) => ({
  id: c.id,
  code: c.code,
  name: c.name,
  abbreviation: c.abbreviation,
  teachers: c.teachers,
  offerings: c.offerings.map((o) => ({
    id: o.id,
    semester: o.semester,
    department: o.department,
    sections: o.sections.map((s) => ({ id: s.id, section: s.section, teacher: s.teacher, students: s.students })),
  })),
});

const toMaterial = (m) => ({
  id: m.id,
  title: m.title,
  type: m.type,
  course: m.course, // {code, name} | null
  section: m.section,
  weekNo: m.week_no,
  uploader: m.uploader, // {name, role}
  visibility: m.visibility,
  status: m.status,
  error: m.error,
  sizeBytes: m.size_bytes,
  uploadedAt: m.uploaded_at,
  // view=1: Word/PowerPoint files open as an in-app preview instead of downloading.
  fileUrl: ApiService.fileUrl(`${ENDPOINTS.materials.file(m.id)}&view=1`),
});

export const adminService = {
  async getOverview() {
    ensureApi();
    const d = await ApiService.get(ENDPOINTS.admin.overview);
    const c = d.counts ?? {};
    return {
      session: toSession(d.session),
      examPeriod: d.exam_period
        ? { exam: d.exam_period.exam, label: d.exam_period.label, fromWeek: d.exam_period.from_week, toWeek: d.exam_period.to_week }
        : null,
      counts: {
        students: c.students ?? 0,
        teachers: c.teachers ?? 0,
        suspended: c.suspended ?? 0,
        courses: c.courses ?? 0,
        sections: c.sections ?? 0,
        materials: c.materials ?? 0,
        indexed: c.indexed ?? 0,
        failed: c.failed ?? 0,
        processing: c.processing ?? 0,
        pendingReviews: c.pending_reviews ?? 0,
        tutorQuestionsWeek: c.tutor_questions_week ?? 0,
        quizzesWeek: c.quizzes_week ?? 0,
      },
      recentMaterials: (d.recent_materials ?? []).map((m) => ({
        id: m.id,
        title: m.title,
        courseCode: m.course_code,
        uploader: m.uploader,
        uploaderRole: m.uploader_role,
        status: m.status,
        uploadedAt: m.uploaded_at,
      })),
    };
  },

  // ------------------------------------------------------------ departments

  async listDepartments() {
    ensureApi();
    return (await ApiService.get(ENDPOINTS.admin.departments)).items;
  },

  async addDepartment(name) {
    ensureApi();
    return ApiService.post(ENDPOINTS.admin.departments, { name });
  },

  // ------------------------------------------------------------ users

  /** @param {{role?: string, q?: string, status?: string}} [filters] */
  async listUsers({ role, q, status } = {}) {
    ensureApi();
    const d = await ApiService.get(ENDPOINTS.admin.users(clean({ role, q, status })));
    return { total: d.total, items: d.items.map(toUser) };
  },

  /**
   * @param {{role: string, name: string, email: string, password?: string, rollNumber?: string,
   *          employeeId?: string, deptId?: string, semester?: number, section?: string, designation?: string}} input
   * @returns {Promise<{id: string, password: string|null}>} password is the default one when none was given
   */
  async createUser(input) {
    ensureApi();
    return ApiService.post(ENDPOINTS.admin.createUser, {
      role: input.role,
      name: input.name,
      email: input.email,
      password: input.password ?? "",
      roll_number: input.rollNumber ?? "",
      employee_id: input.employeeId ?? "",
      dept_id: input.deptId ?? "",
      semester_no: input.semester ? Number(input.semester) : null,
      section_name: input.section ?? "",
      designation: input.designation ?? "",
    });
  },

  /** Only the given fields are changed. */
  async updateUser(id, { name, email, status, deptId, semester, section, designation }) {
    ensureApi();
    const body = clean({
      name,
      email,
      status,
      semester_no: semester ? Number(semester) : undefined,
      section_name: section,
      designation,
    });
    if (deptId !== undefined) body.dept_id = deptId ?? "";
    if (designation !== undefined) body.designation = designation;
    return toUser(await ApiService.patch(ENDPOINTS.admin.user(id), body));
  },

  /** @returns {Promise<{ok: true, password: string|null}>} */
  async resetPassword(id, password = "") {
    ensureApi();
    return ApiService.post(ENDPOINTS.admin.userPassword(id), { password });
  },

  // ------------------------------------------------------------ sessions

  async listSessions() {
    ensureApi();
    return (await ApiService.get(ENDPOINTS.admin.sessions)).items.map(toSession);
  },

  /** @param {{name: string, startDate: string, endDate: string, activate: boolean}} input */
  async createSession({ name, startDate, endDate, activate }) {
    ensureApi();
    return ApiService.post(ENDPOINTS.admin.sessions, { name, start_date: startDate, end_date: endDate, activate });
  },

  async activateSession(id) {
    ensureApi();
    return ApiService.post(ENDPOINTS.admin.activateSession(id));
  },

  // ------------------------------------------------------------ courses, offerings, sections

  async listCourses(sessionId) {
    ensureApi();
    const d = await ApiService.get(ENDPOINTS.admin.courses(sessionId));
    return { session: toSession(d.session), items: d.items.map(toCourse) };
  },

  async createCourse({ code, name }) {
    ensureApi();
    return ApiService.post(ENDPOINTS.admin.createCourse, { code, name });
  },

  async updateCourse(id, { code, name }) {
    ensureApi();
    return ApiService.patch(ENDPOINTS.admin.course(id), { code, name });
  },

  /** @param {{courseId: string, deptId: string, semester: number, sessionId?: string}} input */
  async addOffering({ courseId, deptId, semester, sessionId }) {
    ensureApi();
    return ApiService.post(ENDPOINTS.admin.offerings, {
      course_id: courseId,
      dept_id: deptId,
      semester: Number(semester),
      session_id: sessionId ?? "",
    });
  },

  /** @param {{offeredId: string, teacherId: string, section: string}} input */
  async addSection({ offeredId, teacherId, section }) {
    ensureApi();
    return ApiService.post(ENDPOINTS.admin.allocations, { offered_id: offeredId, teacher_id: teacherId, section_name: section });
  },

  async reassignSection(allocationId, teacherId) {
    ensureApi();
    return ApiService.patch(ENDPOINTS.admin.allocation(allocationId), { teacher_id: teacherId });
  },

  async deleteSection(allocationId) {
    ensureApi();
    return ApiService.delete(ENDPOINTS.admin.allocation(allocationId));
  },

  // ------------------------------------------------------------ enrolments

  async getSection(allocationId) {
    ensureApi();
    const d = await ApiService.get(ENDPOINTS.admin.allocationStudents(allocationId));
    return {
      section: {
        id: d.section.id,
        section: d.section.section,
        teacher: d.section.teacher,
        courseCode: d.section.course_code,
        courseName: d.section.course_name,
        semester: d.section.semester,
        department: d.section.department,
      },
      students: d.students.map((s) => ({
        id: s.id,
        name: s.name,
        rollNumber: s.roll_number,
        email: s.email,
        status: s.status,
        enrolledAt: s.enrolled_at,
      })),
    };
  },

  /**
   * @param {string} rollNumbers - separated by commas, spaces or new lines
   * @returns {Promise<{added: string[], alreadyEnrolled: string[], notFound: string[], inOtherSection: string[]}>}
   */
  async enrolStudents(allocationId, rollNumbers) {
    ensureApi();
    const r = await ApiService.post(ENDPOINTS.admin.allocationStudents(allocationId), { roll_numbers: rollNumbers });
    return { added: r.added, alreadyEnrolled: r.already_enrolled, notFound: r.not_found, inOtherSection: r.in_other_section };
  },

  async unenrolStudent(allocationId, studentId) {
    ensureApi();
    return ApiService.delete(ENDPOINTS.admin.allocationStudent(allocationId, studentId));
  },

  // ------------------------------------------------------------ materials

  /** @param {{q?: string, status?: "pending"|"processing"|"indexed"|"failed"}} [filters] */
  async listMaterials({ q, status } = {}) {
    ensureApi();
    return (await ApiService.get(ENDPOINTS.admin.materials(clean({ q, status })))).items.map(toMaterial);
  },

  async deleteMaterial(id) {
    ensureApi();
    return ApiService.delete(ENDPOINTS.admin.material(id));
  },

  // ------------------------------------------------------------ exam coverage

  /**
   * @param {string} [courseId]
   * @param {"mids"|"finals"} [exam] - omit for the current exam period
   */
  async getExamCoverage(courseId, exam) {
    ensureApi();
    const raw = await ApiService.get(ENDPOINTS.admin.examCoverage(courseId, exam));
    return {
      courses: raw.courses ?? [],
      course: raw.course ?? null,
      coverage: raw.course ? toCoverage(raw) : null,
    };
  },
};

export default adminService;
