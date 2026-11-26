/** Choices offered on the Generate summary / Create quiz / Generate flashcards screens. */

import { ListTree, Zap } from "lucide-react";

export const SUMMARY_STYLES = [
  { value: "short", label: "Short", description: "A focused 2–3 minute overview", icon: Zap },
  { value: "detailed", label: "Detailed", description: "Full explanation with examples", icon: ListTree },
];

export const QUIZ_COUNTS = [5, 10, 15, 20];

export const QUIZ_DIFFICULTIES = [
  { value: "easy", label: "Easy", description: "Definitions and core recall" },
  { value: "challenging", label: "Challenging", description: "Application and multi-step reasoning" },
];

export const QUESTION_TYPES = [
  { value: "mcq", label: "Multiple choice" },
  { value: "true_false", label: "True or false" },
];

/** Estimated seconds per question (for "about N minutes" and the quiz timer). */
export const SECONDS_PER_QUESTION = 48;

export const FLASHCARD_CATEGORIES = [
  { value: "concepts", label: "Core concepts and definitions" },
  { value: "formulas", label: "Formulas and notation" },
  { value: "examples", label: "Important examples" },
  { value: "exam", label: "Exam-focused facts" },
  { value: "diagrams", label: "Diagrams and processes" },
];

export const FLASHCARD_COUNT = { min: 5, max: 30, step: 1, default: 15 };
