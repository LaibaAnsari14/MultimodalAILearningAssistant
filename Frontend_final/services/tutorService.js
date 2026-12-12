/**
 * Tutor Service — AI tutor conversations per course, always loaded live from the backend.
 *
 * Assistant replies are a list of typed "blocks" (heading, paragraph, formula,
 * figure). The UI renders whichever blocks arrive, so the backend can evolve
 * answer formats without UI changes.
 */

import { ENDPOINTS } from "@/config/api";
import ApiService from "./apiClient";

const toScope = (s) => ({
  lectureId: s?.lecture_id ?? null,
  topicId: s?.topic_id ?? null,
  label: s?.label ?? null,
  materialIds: s?.material_ids ?? [],
});

/**
 * A student upload the student may add to the tutor's search. Student uploads are
 * never searched unless picked; private ones are only offered to their owner.
 * @typedef {{id: string, title: string, type: string, weekNo: number|null, mine: boolean,
 *            visibility: "private"|"public"|"pending_approval", uploader: string}} StudentUpload
 */
const toUpload = (m) => ({
  id: m.id,
  title: m.title,
  type: m.type,
  weekNo: m.week_no ?? null,
  mine: Boolean(m.mine),
  visibility: m.visibility,
  uploader: m.uploader ?? "",
});

/**
 * @typedef {{id: string, kind: "image"|"audio"|"file", url: string, name: string}} Attachment
 * @typedef {{type: "heading"|"paragraph"|"notice", text: string, lang?: string, dir?: "rtl"}
 *         | {type: "formula", expression: string, legend: string}
 *         | {type: "translation", language: string, text: string}   (Urdu / Roman Urdu question, English used for search)
 *         | {type: "definition"|"exam_answer", label: string, text: string}   (English help under an Urdu answer)
 *         | {type: "figure", imageUrl: string, tag: string, caption: string,
 *            source: {label: string, materialId: string, page: number}|null}
 *         | {type: "citation", label: string, materialId: string, page: number|null, endPage: number|null}} Block
 * @typedef {{id: string, role: "user"|"assistant", text: string|null,
 *            attachments: Attachment[], blocks: Block[]}} TutorMessage
 */

function toBlock(b) {
  if (b.type === "figure") {
    return {
      type: "figure",
      imageUrl: b.image_url,
      tag: b.tag ?? "",
      caption: b.caption ?? "",
      source: b.source ? { label: b.source.label, materialId: b.source.material_id, page: b.source.page } : null,
    };
  }
  if (b.type === "citation") {
    return { type: "citation", label: b.label ?? "", materialId: b.material_id ?? null, page: b.page ?? null, endPage: b.end_page ?? b.page ?? null };
  }
  return { ...b };
}

function toMessage(m) {
  return {
    id: m.id,
    role: m.role,
    text: m.text ?? null,
    // Server attachment URLs are relative and protected: add base URL + session token.
    attachments: (m.attachments ?? []).map((a) => ({ id: a.id, kind: a.kind, url: ApiService.fileUrl(a.url), name: a.name ?? "" })),
    blocks: (m.blocks ?? []).map(toBlock),
  };
}

export const tutorService = {
  /**
   * Courses with their lectures (week modules), topics and selectable student uploads, for the scope picker.
   * @returns {Promise<{id: string, title: string, abbreviation: string,
   *   lectures: {id: string, weekNo: number, title: string, topics: {id: string, title: string}[]}[],
   *   studentMaterials: StudentUpload[]}[]>}
   */
  async getCourses() {
    const raw = await ApiService.get(ENDPOINTS.tutor.courses);
    return raw.courses.map((c) => ({
      id: c.id,
      title: c.title,
      abbreviation: c.abbreviation ?? "",
      lectures: (c.lectures ?? []).map((l) => ({ id: l.id, weekNo: l.week_no, title: l.title, topics: l.topics ?? [] })),
      studentMaterials: (c.student_materials ?? []).map(toUpload),
    }));
  },

  /**
   * One stored conversation, or an empty new chat for the course when threadId is empty.
   * @returns {Promise<{course: {id: string, title: string}, threadId: string|null,
   *   scope: {lectureId: string|null, topicId: string|null, label: string|null, materialIds: string[]}, messages: TutorMessage[]}>}
   */
  async getConversation(courseId, threadId = null) {
    const raw = await ApiService.get(ENDPOINTS.tutor.conversation(courseId, threadId));
    return { course: raw.course, threadId: raw.thread_id ?? null, scope: toScope(raw.scope), messages: raw.messages.map(toMessage) };
  },

  /**
   * Past conversations, newest first (all courses unless courseId is given).
   * @returns {Promise<{id: string, title: string, course: {id: string, title: string},
   *   scope: {lectureId: string|null, topicId: string|null, label: string|null}, messageCount: number, updatedAt: string}[]>}
   */
  async listThreads(courseId = null) {
    const raw = await ApiService.get(ENDPOINTS.tutor.threads(courseId));
    return raw.threads.map((t) => ({
      id: t.id,
      title: t.title,
      course: t.course,
      scope: toScope(t.scope),
      messageCount: t.message_count,
      updatedAt: t.updated_at,
    }));
  },

  async deleteThread(threadId) {
    await ApiService.delete(ENDPOINTS.tutor.thread(threadId));
  },

  /**
   * Send a question with optional files (image / audio / document).
   * Without a threadId the server starts a new conversation.
   * @param {{courseId: string, threadId?: string|null, lectureId?: string|null, topicId?: string|null,
   *          materialIds?: string[], text: string, files: File[]}} input - materialIds: student uploads to include
   * @returns {Promise<{threadId: string, messages: TutorMessage[]}>} the stored user message + assistant reply
   */
  async send({ courseId, threadId = null, lectureId = null, topicId = null, materialIds = [], text, files = [] }) {

    const form = new FormData();
    form.append("course_id", courseId);
    form.append("thread_id", threadId ?? "");
    form.append("lecture_id", lectureId ?? "");
    form.append("topic_id", topicId ?? "");
    form.append("material_ids", materialIds.join(","));
    form.append("text", text);
    files.forEach((f) => form.append("files", f));
    const raw = await ApiService.uploadFile(ENDPOINTS.tutor.send, form);
    return { threadId: raw.thread_id, messages: raw.messages.map(toMessage) };
  },
};

export default tutorService;
