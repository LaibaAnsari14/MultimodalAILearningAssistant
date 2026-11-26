/**
 * Tiny localStorage helpers used ONLY by services in mock mode, so mock
 * flows (generated quizzes, decks, summaries...) survive page reloads.
 */

export const wait = (ms = 300) => new Promise((res) => setTimeout(res, ms));

export function readJSON(key, fallback) {
  if (typeof window === "undefined") return fallback;
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

export function writeJSON(key, value) {
  if (typeof window !== "undefined") localStorage.setItem(key, JSON.stringify(value));
}

export const newId = (prefix) => `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
