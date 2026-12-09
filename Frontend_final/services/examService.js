/**
 * Exam Preparation Service — student exam prep (default mid-term weeks 1-8, final weeks 9-16;
 * the course's teachers can change them),
 * plus the shared "coverage" model used by the student, teacher and admin exam screens.
 *
 * Coverage = which topics of the exam weeks every teacher of a course has marked
 * as taught ("common topics"), plus topics teachers included (from any week) and
 * minus those they excluded = the exam topics. Exam summaries and quizzes use only those.
 */

import { ENDPOINTS, USE_MOCK_API } from "@/config/api";
import ApiService from "./apiClient";

function ensureApi() {
  if (USE_MOCK_API) throw new Error("Exam preparation needs the backend (set NEXT_PUBLIC_USE_MOCK_API=false).");
}

/**
 * @typedef {Object} ExamCoverage
 * @property {"mids"|"finals"} exam
 * @property {string} label            - "Mid-term exam" | "Final exam"
 * @property {"mids"|"finals"} defaultExam - follows the current academic week
 * @property {number} fromWeek
 * @property {number} toWeek
 * @property {boolean} custom          - a teacher changed the default weeks
 * @property {string|null} updatedBy   - who changed them
 * @property {number} defaultFromWeek
 * @property {number} defaultToWeek
 * @property {number} maxWeek          - last week a teacher can pick
 * @property {number} currentWeek
 * @property {{id: string, name: string, sections: string[], taughtCount: number}[]} teachers
 * @property {ExamLecture[]} lectures      - exam weeks + lectures of other weeks with an included topic
 * @property {ExamLecture[]} otherLectures - (teacher only) lectures of other weeks that can be added
 * @property {number} examTopicsCount      - topics in the exam
 * @property {number} commonTopicsCount    - topics of the exam weeks taught by all teachers
 * @property {number} addedCount           - topics teachers included
 * @property {number} removedCount         - topics teachers excluded
 */

/**
 * @typedef {Object} ExamLecture
 * @property {string} id
 * @property {number} weekNo
 * @property {string} title
 * @property {"common"|"partial"|"none"} status - taught by all teachers?
 * @property {boolean} inWindow     - in the exam weeks
 * @property {number} commonCount
 * @property {number} includedCount - topics in the exam
 * @property {number} topicCount
 * @property {boolean} included     - every topic is in the exam
 * @property {"added"|"removed"|null} change - for a lecture without sub-topics
 * @property {string[]} taughtBy
 * @property {{id: string, title: string, common: boolean, included: boolean, change: "added"|"removed"|null, taughtBy: string[]}[]} topics
 */

const toLecture = (l) => ({
  id: l.id,
  weekNo: l.week_no,
  title: l.title,
  status: l.status,
  inWindow: l.in_window ?? true,
  commonCount: l.common_count,
  includedCount: l.included_count ?? l.common_count,
  topicCount: l.topic_count,
  included: l.included ?? l.status === "common",
  change: l.change ?? null,
  taughtBy: l.taught_by,
  topics: l.topics.map((t) => ({
    id: t.id,
    title: t.title,
    common: t.common,
    included: t.included ?? t.common,
    change: t.change ?? null,
    taughtBy: t.taught_by,
  })),
});

/** API coverage payload -> ExamCoverage (camelCase). */
export function toCoverage(raw) {
  return {
    exam: raw.exam,
    label: raw.label,
    defaultExam: raw.default_exam,
    fromWeek: raw.from_week,
    toWeek: raw.to_week,
    custom: Boolean(raw.custom),
    updatedBy: raw.updated_by ?? null,
    defaultFromWeek: raw.default_from_week,
    defaultToWeek: raw.default_to_week,
    maxWeek: raw.max_week ?? 16,
    currentWeek: raw.current_week,
    totalWeeks: raw.total_weeks,
    teachers: (raw.teachers ?? []).map((t) => ({ id: t.id, name: t.name, sections: t.sections, taughtCount: t.taught_count })),
    lectures: (raw.lectures ?? []).map(toLecture),
    otherLectures: (raw.other_lectures ?? []).map(toLecture),
    examTopicsCount: raw.exam_topics_count ?? 0,
    commonTopicsCount: raw.common_topics_count ?? 0,
    addedCount: raw.added_count ?? 0,
    removedCount: raw.removed_count ?? 0,
  };
}

const toMaterial = (m) => ({
  id: m.id,
  title: m.title,
  type: m.type,
  uploader: m.uploader,
  pageCount: m.page_count,
  weekNo: m.week_no,
  coverage: m.coverage, // common | partial | none
  fromMySection: m.from_my_section,
});

export const examService = {
  /**
   * @param {string} [courseId]
   * @param {"mids"|"finals"} [exam] - omit for the default (current week)
   */
  async getOverview(courseId, exam) {
    ensureApi();
    const raw = await ApiService.get(ENDPOINTS.examPrep.overview(courseId, exam));
    return {
      courses: raw.courses,
      course: raw.course,
      coverage: toCoverage(raw),
      myLectures: raw.my_lectures.map(toMaterial),
      commonMaterials: raw.common_materials.map(toMaterial),
      summaries: raw.summaries.map((s) => ({ id: s.id, createdAt: s.created_at })),
      quizzes: raw.quizzes.map((q) => ({
        id: q.id,
        title: q.title,
        total: q.total,
        score: q.score,
        finished: q.finished,
        createdAt: q.created_at,
      })),
    };
  },

  /** @returns {Promise<{id: string}>} */
  async createSummary(courseId, exam) {
    ensureApi();
    return ApiService.post(ENDPOINTS.examPrep.summaries, { course_id: courseId, exam });
  },

  async getSummary(id) {
    ensureApi();
    const s = await ApiService.get(ENDPOINTS.examPrep.summary(id));
    return {
      id: s.id,
      course: s.course,
      createdAt: s.created_at,
      exam: s.exam,
      label: s.label,
      fromWeek: s.from_week,
      toWeek: s.to_week,
      overview: s.overview,
      topics: s.topics ?? [],
      keyDefinitions: s.key_definitions ?? [],
      formulas: s.formulas ?? [],
      examTips: s.exam_tips ?? [],
      likelyQuestions: s.likely_questions ?? [],
      commonTopics: s.common_topics ?? [],
    };
  },

  /**
   * @param {{courseId: string, exam: "mids"|"finals", count: number, difficulty: "easy"|"challenging", questionType: "mcq"|"true_false"}} input
   * @returns {Promise<{id: string}>} quiz id — played on the normal quiz screens
   */
  async createQuiz({ courseId, exam, count, difficulty, questionType }) {
    ensureApi();
    return ApiService.post(ENDPOINTS.examPrep.quizzes, {
      course_id: courseId,
      exam,
      count,
      difficulty,
      question_type: questionType,
    });
  },
};

export default examService;
