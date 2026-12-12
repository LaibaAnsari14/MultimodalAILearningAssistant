/**
 * Teacher Service — dashboard, profile, topic tracker, uploads, processing
 * status and student upload reviews. Talks to the real API (teacher screens
 * have no mock data). Returns camelCase UI models.
 */

import { ENDPOINTS, USE_MOCK_API } from "@/config/api";
import ApiService from "./apiClient";
import { toCoverage } from "./examService";

function ensureApi() {
  if (USE_MOCK_API) throw new Error("Teacher screens need the backend (set NEXT_PUBLIC_USE_MOCK_API=false).");
}

const toCourse = (c) => ({
  offeredId: c.offered_id,
  courseId: c.course_id,
  code: c.code,
  name: c.name,
  abbreviation: c.abbreviation,
  semester: c.semester,
  department: c.department,
  sections: c.sections.map((s) => ({
    allocationId: s.allocation_id,
    section: s.section,
    taughtPercent: s.taught_percent,
  })),
});

const toProfile = (p) => ({
  id: p.id,
  fullName: p.full_name,
  employeeId: p.employee_id,
  designation: p.designation,
  department: p.department,
  email: p.email,
  contactEmail: p.contact_email,
  phone: p.phone,
  bio: p.bio,
  avatarUrl: p.avatar_url,
  term: p.term,
  coursesCount: p.courses_count,
  sectionsCount: p.sections_count,
  courses: (p.courses ?? []).map(toCourse),
});

