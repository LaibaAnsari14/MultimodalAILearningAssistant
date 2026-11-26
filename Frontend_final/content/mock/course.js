/**
 * MOCK ONLY — stands in for GET /students/me/courses/:id
 * (backend snake_case shape, see config/api.js).
 */

import { MOCK_COURSES } from "./profile";

const daysFromNow = (d) => new Date(Date.now() + d * 86_400_000).toISOString();

const ANNDL_MODULES = [
  { id: "anndl-wk1", code: "ANN&DL-Wk-1-Lec-1-2-Perceptron", status: "covered", lesson_count: 2, starts_at: null },
  { id: "anndl-wk2", code: "ANN&DL-Wk-2-Lec-3-4-Gradient Descent", status: "covered", lesson_count: 2, starts_at: null },
  { id: "anndl-wk5", code: "ANN&DL-Wk-5-Lec-9-10-CNN", status: "current", lesson_count: 5, starts_at: null },
  { id: "anndl-wk9", code: "ANN&DL-Wk-9-Lec-17-18-GNN", status: "locked", lesson_count: 2, starts_at: daysFromNow(8) },
  { id: "anndl-wk10", code: "ANN&DL-Wk-10-Lec-19-20-CNN", status: "locked", lesson_count: 2, starts_at: daysFromNow(12) },
  { id: "anndl-wk12", code: "ANN&DL-Wk-12-Lec-23-24-RNN", status: "locked", lesson_count: 2, starts_at: daysFromNow(26) },
];

export function buildMockCourse(id) {
  const course = MOCK_COURSES.find((c) => c.id === id);
  if (!course) return null;

  if (id === "anndl") {
    return {
      ...course,
      teacher: { name: "Dr. Sadaf Gul" },
      current_module: {
        id: "anndl-wk5",
        code: "ANN&DL-Wk-5-Lec-9-10-CNN",
        title: "Convolutional Neural Networks",
        progress_percent: 64,
        next_lesson: { id: "cnn-architectures", title: "CNN Architectures" },
      },
      modules: ANNDL_MODULES,
    };
  }

  // Generic placeholder for the other mock courses.
  const prefix = course.abbreviation;
  return {
    ...course,
    teacher: { name: "Course instructor" },
    current_module: {
      id: `${id}-wk3`,
      code: `${prefix}-Wk-3-Lec-5-6`,
      title: "Week 3 topics",
      progress_percent: 35,
      next_lesson: { id: `${id}-lec-6`, title: "Lecture 6" },
    },
    modules: [
      { id: `${id}-wk1`, code: `${prefix}-Wk-1-Lec-1-2`, status: "covered", lesson_count: 2, starts_at: null },
      { id: `${id}-wk3`, code: `${prefix}-Wk-3-Lec-5-6`, status: "current", lesson_count: 3, starts_at: null },
      { id: `${id}-wk5`, code: `${prefix}-Wk-5-Lec-9-10`, status: "locked", lesson_count: 2, starts_at: daysFromNow(9) },
    ],
  };
}
