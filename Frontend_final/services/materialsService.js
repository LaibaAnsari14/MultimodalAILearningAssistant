/**
 * Materials Service — enrolled courses with material counts, per-course
 * material lists (teacher / student / mine / bookmarks), bookmarks, uploads.
 *
 * Returns camelCase UI models. Mock mode keeps bookmarks and your uploads in
 * localStorage so the screens behave realistically before the backend exists.
 */

import { ENDPOINTS, USE_MOCK_API } from "@/config/api";
import { MOCK_MATERIAL_COURSES, MOCK_TERM, buildMockMaterialItems } from "@/content/mock/materials";
import ApiService from "./apiClient";

/**
 * @typedef {Object} MaterialCourse
 * @property {string} id
 * @property {string} abbreviation
 * @property {string} title
 * @property {string} teacherName
 * @property {number} materialCount
 * @property {string} icon
 * @property {boolean} lastOpened
 *
 * @typedef {Object} MaterialItem
 * @property {string} id
 * @property {string} title
 * @property {"pdf"|"images"|"handwritten"|"audio"|"text"} type
 * @property {{name: string, role: "teacher"|"student"|"me"}} uploader
 * @property {number|null} pageCount
 * @property {number|null} fileCount
 * @property {number|null} durationSeconds
 * @property {Date} uploadedAt
 * @property {boolean} bookmarked
 * @property {"private"|"public"|"pending_approval"|null} visibility
 * @property {"pending"|"processing"|"indexed"|"failed"|null} processingStatus
 *
 * @typedef {"teacher"|"student"|"mine"|"bookmarks"} MaterialScope
 */

const MOCK_DELAY_MS = 300;
const MOCK_BOOKMARKS_KEY = "mock_bookmarks";
const MOCK_UPLOADS_KEY = "mock_my_uploads";
const wait = (ms = MOCK_DELAY_MS) => new Promise((res) => setTimeout(res, ms));

// ---------- mappers ----------
function toCourse(c) {
  return {
    id: c.id,
    abbreviation: c.abbreviation,
    title: c.title,
    teacherName: c.teacher_name ?? "",
    materialCount: c.material_count ?? 0,
    icon: c.icon ?? "book",
    lastOpened: Boolean(c.last_opened),
  };
}

function toItem(m) {
  return {
    id: m.id,
    title: m.title,
    type: m.type,
    uploader: { name: m.uploader?.name ?? "", role: m.uploader?.role ?? "student" },
    pageCount: m.page_count ?? null,
    fileCount: m.file_count ?? null,
    durationSeconds: m.duration_seconds ?? null,
    uploadedAt: new Date(m.uploaded_at),
    bookmarked: Boolean(m.bookmarked),
    visibility: m.visibility ?? null,
    processingStatus: m.processing_status ?? null,
  };
}

// ---------- mock storage ----------
function readJSON(key, fallback) {
  if (typeof window === "undefined") return fallback;
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}
const writeJSON = (key, value) => localStorage.setItem(key, JSON.stringify(value));

function mockScopeItems(courseId, scope) {
  const seed = buildMockMaterialItems(courseId);
  const myUploads = readJSON(MOCK_UPLOADS_KEY, []).filter((u) => u.course_id === courseId);
  const all = [...seed.teacher.items, ...seed.student.items, ...myUploads, ...seed.mine.items];
  const bookmarks = new Set(readJSON(MOCK_BOOKMARKS_KEY, []));
  const withBookmark = (items) => items.map((i) => ({ ...i, bookmarked: bookmarks.has(i.id) }));

  switch (scope) {
    case "teacher":
      return withBookmark(seed.teacher.items);
    case "student":
      return withBookmark(seed.student.items);
    case "mine":
      return withBookmark([...myUploads, ...seed.mine.items]);
    case "bookmarks":
      return withBookmark(all.filter((i) => bookmarks.has(i.id)));
    default:
      return [];
  }
}