export const teacherService = {
  async getDashboard() {
    ensureApi();
    const d = await ApiService.get(ENDPOINTS.teacher.dashboard);
    return {
      teacher: d.teacher,
      term: d.term,
      coursesCount: d.courses_count,
      allocationsCount: d.allocations_count,
      materialsCount: d.materials_count,
      pendingReviews: d.pending_reviews,
      unreadNotifications: d.unread_notifications,
      courses: d.courses.map(toCourse),
    };
  },

  async getProfile() {
    ensureApi();
    return toProfile(await ApiService.get(ENDPOINTS.teacher.profile));
  },

  /** @param {{fullName: string, contactEmail: string, phone: string, bio: string}} input */
  async updateProfile({ fullName, contactEmail, phone, bio }) {
    ensureApi();
    return toProfile(
      await ApiService.patch(ENDPOINTS.teacher.profile, { full_name: fullName, contact_email: contactEmail, phone, bio })
    );
  },

  async getTracker(allocationId) {
    ensureApi();
    const t = await ApiService.get(ENDPOINTS.teacher.tracker(allocationId));
    return {
      allocations: t.allocations,
      allocation: t.allocation
        ? {
            id: t.allocation.id,
            courseId: t.allocation.course_id,
            offeredId: t.allocation.offered_id,
            code: t.allocation.code,
            name: t.allocation.name,
            section: t.allocation.section,
          }
        : null,
      weeks: t.weeks.map((w) => ({
        topicId: w.topic_id,
        weekNo: w.week_no,
        name: w.name,
        materialTitle: w.material_title,
        taught: w.taught,
        progressPercent: w.progress_percent,
        topics: w.topics.map((x) => ({ topicId: x.topic_id, name: x.name, taught: x.taught })),
      })),
    };
  },

  async setTaught(allocationId, topicId, taught) {
    ensureApi();
    await ApiService.put(ENDPOINTS.teacher.setTaught(allocationId, topicId), { taught });
  },

  /**
   * @param {{offeredId: string, allocationId?: string, weekNo?: number, title?: string, type: string, files: File[]}} input
   * @param {(fraction: number) => void} [onProgress]
   * @returns {Promise<{id: string}>}
   */
  async upload({ offeredId, allocationId, weekNo, title, type, files }, onProgress) {
    ensureApi();
    const form = new FormData();
    form.append("offered_id", offeredId);
    form.append("allocation_id", allocationId ?? "");
    if (weekNo) form.append("week_no", String(weekNo));
    form.append("title", title ?? "");
    form.append("type", type);
    files.forEach((f) => form.append("file", f));
    const raw = await ApiService.uploadWithProgress(ENDPOINTS.teacher.upload, form, onProgress);
    return { id: raw.id };
  },

  /** The teacher's own uploads, newest first. */
  async listUploads() {
    ensureApi();
    const raw = await ApiService.get(ENDPOINTS.teacher.materials);
    return raw.items.map((m) => ({
      id: m.id,
      title: m.title,
      type: m.type,
      uploadedAt: m.uploaded_at,
      pageCount: m.page_count,
      weekNo: m.week_no,
      course: m.course,
      section: m.section,
      status: m.processing_status, // pending | processing | indexed | failed
      stage: m.processing_stage,
      progressPercent: m.progress_percent,
      error: m.error,
    }));
  },

  /** Delete one of the teacher's own uploads (file, chunks and embeddings). */
  async deleteUpload(materialId) {
    ensureApi();
    await ApiService.delete(ENDPOINTS.teacher.material(materialId));
  },

  /**
   * Topics of the exam weeks with which teachers taught them (common = all teachers).
   * @param {string} [courseId]
   * @param {"mids"|"finals"} [exam]
   */
  async getExamCoverage(courseId, exam) {
    ensureApi();
    const raw = await ApiService.get(ENDPOINTS.teacher.examCoverage(courseId, exam));
    if (!raw.course) return { courses: [], course: null, coverage: null };
    return {
      courses: raw.courses,
      course: raw.course,
      me: raw.me,
      coverage: toCoverage(raw),
    };
  },

  /**
   * Change the weeks an exam covers for the whole course (all sections and teachers).
   * Sending the default weeks (1–8 / 9–last week) removes the change.
   */
  async setExamWeeks({ courseId, exam, fromWeek, toWeek }) {
    ensureApi();
    return ApiService.put(ENDPOINTS.teacher.examWeeks, {
      course_id: Number(courseId),
      exam,
      from_week: fromWeek,
      to_week: toWeek,
    });
  },

  /**
   * Include or exclude topics for one exam of the course (all sections and teachers).
   * A lecture id stands for all its topics; lectures of any week can be added.
   * Returns the updated coverage.
   */
  async setExamTopics({ courseId, exam, topicIds, include }) {
    ensureApi();
    const raw = await ApiService.put(ENDPOINTS.teacher.examTopics, {
      course_id: Number(courseId),
      exam,
      topic_ids: topicIds.map(Number),
      include,
    });
    return toCoverage(raw);
  },

  /** Undo every included / excluded topic of one exam. Returns the updated coverage. */
  async resetExamTopics(courseId, exam) {
    ensureApi();
    return toCoverage(await ApiService.delete(ENDPOINTS.teacher.resetExamTopics(courseId, exam)));
  },

  /** Processing status of any material the teacher can see. */
  async getStatus(materialId) {
    ensureApi();
    const s = await ApiService.get(ENDPOINTS.materials.status(materialId));
    return {
      id: s.id,
      title: s.title,
      subtitle: s.subtitle,
      status: s.status,
      stage: s.stage,
      progressPercent: s.progress_percent,
      sizeBytes: s.size_bytes,
      totalPages: s.total_pages,
      wordCount: s.word_count,
      fileType: s.file_type,
      error: s.error,
      note: s.note,
      // view=1: Word/PowerPoint files open as an in-app preview instead of downloading.
      fileUrl: ApiService.fileUrl(`${ENDPOINTS.materials.file(materialId)}&view=1`),
    };
  },

  async listUploadRequests() {
    ensureApi();
    const raw = await ApiService.get(ENDPOINTS.teacher.uploadRequests);
    return raw.items;
  },

  async getUploadRequest(materialId) {
    ensureApi();
    const r = await ApiService.get(ENDPOINTS.teacher.uploadRequest(materialId));
    return {
      id: r.id,
      student: { id: r.student.id, name: r.student.name, aridNumber: r.student.arid_number },
      reviewer: r.reviewer,
      title: r.title,
      course: r.course,
      file: { name: r.file.name, type: r.file.type, sizeBytes: r.file.size_bytes },
      status: r.status, // pending | approved | declined
      feedback: r.feedback,
      // view=1: Word/PowerPoint files open as an in-app preview instead of downloading.
      fileUrl: ApiService.fileUrl(`${ENDPOINTS.materials.file(materialId)}&view=1`),
    };
  },

  /** @param {{decision: "approve"|"decline", feedback: string, scope: "once"|"always"}} input */
  async reviewUpload(materialId, { decision, feedback, scope }) {
    ensureApi();
    return ApiService.post(ENDPOINTS.teacher.review(materialId), { decision, feedback, scope });
  },
};

export default teacherService;
