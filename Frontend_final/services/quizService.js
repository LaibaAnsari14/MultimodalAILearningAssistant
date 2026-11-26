/**
 * Quiz Service — create an adaptive quiz, step through questions, finish,
 * and read the result. The UI never sees correct answers until the result.
 *
 * Mock mode simulates the adaptive engine locally (localStorage).
 */

import { ENDPOINTS, USE_MOCK_API } from "@/config/api";
import { SECONDS_PER_QUESTION } from "@/config/practiceOptions";
import { MOCK_CATALOG, MOCK_QUIZ_BANK, MOCK_QUIZ_TOPICS } from "@/content/mock/practice";
import { newId, readJSON, wait, writeJSON } from "@/lib/mockStore";
import ApiService from "./apiClient";
import { recordMockHistory } from "./practiceService";

const OPTION_LETTERS = ["A", "B", "C", "D", "E"];
const mockKey = (id) => `mock_quiz_${id}`;

/**
 * @typedef {Object} QuizSession
 * @property {string} id
 * @property {string} title
 * @property {number} total
 * @property {number} timeLimitSeconds
 * @property {Date} startedAt
 * @property {string} difficultyLabel
 * @property {number} answered
 *
 * @typedef {Object} QuizQuestion
 * @property {string} id
 * @property {number} index - 0-based
 * @property {string} topic
 * @property {string} text
 * @property {{id: string, letter: string, label: string}[]} options
 *
 * @typedef {Object} QuizResult
 * @property {string} id
 * @property {string} title
 * @property {number} total
 * @property {number} correct
 * @property {number} timeSeconds
 * @property {{id: string, name: string, shortLabel: string, accuracyPercent: number}[]} topics
 * @property {string[]} strong
 * @property {string[]} needsRevision
 * @property {{text: string, topicId: string}|null} recommendation
 */

// ---------- mock engine ----------
function mockQuestions(count, questionType) {
  const picked = Array.from({ length: count }, (_, i) => MOCK_QUIZ_BANK[i % MOCK_QUIZ_BANK.length]);
  return picked.map((q, i) => {
    const id = `${q.id}-${i}`;
    if (questionType !== "true_false") {
      return { id, topic: q.topic, text: q.text, options: q.options.map((label, o) => ({ id: String(o), label })), answer: String(q.answer) };
    }
    // True/false variant: state either the correct or a wrong option.
    const useCorrect = i % 2 === 0;
    const statement = useCorrect ? q.options[q.answer] : q.options[(q.answer + 1) % q.options.length];
    return {
      id,
      topic: q.topic,
      text: `True or false: ${q.text.replace(/\?$/, "")} — “${statement}”.`,
      options: [
        { id: "true", label: "True" },
        { id: "false", label: "False" },
      ],
      answer: useCorrect ? "true" : "false",
    };
  });
}

function nextDifficulty(answers) {
  const last = answers.slice(-2);
  if (last.length === 2 && last.every((a) => a.correct)) return "Hard";
  if (last.length && !last[last.length - 1].correct) return "Easy";
  return "Medium";
}

function toQuestion(q, index) {
  return {
    id: q.id,
    index,
    topic: MOCK_QUIZ_TOPICS[q.topic]?.name ?? q.topic,
    text: q.text,
    options: q.options.map((o, i) => ({ id: o.id, letter: OPTION_LETTERS[i], label: o.label })),
  };
}

