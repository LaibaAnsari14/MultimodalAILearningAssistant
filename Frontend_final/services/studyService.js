/**
 * Study Service — records time spent studying (feeds Progress: study time,
 * streak, "continue learning"). Quiz and tutor time is recorded server-side.
 */

import { ENDPOINTS, USE_MOCK_API } from "@/config/api";
import ApiService from "./apiClient";

const MIN_SECONDS = 10; // ignore accidental quick visits

export const studyService = {
  /**
   * @param {{seconds: number, activity: string, materialId?: string, courseId?: string}} entry
   */
  async record({ seconds, activity, materialId, courseId }) {
    if (USE_MOCK_API || seconds < MIN_SECONDS) return;
    await ApiService.post(ENDPOINTS.studyTime, {
      seconds: Math.min(Math.round(seconds), 4 * 3600),
      activity,
      material_id: materialId ?? null,
      course_id: courseId ?? null,
    }).catch(() => {}); // best effort — never interrupt studying
  },
};

export default studyService;
