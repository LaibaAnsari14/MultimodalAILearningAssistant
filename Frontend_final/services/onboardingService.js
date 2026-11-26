/**
 * Onboarding Service
 *
 * Single data boundary for the onboarding flow. UI components only call these
 * methods; swap the implementations below for real API calls when the backend
 * is ready — no component changes required.
 */

import { DEFAULT_CTA, ONBOARDING_SLIDES, ONBOARDING_TOTAL_STEPS } from "@/content/onboarding";
// import ApiService from "./apiClient";

const STORAGE_KEY = "onboarding_completed";

export const onboardingService = {
  /**
   * Returns slide content + total step count. Every slide is guaranteed a `cta`.
   * Backend version: `const data = await ApiService.get("/onboarding/slides");`
   * then pass `data.slides` through `withDefaults` below.
   */
  async getSlides() {
    return { slides: withDefaults(ONBOARDING_SLIDES), totalSteps: ONBOARDING_TOTAL_STEPS };
  },

  /**
   * Persists that the user finished (or skipped) onboarding.
   * Backend version: `return ApiService.post("/users/me/onboarding", { completed: true, skipped });`
   */
  async markCompleted({ skipped = false } = {}) {
    if (typeof window !== "undefined") {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ completed: true, skipped }));
    }
    return { completed: true, skipped };
  },

  /** Whether onboarding has already been completed on this device. */
  isCompleted() {
    if (typeof window === "undefined") return false;
    return Boolean(localStorage.getItem(STORAGE_KEY));
  },
};

function withDefaults(slides) {
  return slides.map((slide) => ({ ...slide, cta: slide.cta ?? DEFAULT_CTA }));
}

export default onboardingService;
