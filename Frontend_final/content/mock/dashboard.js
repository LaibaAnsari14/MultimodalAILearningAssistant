/**
 * MOCK ONLY — stands in for GET /students/me/dashboard until the backend
 * exists. Uses the exact backend (snake_case) response shape documented in
 * config/api.js, so the mapper in dashboardService is exercised for real.
 */

const minutesAgo = (m) => new Date(Date.now() - m * 60_000).toISOString();

export function buildMockDashboard() {
  return {
    student: { id: "2023-arid-1259", full_name: "Amna Rashid", avatar_url: null },
    academic_week: { current: 6, total: 16, term: "Fall 2026" },
    continue_learning: {
      material_id: "ann-module-08",
      course_title: "Artificial Neural Networks (ANN)",
      module_title: "Module 08",
      topic: "Convolutional layers & backpropagation",
      progress_percent: 68,
    },
    stats: { quiz_average_percent: 82, study_time_minutes: 400 },
    recent_materials: [
      {
        id: "ml-module-08",
        title: "Machine Learning — Module 08",
        type: "pdf",
        page_count: 32,
        duration_seconds: null,
        updated_at: minutesAgo(120),
      },
      {
        id: "cnn-lecture-audio",
        title: "Convolutional Neural Networks (CNN) — Lecture recording",
        type: "audio",
        page_count: null,
        duration_seconds: 18 * 60,
        updated_at: minutesAgo(26 * 60),
      },
    ],
    unread_notifications: 3,
  };
}
