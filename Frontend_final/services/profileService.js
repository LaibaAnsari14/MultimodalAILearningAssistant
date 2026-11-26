/**
 * Profile Service — the signed-in student's identity, programme, stats and
 * enrolled courses (side menu + Profile screen). Returns a camelCase UI model.
 */

import { ENDPOINTS, USE_MOCK_API } from "@/config/api";
import { buildMockProfile } from "@/content/mock/profile";
import ApiService from "./apiClient";

/**
 * @typedef {Object} CourseSummary
 * @property {string} id
 * @property {string} code         - e.g. "CAI-361"
 * @property {string} title        - full title
 * @property {string} shortTitle   - compact title (falls back to title)
 * @property {string} abbreviation - e.g. "ANN&DL"
 *
 * @typedef {Object} Profile
 * @property {string} id
 * @property {string} fullName
 * @property {string} aridNumber
 * @property {string|null} avatarUrl
 * @property {string} program
 * @property {number|null} semester
 * @property {{coursesCount: number, studyTimeMinutes: number, streakDays: number}} stats
 * @property {CourseSummary[]} courses
 */

export function toCourseSummary(c) {
  return {
    id: c.id,
    code: c.code ?? "",
    title: c.title,
    shortTitle: c.short_title || c.title,
    abbreviation: c.abbreviation ?? "",
  };
}

export const profileService = {
  /** @returns {Promise<Profile>} */
  async getProfile() {
    const raw = USE_MOCK_API ? buildMockProfile() : await ApiService.get(ENDPOINTS.profile);
    const courses = (raw.courses ?? []).map(toCourseSummary);

    return {
      id: raw.id,
      fullName: raw.full_name?.trim() || "Student",
      aridNumber: raw.arid_number ?? "",
      avatarUrl: raw.avatar_url ?? null,
      program: raw.program ?? "",
      semester: raw.semester ?? null,
      stats: {
        coursesCount: raw.stats?.courses_count ?? courses.length,
        studyTimeMinutes: raw.stats?.study_time_minutes ?? 0,
        streakDays: raw.stats?.streak_days ?? 0,
      },
      courses,
    };
  },
};

export default profileService;
