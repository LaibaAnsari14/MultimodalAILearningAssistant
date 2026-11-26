/**
 * Tutor Service — AI tutor conversation per course.
 *
 * Assistant replies are a list of typed "blocks" (heading, paragraph, formula,
 * figure). The UI renders whichever blocks arrive, so the backend can evolve
 * answer formats without UI changes.
 */

import { ENDPOINTS, USE_MOCK_API } from "@/config/api";
import { MOCK_TUTOR_COURSE, buildMockConversation, buildMockReply } from "@/content/mock/tutor";
import { readJSON, wait, writeJSON } from "@/lib/mockStore";
import ApiService from "./apiClient";

const mockKey = (courseId) => `mock_tutor_${courseId}`;

/**
 * @typedef {{id: string, kind: "image"|"audio"|"file", url: string, name: string}} Attachment
 * @typedef {{type: "heading"|"paragraph", text: string}
 *         | {type: "formula", expression: string, legend: string}
 *         | {type: "figure", imageUrl: string, tag: string, caption: string,
 *            source: {label: string, materialId: string, page: number}|null}
 *         | {type: "citation", label: string, materialId: string, page: number|null}} Block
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
    return { type: "citation", label: b.label ?? "", materialId: b.material_id ?? null, page: b.page ?? null };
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
  /** @returns {Promise<{course: {id: string, title: string}, messages: TutorMessage[]}>} */
  async getConversation(courseId) {
    if (USE_MOCK_API) {
      await wait();
      const messages = readJSON(mockKey(courseId), null) ?? buildMockConversation();
      return { course: { ...MOCK_TUTOR_COURSE, id: courseId || MOCK_TUTOR_COURSE.id }, messages: messages.map(toMessage) };
    }
    const raw = await ApiService.get(ENDPOINTS.tutor.conversation(courseId));
    return { course: raw.course, messages: raw.messages.map(toMessage) };
  },

  /**
   * Send a question with optional files (image / audio / document).
   * @param {{courseId: string, text: string, files: File[]}} input
   * @returns {Promise<TutorMessage[]>} the stored user message + assistant reply
   */
  async send({ courseId, text, files = [] }) {
    if (USE_MOCK_API) {
      await wait(1100);
      const user = {
        id: `u-${Date.now()}`,
        role: "user",
        text: text || null,
        // Object URLs only live for this page session — fine for a mock.
        attachments: files.map((f, i) => ({
          id: `att-${Date.now()}-${i}`,
          kind: f.type.startsWith("image/") ? "image" : f.type.startsWith("audio/") ? "audio" : "file",
          url: URL.createObjectURL(f),
          name: f.name,
        })),
        blocks: [],
      };
      const reply = buildMockReply(text || files.map((f) => f.name).join(", "));
      const history = readJSON(mockKey(courseId), null) ?? buildMockConversation();
      // Persist text-only copies (blob URLs don't survive reloads).
      writeJSON(mockKey(courseId), [...history, { ...user, attachments: [] }, reply]);
      return [toMessage(user), toMessage(reply)];
    }

    const form = new FormData();
    form.append("course_id", courseId);
    form.append("text", text);
    files.forEach((f) => form.append("files", f));
    const raw = await ApiService.uploadFile(ENDPOINTS.tutor.send, form);
    return raw.messages.map(toMessage);
  },
};

export default tutorService;
