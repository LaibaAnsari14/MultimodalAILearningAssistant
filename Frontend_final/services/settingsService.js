/**
 * Settings Service — account + app preferences.
 * Mock mode persists preferences in localStorage.
 */

import { ENDPOINTS, USE_MOCK_API } from "@/config/api";
import ApiService from "./apiClient";
import sessionStore from "./sessionStore";

const MOCK_KEY = "mock_settings";
const MOCK_DEFAULTS = { theme: "system", study_notifications: true, weekly_goal_hours: 5 };

/**
 * @typedef {Object} Settings
 * @property {string} email
 * @property {"system"|"light"|"dark"} theme
 * @property {boolean} studyNotifications
 * @property {number} weeklyGoalHours
 */

export const THEME_OPTIONS = [
  { value: "system", label: "System" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

export const WEEKLY_GOAL_OPTIONS = [2, 3, 5, 7, 10, 15].map((h) => ({ value: h, label: `${h} hours` }));

function readMock() {
  try {
    return { ...MOCK_DEFAULTS, ...JSON.parse(localStorage.getItem(MOCK_KEY) || "{}") };
  } catch {
    return { ...MOCK_DEFAULTS };
  }
}

function toModel(raw) {
  return {
    email: raw.email ?? "",
    theme: raw.theme ?? "system",
    studyNotifications: Boolean(raw.study_notifications),
    weeklyGoalHours: raw.weekly_goal_hours ?? 5,
  };
}

function toPayload(patch) {
  const body = {};
  if ("theme" in patch) body.theme = patch.theme;
  if ("studyNotifications" in patch) body.study_notifications = patch.studyNotifications;
  if ("weeklyGoalHours" in patch) body.weekly_goal_hours = patch.weeklyGoalHours;
  return body;
}

export const settingsService = {
  /** @returns {Promise<Settings>} */
  async getSettings() {
    if (USE_MOCK_API) {
      return toModel({ ...readMock(), email: sessionStore.getUser()?.email ?? "2023-arid-1259@biit.edu.pk" });
    }
    return toModel(await ApiService.get(ENDPOINTS.settings));
  },

  /**
   * @param {Partial<Omit<Settings, "email">>} patch
   * @returns {Promise<Settings>}
   */
  async updateSettings(patch) {
    const body = toPayload(patch);
    if (USE_MOCK_API) {
      const next = { ...readMock(), ...body };
      localStorage.setItem(MOCK_KEY, JSON.stringify(next));
      return this.getSettings();
    }
    return toModel(await ApiService.request(ENDPOINTS.settings, { method: "PATCH", body: JSON.stringify(body) }));
  },
};

export default settingsService;
