/**
 * Practice Service — saved practice history + the study catalogue
 * (courses and materials offered in the generator pickers).
 */

import { ENDPOINTS, USE_MOCK_API } from "@/config/api";
import { MOCK_CATALOG, buildMockPracticeHistory } from "@/content/mock/practice";
import { readJSON, wait, writeJSON } from "@/lib/mockStore";
import ApiService from "./apiClient";

const MOCK_HISTORY_KEY = "mock_practice_history";

/**
 * @typedef {Object} PracticeHistoryItem
 * @property {string} id
 * @property {"summary"|"quiz"|"flashcards"} kind
 * @property {string} title
 * @property {number|null} score
 * @property {number|null} total
 * @property {Date} createdAt
 *
 * @typedef {Object} StudyCatalog
 * @property {{id: string, title: string}[]} courses
 * @property {{id: string, title: string, courseId: string}[]} materials
 */

/** Mock only: services call this when something is generated/completed. */
export function recordMockHistory(entry) {
  const list = readJSON(MOCK_HISTORY_KEY, []).filter((h) => h.id !== entry.id);
  writeJSON(MOCK_HISTORY_KEY, [{ ...entry, created_at: new Date().toISOString() }, ...list].slice(0, 30));
}

export const practiceService = {
  /** @returns {Promise<PracticeHistoryItem[]>} newest first */
  async getHistory() {
    let raw;
    if (USE_MOCK_API) {
      await wait();
      raw = [...readJSON(MOCK_HISTORY_KEY, []), ...buildMockPracticeHistory()];
    } else {
      raw = await ApiService.get(ENDPOINTS.practice.history);
    }
    return raw
      .map((h) => ({
        id: h.id,
        kind: h.kind,
        title: h.title,
        score: h.score ?? null,
        total: h.total ?? null,
        createdAt: new Date(h.created_at),
      }))
      .sort((a, b) => b.createdAt - a.createdAt);
  },

  /** @returns {Promise<StudyCatalog>} */
  async getCatalog() {
    const raw = USE_MOCK_API ? (await wait(150), MOCK_CATALOG) : await ApiService.get(ENDPOINTS.practice.catalog);
    return {
      courses: raw.courses.map((c) => ({ id: c.id, title: c.title })),
      materials: raw.materials.map((m) => ({ id: m.id, title: m.title, courseId: m.course_id })),
    };
  },
};

export default practiceService;
