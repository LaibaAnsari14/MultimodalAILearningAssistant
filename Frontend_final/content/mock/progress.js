/** MOCK ONLY — GET /students/me/progress (backend snake_case shape). */

import { toISODate } from "@/lib/format";

const DAYS = ["M", "T", "W", "T", "F", "S", "S"];

/** Deterministic pseudo-variation so other weeks look different but stable. */
const vary = (seed, i, base, spread) => Math.round(base + (((seed * 31 + i * 17) % 100) / 100 - 0.5) * spread);

export function buildMockProgress(weekStart) {
  const start = weekStart ? new Date(`${weekStart}T00:00:00`) : new Date(new Date().getFullYear(), 8, 6);
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  const seed = Math.floor(start.getTime() / 86_400_000) % 97;
  const isDesignWeek = start.getMonth() === 8 && start.getDate() === 6;

  const study = isDesignWeek ? [40, 62, 48, 85, 66, 88, 55] : DAYS.map((_, i) => Math.max(10, vary(seed, i, 60, 60)));
  const quiz = isDesignWeek ? [60, 75, 68, 90, 80, 95, 72] : DAYS.map((_, i) => Math.min(100, Math.max(30, vary(seed + 3, i, 75, 40))));

  return {
    week: { start: toISODate(start), end: toISODate(end) },
    semester: 5,
    overall_percent: isDesignWeek ? 67 : vary(seed, 1, 65, 20),
    quiz_average_percent: Math.round(quiz.reduce((a, b) => a + b, 0) / quiz.length) + (isDesignWeek ? 5 : 0),
    study_minutes: isDesignWeek ? 400 : study.reduce((a, b) => a + b, 0),
    streak_days: isDesignWeek ? 5 : Math.abs(seed % 9) + 1,
    study_by_day: DAYS.map((day, i) => ({ day, minutes: study[i] })),
    study_change_percent: isDesignWeek ? 18 : vary(seed, 2, 5, 40),
    quiz_by_day: DAYS.map((day, i) => ({ day, percent: quiz[i] })),
    subjects: [
      { id: "nlp", name: "Natural Language Processing", percent: 86 },
      { id: "anndl", name: "Artificial Neural Network and Deep Learning", percent: 74 },
      { id: "os", name: "Operating System", percent: 68 },
      { id: "ap", name: "Applied Physics", percent: 61 },
      { id: "hcicg", name: "HCI & Computer Graphics", percent: 57 },
    ],
    sessions_count: 12,
    topics: [
      { id: "bayes-theorem", name: "Bayes theorem", status: "needs_revision", quiz_percent: 62, last_reviewed_at: new Date(Date.now() - 86_400_000).toISOString(), revisions: 1 },
      { id: "linear-regression", name: "Linear regression", status: "mastered", quiz_percent: 94, last_reviewed_at: null, revisions: 3 },
    ],
  };
}