// ---------- public API ----------
export const materialsService = {
  /** @returns {Promise<{term: string, totalMaterials: number, courses: MaterialCourse[]}>} */
  async getCourses() {
    let raw;
    if (USE_MOCK_API) {
      await wait();
      raw = {
        term: MOCK_TERM,
        total_materials: MOCK_MATERIAL_COURSES.reduce((sum, c) => sum + c.material_count, 0),
        courses: MOCK_MATERIAL_COURSES,
      };
    } else {
      raw = await ApiService.get(ENDPOINTS.materials.courses);
    }
    return {
      term: raw.term ?? "",
      totalMaterials: raw.total_materials ?? 0,
      courses: (raw.courses ?? []).map(toCourse),
    };
  },

  /** @returns {Promise<{id: string, abbreviation: string, title: string, term: string}>} */
  async getCourse(courseId) {
    if (USE_MOCK_API) {
      await wait(150);
      const c = MOCK_MATERIAL_COURSES.find((x) => x.id === courseId);
      if (!c) throw new Error("This course could not be found.");
      return { id: c.id, abbreviation: c.abbreviation, title: c.title, term: MOCK_TERM };
    }
    const raw = await ApiService.get(ENDPOINTS.materials.course(courseId));
    return { id: raw.id, abbreviation: raw.abbreviation, title: raw.title, term: raw.term ?? "" };
  },

  /**
   * One page of materials, newest first.
   * @param {string} courseId
   * @param {{scope: MaterialScope, q?: string, offset?: number, limit?: number}} params
   * @returns {Promise<{items: MaterialItem[], total: number}>}
   */
  async list(courseId, { scope, q = "", offset = 0, limit = 3 }) {
    if (USE_MOCK_API) {
      await wait();
      const term = q.trim().toLowerCase();
      const items = mockScopeItems(courseId, scope)
        .filter((i) => !term || i.title.toLowerCase().includes(term))
        .sort((a, b) => new Date(b.uploaded_at) - new Date(a.uploaded_at));
      return { total: items.length, items: items.slice(offset, offset + limit).map(toItem) };
    }
    const raw = await ApiService.get(ENDPOINTS.materials.list(courseId, { scope, q, offset, limit }));
    return { total: raw.total ?? 0, items: (raw.items ?? []).map(toItem) };
  },

  /** Every bookmarked material across courses. @returns {Promise<{items: MaterialItem[], total: number}>} */
  async listBookmarks() {
    if (USE_MOCK_API) {
      await wait();
      const ids = new Set(readJSON(MOCK_BOOKMARKS_KEY, []));
      const all = MOCK_MATERIAL_COURSES.flatMap((c) => mockScopeItems(c.id, "bookmarks"));
      const items = all.filter((i) => ids.has(i.id)).map(toItem);
      return { items, total: items.length };
    }
    const raw = await ApiService.get(ENDPOINTS.materials.bookmarks);
    return { total: raw.total ?? 0, items: (raw.items ?? []).map(toItem) };
  },

  /**
   * One material with its course and files (material viewer).
   * Opening it also records "continue learning" on the server.
   */
  async getMaterial(materialId) {
    if (USE_MOCK_API) {
      await wait();
      throw new Error("Material previews need the backend (set NEXT_PUBLIC_USE_MOCK_API=false).");
    }
    const raw = await ApiService.get(ENDPOINTS.materials.meta(materialId));
    return {
      ...toItem(raw),
      course: raw.course ?? null,
      originalFilename: raw.original_filename ?? "",
      sizeBytes: raw.size_bytes ?? null,
      status: raw.status,
      error: raw.error ?? null,
      files: (raw.files ?? []).map((f) => ({
        index: f.index,
        name: f.name,
        mime: f.mime,
        url: ApiService.fileUrl(ENDPOINTS.materials.file(materialId, f.index)),
        // Office files (.docx/.pptx) are converted to PDF on the server for in-app viewing.
        previewUrl: f.previewable ? ApiService.fileUrl(ENDPOINTS.materials.preview(materialId, f.index)) : null,
      })),
    };
  },

  async setBookmark(materialId, bookmarked) {
    if (USE_MOCK_API) {
      const set = new Set(readJSON(MOCK_BOOKMARKS_KEY, []));
      if (bookmarked) set.add(materialId);
      else set.delete(materialId);
      writeJSON(MOCK_BOOKMARKS_KEY, [...set]);
      return;
    }
    if (bookmarked) await ApiService.put(ENDPOINTS.materials.bookmark(materialId));
    else await ApiService.delete(ENDPOINTS.materials.bookmark(materialId));
  },

  /**
   * Upload a new material.
   * @param {{apiType: string, files: File[], text?: string, courseId: string, title: string,
   *          visibility: "private"|"public", weekNo: number}} input
   * @param {(fraction: number) => void} [onProgress]
   * @returns {Promise<{id: string}>}
   */
  async upload({ apiType, files = [], text = "", courseId, title, visibility, weekNo }, onProgress) {
    if (USE_MOCK_API) {
      for (let p = 0.08; p < 1; p += 0.08) {
        onProgress?.(Math.min(p, 0.98));
        await wait(140);
      }
      onProgress?.(1);
      const id = `upload-${Date.now()}`;
      const record = {
        id,
        course_id: courseId,
        title,
        type: apiType,
        uploader: { name: "Me", role: "me" },
        page_count: null,
        file_count: files.length > 1 ? files.length : null,
        duration_seconds: null,
        uploaded_at: new Date().toISOString(),
        visibility,
        week_no: weekNo ?? null,
      };
      writeJSON(MOCK_UPLOADS_KEY, [record, ...readJSON(MOCK_UPLOADS_KEY, [])]);
      return { id };
    }

    const form = new FormData();
    files.forEach((f) => form.append("file", f));
    form.append("type", apiType);
    form.append("course_id", courseId);
    form.append("title", title);
    form.append("visibility", visibility);
    if (weekNo) form.append("week_no", String(weekNo));
    if (text) form.append("text", text);
    const raw = await ApiService.uploadWithProgress(ENDPOINTS.materials.upload, form, onProgress);
    return { id: raw.id ?? raw.document_id ?? "" };
  },
};

export default materialsService;