// ---------- public API ----------
export const quizService = {
  /**
   * @param {{courseId: string, materialId: string, topicId?: string, count: number, difficulty: string, questionType: string}} config
   * @returns {Promise<{id: string}>}
   */
  async create(config) {
    if (USE_MOCK_API) {
      await wait(500);
      const id = newId("quiz");
      const material = MOCK_CATALOG.materials.find((m) => m.id === config.materialId);
      const title = `${(material?.title ?? "Practice").replace(/^Lecture \d+\s*[-—]\s*/i, "")} Quiz`;
      writeJSON(mockKey(id), {
        id,
        title,
        config,
        questions: mockQuestions(config.count, config.questionType),
        answers: [],
        started_at: new Date().toISOString(),
        finished_at: null,
        difficulty_label: config.difficulty === "challenging" ? "Hard" : "Medium",
      });
      return { id };
    }
    return ApiService.post(ENDPOINTS.quizzes.create, {
      course_id: config.courseId,
      material_id: config.materialId || null,
      topic_id: config.topicId || null,
      count: config.count,
      difficulty: config.difficulty,
      question_type: config.questionType,
    });
  },

  /** @returns {Promise<QuizSession>} */
  async getSession(id) {
    const raw = USE_MOCK_API ? readJSON(mockKey(id), null) : await ApiService.get(ENDPOINTS.quizzes.session(id));
    if (!raw) throw new Error("This quiz could not be found.");
    return {
      id: raw.id,
      title: raw.title,
      total: USE_MOCK_API ? raw.questions.length : raw.total,
      timeLimitSeconds: USE_MOCK_API ? raw.questions.length * SECONDS_PER_QUESTION : raw.time_limit_seconds,
      startedAt: new Date(raw.started_at),
      difficultyLabel: raw.difficulty_label ?? "Medium",
      answered: USE_MOCK_API ? raw.answers.length : raw.answered ?? 0,
    };
  },

  /** @returns {Promise<QuizQuestion|null>} null when the quiz is complete */
  async getNextQuestion(id) {
    if (USE_MOCK_API) {
      await wait(200);
      const s = readJSON(mockKey(id), null);
      if (!s) throw new Error("This quiz could not be found.");
      const index = s.answers.length;
      return index < s.questions.length ? toQuestion(s.questions[index], index) : null;
    }
    const raw = await ApiService.get(ENDPOINTS.quizzes.next(id));
    if (raw.done) return null;
    return {
      id: raw.id,
      index: raw.index,
      topic: raw.topic,
      text: raw.text,
      options: raw.options.map((o, i) => ({ id: o.id, letter: OPTION_LETTERS[i], label: o.label })),
    };
  },

  /** @returns {Promise<{difficultyLabel: string}>} */
  async answer(id, questionId, optionId) {
    if (USE_MOCK_API) {
      const s = readJSON(mockKey(id), null);
      const q = s.questions.find((x) => x.id === questionId);
      s.answers.push({ question_id: questionId, option_id: optionId, correct: q?.answer === optionId });
      s.difficulty_label = nextDifficulty(s.answers);
      writeJSON(mockKey(id), s);
      return { difficultyLabel: s.difficulty_label };
    }
    const raw = await ApiService.post(ENDPOINTS.quizzes.answer(id), { question_id: questionId, option_id: optionId });
    return { difficultyLabel: raw.difficulty_label };
  },

  async finish(id) {
    if (USE_MOCK_API) {
      const s = readJSON(mockKey(id), null);
      if (!s.finished_at) {
        s.finished_at = new Date().toISOString();
        writeJSON(mockKey(id), s);
        const correct = s.answers.filter((a) => a.correct).length;
        recordMockHistory({ id, kind: "quiz", title: s.title.replace(/ Quiz$/, ""), score: correct, total: s.questions.length });
      }
      return { id };
    }
    return ApiService.post(ENDPOINTS.quizzes.finish(id), {});
  },

  /**
   * Answer review (after finishing).
   * @returns {Promise<{id: string, title: string, questions: {id: string, text: string, topic: string,
   *   selectedOptionId: string|null, options: {id: string, label: string, correct: boolean}[]}[]}>}
   */
  async getReview(id) {
    if (USE_MOCK_API) {
      await wait();
      const s = readJSON(mockKey(id), null);
      if (!s) throw new Error("Answer review isn't available for this quiz.");
      return {
        id,
        title: s.title,
        questions: s.questions.map((q, i) => ({
          id: q.id,
          text: q.text,
          topic: MOCK_QUIZ_TOPICS[q.topic]?.name ?? q.topic,
          selectedOptionId: s.answers[i]?.option_id ?? null,
          options: q.options.map((o) => ({ id: o.id, label: o.label, correct: o.id === q.answer })),
        })),
      };
    }
    const raw = await ApiService.get(ENDPOINTS.quizzes.review(id));
    return {
      id: raw.id,
      title: raw.title,
      questions: raw.questions.map((q) => ({
        id: q.id,
        text: q.text,
        topic: q.topic ?? "",
        selectedOptionId: q.selected_option_id ?? null,
        options: q.options.map((o) => ({ id: o.id, label: o.label, correct: Boolean(o.correct) })),
      })),
    };
  },

  /** @returns {Promise<QuizResult>} */
  async getResult(id) {
    if (USE_MOCK_API) {
      await wait();
      const s = readJSON(mockKey(id), null);
      if (!s) return mockSeedResult(id);
      return buildMockResult(s);
    }
    const raw = await ApiService.get(ENDPOINTS.quizzes.result(id));
    return {
      id: raw.id,
      title: raw.title,
      total: raw.total,
      correct: raw.correct,
      timeSeconds: raw.time_seconds,
      topics: raw.topics.map((t) => ({ id: t.id, name: t.name, shortLabel: t.short_label, accuracyPercent: t.accuracy_percent })),
      strong: raw.strong ?? [],
      needsRevision: raw.needs_revision ?? [],
      recommendation: raw.recommendation ? { text: raw.recommendation.text, topicId: raw.recommendation.topic_id } : null,
    };
  },
};

