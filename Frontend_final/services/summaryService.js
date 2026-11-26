/**
 * Summary Service — generate an AI summary of a material and fetch it.
 */

import { ENDPOINTS, USE_MOCK_API } from "@/config/api";
import { MOCK_CATALOG, MOCK_SUMMARY_CONTENT } from "@/content/mock/practice";
import { newId, readJSON, wait, writeJSON } from "@/lib/mockStore";
import ApiService from "./apiClient";
import { recordMockHistory } from "./practiceService";

const mockKey = (id) => `mock_summary_${id}`;

/**
 * @typedef {Object} Summary
 * @property {string} id
 * @property {"short"|"detailed"} style
 * @property {{id: string, title: string, courseTitle: string}} material
 * @property {string} overview
 * @property {string[]} keyConcepts
 * @property {{expression: string, note: string}|null} formula
 * @property {string|null} examTip
 * @property {string[]} importantPoints
 * @property {{title: string, lines: string[]}[]} examples
 */

function toModel(raw) {
  return {
    id: raw.id,
    style: raw.style,
    material: { id: raw.material.id, title: raw.material.title, courseTitle: raw.material.course_title ?? "" },
    overview: raw.overview ?? "",
    keyConcepts: raw.key_concepts ?? [],
    formula: raw.formula ? { expression: raw.formula.expression, note: raw.formula.note ?? "" } : null,
    examTip: raw.exam_tip ?? null,
    importantPoints: raw.important_points ?? [],
    examples: (raw.examples ?? []).map((e) => ({ title: e.title, lines: e.lines ?? [] })),
  };
}

function buildMockSummary(id, materialId, style) {
  const material = MOCK_CATALOG.materials.find((m) => m.id === materialId) ?? MOCK_CATALOG.materials[0];
  const course = MOCK_CATALOG.courses.find((c) => c.id === material.course_id);
  const full = MOCK_SUMMARY_CONTENT;
  const short = style === "short";
  return {
    id,
    style,
    material: { id: material.id, title: material.title, course_title: course?.title ?? "" },
    overview: full.overview,
    key_concepts: short ? full.key_concepts.slice(0, 3) : full.key_concepts,
    formula: full.formula,
    exam_tip: short ? null : full.exam_tip,
    important_points: full.important_points,
    examples: short ? [] : full.examples,
  };
}

export const summaryService = {
  /** @returns {Promise<{id: string}>} */
  async generate({ materialId, style }) {
    if (USE_MOCK_API) {
      await wait(1200); // simulate generation time
      const id = newId("sum");
      const summary = buildMockSummary(id, materialId, style);
      writeJSON(mockKey(id), summary);
      recordMockHistory({ id, kind: "summary", title: summary.material.title, score: null, total: null });
      return { id };
    }
    return ApiService.post(ENDPOINTS.summaries.create, { material_id: materialId, style });
  },

  /** @returns {Promise<Summary>} */
  async get(id) {
    if (USE_MOCK_API) {
      await wait();
      const stored = readJSON(mockKey(id), null) ?? buildMockSummary(id, "anndl-wk6-nn", "detailed");
      return toModel(stored);
    }
    return toModel(await ApiService.get(ENDPOINTS.summaries.get(id)));
  },
};

export default summaryService;
