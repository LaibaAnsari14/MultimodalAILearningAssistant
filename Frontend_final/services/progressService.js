/**
 * Progress Service — weekly learning analytics for the Progress screen.
 */

import { ENDPOINTS, USE_MOCK_API } from "@/config/api";
import { buildMockProgress } from "@/content/mock/progress";
import { wait } from "@/lib/mockStore";
import ApiService from "./apiClient";

/**
 * @typedef {Object} Progress
 * @property {{start: Date, end: Date}} week
 * @property {number|null} semester
 * @property {number} overallPercent
 * @property {number} quizAveragePercent
 * @property {number} studyMinutes
 * @property {number} streakDays
 * @property {{day: string, minutes: number}[]} studyByDay
 * @property {number} studyChangePercent
 * @property {{day: string, percent: number}[]} quizByDay
 * @property {{id: string, name: string, percent: number}[]} subjects
 * @property {number} sessionsCount
 * @property {{id: string, name: string, status: "needs_revision"|"mastered"|"in_progress",
 *             quizPercent: number, lastReviewedAt: Date|null, revisions: number}[]} topics
 */

export const progressService = {
  /**
   * @param {string} [weekStart] - "YYYY-MM-DD" (Monday); omit for the current week
   * @returns {Promise<Progress>}
   */
  async getProgress(weekStart) {
    const raw = USE_MOCK_API ? (await wait(), buildMockProgress(weekStart)) : await ApiService.get(ENDPOINTS.progress(weekStart));

    return {
      week: { start: new Date(`${raw.week.start}T00:00:00`), end: new Date(`${raw.week.end}T00:00:00`) },
      semester: raw.semester ?? null,
      overallPercent: raw.overall_percent,
      quizAveragePercent: raw.quiz_average_percent,
      studyMinutes: raw.study_minutes,
      streakDays: raw.streak_days,
      studyByDay: raw.study_by_day,
      studyChangePercent: raw.study_change_percent ?? 0,
      quizByDay: raw.quiz_by_day,
      subjects: raw.subjects,
      sessionsCount: raw.sessions_count ?? 0,
      sessionsBreakdown: raw.sessions_breakdown ?? { quiz: 0, summary: 0, flashcards: 0 },
      topics: raw.topics.map((t) => ({
        id: t.id,
        name: t.name,
        status: t.status,
        quizPercent: t.quiz_percent,
        lastReviewedAt: t.last_reviewed_at ? new Date(t.last_reviewed_at) : null,
        revisions: t.revisions ?? 0,
      })),
    };
  },
};

export default progressService;