function buildMockResult(s) {
  const byTopic = {};
  s.questions.forEach((q, i) => {
    const t = (byTopic[q.topic] ??= { asked: 0, correct: 0 });
    const a = s.answers[i];
    t.asked += 1;
    if (a?.correct) t.correct += 1;
  });
  const topics = Object.entries(byTopic).map(([key, t]) => ({
    id: key,
    name: MOCK_QUIZ_TOPICS[key]?.name ?? key,
    shortLabel: MOCK_QUIZ_TOPICS[key]?.short_label ?? key,
    accuracyPercent: Math.round((t.correct / t.asked) * 100),
  }));
  const sorted = [...topics].sort((a, b) => b.accuracyPercent - a.accuracyPercent);
  const weakest = sorted[sorted.length - 1];
  const end = s.finished_at ? new Date(s.finished_at) : new Date();
  return {
    id: s.id,
    title: s.title.replace(/ Quiz$/, ""),
    total: s.questions.length,
    correct: s.answers.filter((a) => a.correct).length,
    timeSeconds: Math.round((end - new Date(s.started_at)) / 1000),
    topics,
    strong: sorted.filter((t) => t.accuracyPercent >= 75).slice(0, 2).map((t) => t.name),
    needsRevision: sorted.filter((t) => t.accuracyPercent < 75).slice(-2).map((t) => t.name),
    recommendation:
      weakest && weakest.accuracyPercent < 75
        ? { text: `Revise ${weakest.name.toLowerCase()}, then try 5 focused questions.`, topicId: weakest.id }
        : null,
  };
}

/** Result for the seeded history item (matches the design). */
function mockSeedResult(id) {
  const t = (key, pct) => ({ id: key, name: MOCK_QUIZ_TOPICS[key].name, shortLabel: MOCK_QUIZ_TOPICS[key].short_label, accuracyPercent: pct });
  return {
    id,
    title: "Neural Networks",
    total: 10,
    correct: 8,
    timeSeconds: 7 * 60 + 36,
    topics: [t("chain", 70), t("loss", 85), t("vanish", 55), t("grad", 80), t("act", 90)],
    strong: ["Forward pass", "Activation functions"],
    needsRevision: ["Chain rule", "Vanishing gradients"],
    recommendation: { text: "Revise chain rule, then try 5 focused questions.", topicId: "chain" },
  };
}

export default quizService;
