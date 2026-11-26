/**
 * Notifications Service — list, mark read, mark all read.
 *
 * Backend "action" objects ({ type, target_id }) are turned into app routes
 * here, so the backend never needs to know frontend URLs.
 * Mock mode keeps read-state in localStorage so it survives reloads.
 */

import { ENDPOINTS, USE_MOCK_API } from "@/config/api";
import ROUTES from "@/config/routes";
import { buildMockNotifications } from "@/content/mock/notifications";
import ApiService from "./apiClient";

/**
 * @typedef {Object} AppNotification
 * @property {string} id
 * @property {"teacher"|"suggestion"} audience
 * @property {string} kind
 * @property {string} title
 * @property {Date} createdAt
 * @property {boolean} read
 * @property {{name: string, isAllocated: boolean}|null} teacher
 * @property {{code: string, name: string, semester: number, section: string}|null} course
 * @property {string} message
 * @property {{label: string, href: string}|null} action
 */

// ---------- mock persistence ----------
const MOCK_READ_KEY = "mock_read_notifications";

function mockReadIds() {
  if (typeof window === "undefined") return new Set();
  try {
    return new Set(JSON.parse(localStorage.getItem(MOCK_READ_KEY)) ?? []);
  } catch {
    return new Set();
  }
}

function saveMockReadIds(ids) {
  if (typeof window !== "undefined") localStorage.setItem(MOCK_READ_KEY, JSON.stringify([...ids]));
}

function mockList() {
  const readIds = mockReadIds();
  return buildMockNotifications().map((n) => ({ ...n, read: n.read || readIds.has(n.id) }));
}

/** Mock-mode unread count (used by the dashboard bell). */
export function mockUnreadCount() {
  return mockList().filter((n) => !n.read).length;
}

// ---------- mapping ----------
/** Backend action -> app route. Teachers and students land on their own screens. */
function actionHref(action, role) {
  const target = action?.target_id;
  switch (action?.type) {
    case "open_material":
      return role === "teacher" ? ROUTES.teacher.processing(target) : ROUTES.material(target);
    case "material_status":
      return ROUTES.teacher.processing(target);
    case "review_upload":
      return ROUTES.teacher.review(target);
    case "revise_topic":
      return ROUTES.revise(target);
    case "flashcards":
      return ROUTES.flashcards(target ?? undefined);
    default:
      return role === "teacher" ? ROUTES.teacher.home : ROUTES.home;
  }
}

function toModel(raw, role) {
  return {
    id: raw.id,
    audience: raw.audience,
    kind: raw.kind,
    title: raw.title,
    message: raw.message ?? "",
    createdAt: new Date(raw.created_at),
    read: Boolean(raw.read),
    teacher: raw.teacher ? { name: raw.teacher.name, isAllocated: Boolean(raw.teacher.is_allocated) } : null,
    course: raw.course
      ? { code: raw.course.code, name: raw.course.name, semester: raw.course.semester, section: raw.course.section }
      : null,
    action: raw.action ? { label: raw.action.label ?? "Open", href: actionHref(raw.action, role) } : null,
  };
}

// ---------- public API ----------
/**
 * @param {"student"|"teacher"} role - picks the endpoint set and how actions route
 */
export function createNotificationsService(role = "student") {
  const endpoints = role === "teacher" ? ENDPOINTS.teacher.notifications : ENDPOINTS.notifications;

  return {
    /** @returns {Promise<AppNotification[]>} newest first */
    async list() {
      const raw = USE_MOCK_API ? mockList() : await ApiService.get(endpoints.list);
      return raw.map((n) => toModel(n, role)).sort((a, b) => b.createdAt - a.createdAt);
    },

    async markRead(id) {
      if (USE_MOCK_API) {
        const ids = mockReadIds();
        ids.add(id);
        saveMockReadIds(ids);
        return;
      }
      await ApiService.post(endpoints.markRead(id), {});
    },

    async markAllRead() {
      if (USE_MOCK_API) {
        saveMockReadIds(new Set(buildMockNotifications().map((n) => n.id)));
        return;
      }
      await ApiService.post(endpoints.markAllRead, {});
    },
  };
}

export const notificationsService = createNotificationsService("student");
export const teacherNotificationsService = createNotificationsService("teacher");

export default notificationsService;