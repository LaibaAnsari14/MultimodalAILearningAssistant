/**
 * Dashboard Service — everything the Home screen shows, for the signed-in student.
 *
 * Returns a UI-shaped (camelCase) model. The backend response is converted
 * in `toDashboardModel`, so backend field renames only touch this file.
 */

import { ENDPOINTS, USE_MOCK_API } from "@/config/api";
import { buildMockDashboard } from "@/content/mock/dashboard";
import ApiService from "./apiClient";
import { mockUnreadCount } from "./notificationsService";

const MOCK_DELAY_MS = 500;

/**
 * @typedef {Object} Material
 * @property {string} id
 * @property {string} title
 * @property {"pdf"|"audio"|"image"|"video"|"text"|"slides"} type
 * @property {number|null} pageCount
 * @property {number|null} durationSeconds
 * @property {Date} updatedAt
 *
 * @typedef {Object} Dashboard
 * @property {{id: string, fullName: string, firstName: string, avatarUrl: string|null}} student
 * @property {{current: number, total: number, term: string}|null} academicWeek
 * @property {{materialId: string, title: string, topic: string, progressPercent: number}|null} continueLearning
 * @property {{quizAveragePercent: number|null, studyTimeMinutes: number}} stats
 * @property {Material[]} recentMaterials
 * @property {number} unreadNotifications
 */

export const dashboardService = {
  /** @returns {Promise<Dashboard>} */
  async getDashboard() {
    const raw = USE_MOCK_API
      ? await new Promise((res) =>
          setTimeout(() => res({ ...buildMockDashboard(), unread_notifications: mockUnreadCount() }), MOCK_DELAY_MS)
        )
      : await ApiService.get(ENDPOINTS.dashboard);

    return toDashboardModel(raw);
  },
};

function toDashboardModel(raw) {
  const fullName = raw.student?.full_name?.trim() || "Student";
  const cl = raw.continue_learning;

  return {
    student: {
      id: raw.student?.id ?? "",
      fullName,
      firstName: fullName.split(/\s+/)[0],
      avatarUrl: raw.student?.avatar_url ?? null,
    },
    academicWeek: raw.academic_week
      ? {
          current: raw.academic_week.current,
          total: raw.academic_week.total,
          term: raw.academic_week.term,
        }
      : null,
    continueLearning: cl
      ? {
          materialId: cl.material_id,
          title: [cl.course_title, cl.module_title].filter(Boolean).join(" — "),
          topic: cl.topic ?? "",
          progressPercent: clampPercent(cl.progress_percent),
        }
      : null,
    stats: {
      quizAveragePercent: raw.stats?.quiz_average_percent ?? null,
      studyTimeMinutes: raw.stats?.study_time_minutes ?? 0,
    },
    recentMaterials: (raw.recent_materials ?? []).map((m) => ({
      id: m.id,
      title: m.title,
      type: m.type,
      pageCount: m.page_count ?? null,
      durationSeconds: m.duration_seconds ?? null,
      updatedAt: new Date(m.updated_at),
    })),
    unreadNotifications: raw.unread_notifications ?? 0,
  };
}

function clampPercent(value) {
  return Math.min(100, Math.max(0, Math.round(Number(value) || 0)));
}

export default dashboardService;
