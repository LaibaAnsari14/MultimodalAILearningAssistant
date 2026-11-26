/**
 * Auth Service — sign in / sign out / current user.
 *
 * Screens call only these methods. While USE_MOCK_API is true (no backend auth
 * yet) sign-in is simulated locally; set NEXT_PUBLIC_USE_MOCK_API=false to hit
 * the real endpoint defined in config/api.js — no UI changes needed.
 */

import { ENDPOINTS, USE_MOCK_API } from "@/config/api";
import ApiService from "./apiClient";
import sessionStore from "./sessionStore";

const MOCK_DELAY_MS = 700;

async function mockLogin({ email }) {
  await new Promise((res) => setTimeout(res, MOCK_DELAY_MS));
  return {
    access_token: `mock-token-${Date.now()}`,
    user: { id: "mock-user", email, name: email.split("@")[0], role: "student" },
  };
}

export const authService = {
  /**
   * @param {{email: string, password: string}} credentials
   * @param {{email: string, password: string}} credentials - email, ARID number or employee id
   * @returns {Promise<{id: string, email: string, name: string, role: "student"|"teacher"|"admin"}>} signed-in user
   * @throws {Error} with a user-facing message on failure
   */
  async signIn({ email, password }) {
    const data = USE_MOCK_API
      ? await mockLogin({ email, password })
      : await ApiService.post(ENDPOINTS.auth.login, { email, password });

    sessionStore.save({ token: data.access_token, user: data.user });
    return data.user;
  },

  async signOut() {
    if (!USE_MOCK_API) {
      await ApiService.post(ENDPOINTS.auth.logout, {}).catch(() => {});
    }
    sessionStore.clear();
  },

  getCurrentUser() {
    return sessionStore.getUser();
  },

  isAuthenticated() {
    return sessionStore.isAuthenticated();
  },

  /** "student" | "teacher" | "admin" | null */
  getRole() {
    return sessionStore.getUser()?.role ?? null;
  },
};

export default authService;
