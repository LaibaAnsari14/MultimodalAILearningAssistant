/**
 * Splash Service — boot sequence and initial routing decision.
 *
 * 1. Checks backend connectivity
 * 2. Reads the local session
 * 3. Decides where the app should land (currently always onboarding)
 */

import { ENDPOINTS } from "@/config/api";
import ROUTES from "@/config/routes";
import ApiService from "./apiClient";
import sessionStore from "./sessionStore";

export const splashService = {
  /** Whether the backend API is reachable. Never throws. */
  async checkBackendHealth() {
    try {
      const data = await ApiService.get(ENDPOINTS.health);
      return { connected: true, data };
    } catch (err) {
      return { connected: false, error: err.message };
    }
  },

  /** Current local session, if any. */
  async checkSession() {
    const user = sessionStore.getUser();
    return sessionStore.isAuthenticated() ? { authenticated: true, user } : { authenticated: false };
  },

  /** Visual loading steps shown on the splash progress bar. */
  async prepareStudySpace(onProgressUpdate) {
    const steps = [
      { progress: 25, label: "Checking system status..." },
      { progress: 50, label: "Verifying secure credentials..." },
      { progress: 70, label: "Preparing your study space..." },
      { progress: 100, label: "Preparing your study space..." },
    ];

    for (const step of steps) {
      onProgressUpdate?.(step.progress, step.label);
      await new Promise((res) => setTimeout(res, 350));
    }
    return true;
  },

  /**
   * Where to go after the splash screen: always onboarding.
   *
   * To skip onboarding for returning users later, branch here, e.g.
   *   if ((await this.checkSession()).authenticated) return ROUTES.afterSignIn;
   *   if (onboardingService.isCompleted()) return ROUTES.signIn;
   */
  async getNextRoute() {
    return ROUTES.afterSplash;
  },
};

export default splashService;
