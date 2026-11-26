/**
 * Course Service — a single enrolled course with its current module and
 * module list (Course detail screen). Returns a camelCase UI model.
 */

import { ENDPOINTS, USE_MOCK_API } from "@/config/api";
import { buildMockCourse } from "@/content/mock/course";
import ApiService from "./apiClient";

const MOCK_DELAY_MS = 350;

/**
 * @typedef {Object} CourseModule
 * @property {string} id
 * @property {string} code
 * @property {"covered"|"current"|"locked"} status
 * @property {number} lessonCount
 * @property {Date|null} startsAt
 *
 * @typedef {Object} CourseDetail
 * @property {string} id
 * @property {string} code
 * @property {string} title
 * @property {string} abbreviation
 * @property {string} teacherName
 * @property {{id: string, code: string, title: string, progressPercent: number,
 *             nextLesson: {id: string, title: string}|null}|null} currentModule
 * @property {CourseModule[]} modules
 */

export class CourseNotFoundError extends Error {}

export const courseService = {
  /** @returns {Promise<CourseDetail>} */
  async getCourse(id) {
    let raw;
    if (USE_MOCK_API) {
      await new Promise((res) => setTimeout(res, MOCK_DELAY_MS));
      raw = buildMockCourse(id);
      if (!raw) throw new CourseNotFoundError("This course could not be found.");
    } else {
      raw = await ApiService.get(ENDPOINTS.course(id));
    }

    const cm = raw.current_module;
    return {
      id: raw.id,
      code: raw.code ?? "",
      title: raw.title,
      abbreviation: raw.abbreviation ?? "",
      teacherName: raw.teacher?.name ?? "",
      currentModule: cm
        ? {
            id: cm.id,
            code: cm.code,
            title: cm.title,
            progressPercent: Math.min(100, Math.max(0, Math.round(cm.progress_percent ?? 0))),
            nextLesson: cm.next_lesson
              ? { id: cm.next_lesson.id, title: cm.next_lesson.title, materialId: cm.next_lesson.material_id ?? null }
              : null,
          }
        : null,
      modules: (raw.modules ?? []).map((m) => ({
        id: m.id,
        code: m.code,
        status: m.status,
        lessonCount: m.lesson_count ?? 0,
        startsAt: m.starts_at ? new Date(m.starts_at) : null,
        materialId: m.material_id ?? null,
      })),
    };
  },
};

export default courseService;
