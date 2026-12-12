/**
 * Academic Service — the semester's teaching weeks, used by the upload week dropdowns.
 *
 * Fall 2026: classes run 31 Aug – 25 Dec = 17 weeks (week 17 is 21–25 Dec),
 * final exams 26–31 Dec. The backend computes this from the active session.
 */

import { ENDPOINTS, USE_MOCK_API } from "@/config/api";
import ApiService from "./apiClient";

/**
 * @typedef {{weekNo: number, label: string, start: string|null, end: string|null}} SemesterWeek
 * @typedef {{total: number, current: number|null, weeks: SemesterWeek[],
 *            finals: {start: string, end: string}|null, inFinals: boolean}} SemesterWeeks
 */

const MOCK_START = "2026-08-31";
const MOCK_TEACHING_END = "2026-12-25";

const day = (iso) => new Date(`${iso}T00:00:00`);
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const short = (d) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });

/** Same calendar rule as the backend (used in mock mode). */
function mockWeeks() {
  const start = day(MOCK_START);
  const last = day(MOCK_TEACHING_END);
  const total = Math.ceil((Math.round((last - start) / 86400000) + 1) / 7);
  const weeks = Array.from({ length: total }, (_, i) => {
    const first = new Date(start);
    first.setDate(first.getDate() + i * 7);
    const end = new Date(first);
    end.setDate(end.getDate() + 6);
    const until = end > last ? last : end;
    return { weekNo: i + 1, start: iso(first), end: iso(until), label: `Week ${i + 1} (${short(first)} – ${short(until)})` };
  });
  const current = Math.min(total, Math.max(1, Math.floor((Date.now() - start) / (7 * 86400000)) + 1));
  return { total, current, weeks, finals: { start: "2026-12-26", end: "2026-12-31" }, inFinals: false };
}

export const academicService = {
  /** @returns {Promise<SemesterWeeks>} */
  async getWeeks() {
    if (USE_MOCK_API) return mockWeeks();
    const raw = await ApiService.get(ENDPOINTS.academic.weeks);
    return {
      total: raw.total,
      current: raw.current ?? null,
      weeks: (raw.weeks ?? []).map((w) => ({ weekNo: w.week_no, label: w.label, start: w.start ?? null, end: w.end ?? null })),
      finals: raw.finals ?? null,
      inFinals: Boolean(raw.in_finals),
    };
  },
};

export default academicService;
