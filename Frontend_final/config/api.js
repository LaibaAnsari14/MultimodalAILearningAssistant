/**
 * API configuration — the only place that knows backend URLs.
 *
 * Environment (.env.local):
 *   NEXT_PUBLIC_API_URL=http://127.0.0.1:8000
 *   NEXT_PUBLIC_USE_MOCK_API=false   # set once the backend endpoints exist
 */

export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

/** When true, services return local mock data instead of calling the backend. */
export const USE_MOCK_API = process.env.NEXT_PUBLIC_USE_MOCK_API !== "false";

/**
 * Endpoint paths + expected contracts.
 *
 * auth.login  POST { email, password } -> { access_token, user: { id, email, name } }
 * auth.logout POST                     -> {}
 * auth.forgotPassword POST { arid_number }
 *                -> { masked_email, expires_in_minutes, resend_after_seconds }
 * health      GET                      -> any 2xx
 *
 * dashboard   GET (auth) -> {
 *   student:           { id, full_name, avatar_url | null },
 *   academic_week:     { current, total, term } | null,
 *   continue_learning: { material_id, course_title, module_title, topic, progress_percent } | null,
 *   stats:             { quiz_average_percent | null, study_time_minutes },
 *   recent_materials:  [{ id, title, type: "pdf"|"audio"|"image"|"text"|"slides",
 *                         page_count | null, duration_seconds | null, updated_at (ISO 8601) }],
 *   unread_notifications: number
 * }
 *
 * profile     GET (auth) -> { id, full_name, arid_number, avatar_url | null,
 *                             program, semester,
 *                             stats: { courses_count, study_time_minutes, streak_days },
 *                             courses: [{ id, code, title, short_title | null, abbreviation }] }
 *
 * course      GET (auth) -> { id, code, title, abbreviation, teacher: { name },
 *   current_module: { id, code, title, progress_percent,
 *                     next_lesson: { id, title } | null } | null,
 *   modules: [{ id, code, status: "covered"|"current"|"locked",
 *               lesson_count, starts_at (ISO) | null }] }
 *
 * settings    GET (auth) -> { email, theme: "system"|"light"|"dark",
 *                             study_notifications: boolean, weekly_goal_hours }
 *             PATCH { ...any subset of the above except email } -> same shape
 *
 * notifications.list GET (auth) -> [{
 *   id, audience: "teacher"|"suggestion",
 *   kind: "pdf"|"audio"|"image"|"revise"|"refresh"|"flashcards",
 *   title, created_at (ISO), read: boolean,
 *   teacher: { name, is_allocated } | null,
 *   course:  { code, name, semester, section } | null,
 *   action:  { type: "open_material"|"revise_topic"|"flashcards", target_id, label }
 * }]
 * notifications.markRead    POST -> {}
 * notifications.markAllRead POST -> {}
 *
 * materials.courses GET -> { term, total_materials,
 *   courses: [{ id, abbreviation, title, teacher_name, material_count,
 *               icon: "brain"|"language"|"code"|"monitor"|"book", last_opened: boolean }] }
 * materials.course  GET -> { id, abbreviation, title, term }
 * materials.list    GET ?scope=teacher|student|mine|bookmarks&q=&offset=&limit=
 *   -> { total, items: [{ id, title, type: "pdf"|"images"|"handwritten"|"audio"|"text",
 *        uploader: { name, role: "teacher"|"student"|"me" }, page_count | null,
 *        file_count | null, duration_seconds | null, uploaded_at (ISO), bookmarked }] }
 * materials.bookmark PUT (add) / DELETE (remove) -> {}
 * materials.upload  POST multipart: file, type, course_id, title, visibility ("private"|"public"),
 *                   text (for type "text") -> { id, status }
 *   NOTE: currently points at the existing FastAPI /upload-document (PDF `file` only);
 *   add the extra Form(...) fields there to store course/title/visibility.
 *
 * practice.history GET -> [{ id, kind: "summary"|"quiz"|"flashcards", title,
 *                            score | null, total | null, created_at }]
 * practice.catalog GET -> { courses: [{ id, title }], materials: [{ id, title, course_id }] }
 *
 * summaries.create POST { material_id, style: "short"|"detailed" } -> { id }
 * summaries.get    GET -> { id, style, material: { id, title, course_title },
 *   overview, key_concepts: [string], formula: { expression, note } | null, exam_tip | null,
 *   important_points: [string], examples: [{ title, lines: [string] }] }
 *
 * quizzes.create POST { course_id, material_id, count, difficulty: "easy"|"challenging",
 *                       question_type: "mcq"|"true_false" } -> { id }
 * quizzes.session GET -> { id, title, total, time_limit_seconds, started_at, difficulty_label, answered }
 * quizzes.next    GET -> { id, index, topic, text, options: [{ id, label }] } | { done: true }
 * quizzes.answer  POST { question_id, option_id } -> { difficulty_label }
 * quizzes.finish  POST -> { id }
 * quizzes.result  GET -> { id, title, total, correct, time_seconds,
 *   topics: [{ id, name, short_label, accuracy_percent }],
 *   strong: [string], needs_revision: [string], recommendation: { text, topic_id } | null }
 *
 * flashcards.create POST { material_id, categories: [string], count } -> { id }
 * flashcards.deck   GET -> { id, material_title, cards: [{ id, front, back, explanation,
 *                            source: { label, material_id, page } | null }] }
 *
 * tutor.courses      GET -> { courses: [{ id, title, abbreviation,
 *                       lectures: [{ id, week_no, title, topics: [{ id, title }] }] }] }
 * tutor.conversation GET ?course_id=&thread_id= -> { course: { id, title }, thread_id | null,
 *                       scope: { lecture_id, topic_id, label }, messages: [Message] }
 *                       (no thread_id = empty new chat for the course)
 * tutor.threads      GET ?course_id= -> { threads: [{ id, title, course: { id, title },
 *                       scope: { lecture_id, topic_id, label }, message_count, updated_at }] }
 * tutor.thread       DELETE -> { ok }
 * tutor.send POST multipart: course_id, thread_id, lecture_id, topic_id, material_ids (student uploads to include), text, files[]
 *                       -> { thread_id, messages: [Message] }  (user echo + reply)
 *   Message = { id, role: "user"|"assistant", text | null,
 *     attachments: [{ id, kind: "image"|"audio"|"file", url, name }],
 *     blocks: [ { type: "heading"|"paragraph"|"notice", text }
 *             | { type: "formula", expression, legend }
 *             | { type: "figure", image_url, tag, caption, source: { label, material_id, page } }
 *             | { type: "citation", label, material_id, page } ] }
 *
 * progress GET ?week_start=YYYY-MM-DD -> { week: { start, end, label }, semester,
 *   overall_percent, quiz_average_percent, study_minutes, streak_days,
 *   study_by_day: [{ day, minutes }], study_change_percent,
 *   quiz_by_day: [{ day, percent }], subjects: [{ id, name, percent }], sessions_count,
 *   topics: [{ id, name, status: "needs_revision"|"mastered"|"in_progress", quiz_percent,
 *              last_reviewed_at | null, revisions }] }
 *
 * search.query  GET ?q= -> { groups: [{ id, label, total,
 *                 items: [{ id, title, subtitle, type: "pdf"|"note"|"audio"|"slides" }] }] }
 * search.recent GET -> [{ query, searched_at }]   POST { query }   DELETE (clear all)
 */
/*
 * Backend: Backend/app (FastAPI). Live, interactive docs: <API_BASE_URL>/docs
 * Teacher endpoints (teachers/me/*) are documented there as well.
 */
export const ENDPOINTS = {
  avatar: "/users/me/avatar",
  health: "/",
  studyTime: "/students/me/study-time",
  dashboard: "/students/me/dashboard",
  profile: "/students/me",
  settings: "/students/me/settings",
  course: (id) => `/students/me/courses/${encodeURIComponent(id)}`,
  notifications: {
    list: "/students/me/notifications",
    markRead: (id) => `/students/me/notifications/${encodeURIComponent(id)}/read`,
    markAllRead: "/students/me/notifications/read-all",
  },
  materials: {
    courses: "/students/me/materials/courses",
    course: (courseId) => `/students/me/materials/courses/${encodeURIComponent(courseId)}`,
    list: (courseId, params) =>
      `/students/me/materials/courses/${encodeURIComponent(courseId)}/items?${new URLSearchParams(params)}`,
    bookmark: (materialId) => `/students/me/bookmarks/${encodeURIComponent(materialId)}`,
    bookmarks: "/students/me/bookmarks",
    upload: "/students/me/materials",
    meta: (materialId) => `/materials/${encodeURIComponent(materialId)}`,
    file: (materialId, index = 0) => `/materials/${encodeURIComponent(materialId)}/file?index=${index}`,
    preview: (materialId, index = 0) => `/materials/${encodeURIComponent(materialId)}/preview?index=${index}`,
    status: (materialId) => `/materials/${encodeURIComponent(materialId)}/status`,
  },
  practice: {
    history: "/students/me/practice/history",
    catalog: "/students/me/practice/catalog",
  },
  summaries: {
    create: "/students/me/summaries",
    get: (id) => `/students/me/summaries/${encodeURIComponent(id)}`,
  },
  quizzes: {
    create: "/students/me/quizzes",
    session: (id) => `/students/me/quizzes/${encodeURIComponent(id)}`,
    next: (id) => `/students/me/quizzes/${encodeURIComponent(id)}/next`,
    answer: (id) => `/students/me/quizzes/${encodeURIComponent(id)}/answers`,
    finish: (id) => `/students/me/quizzes/${encodeURIComponent(id)}/finish`,
    result: (id) => `/students/me/quizzes/${encodeURIComponent(id)}/result`,
    review: (id) => `/students/me/quizzes/${encodeURIComponent(id)}/review`,
  },
  examPrep: {
    overview: (courseId, exam) =>
      `/students/me/exam-prep?${new URLSearchParams({ ...(courseId ? { course_id: courseId } : {}), ...(exam ? { exam } : {}) })}`,
    summaries: "/students/me/exam-prep/summaries",
    summary: (id) => `/students/me/exam-prep/summaries/${encodeURIComponent(id)}`,
    quizzes: "/students/me/exam-prep/quizzes",
    flashcards: "/students/me/exam-prep/flashcards",
  },
  /** Teaching weeks of the active semester (upload week dropdowns). */
  academic: {
    weeks: "/academic/weeks",
  },
  flashcards: {
    create: "/students/me/flashcards",
    deck: (id) => `/students/me/flashcards/${encodeURIComponent(id)}`,
  },
  tutor: {
    courses: "/students/me/tutor/courses",
    conversation: (courseId, threadId) =>
      `/students/me/tutor?course_id=${encodeURIComponent(courseId ?? "")}${threadId ? `&thread_id=${encodeURIComponent(threadId)}` : ""}`,
    threads: (courseId) => `/students/me/tutor/threads${courseId ? `?course_id=${encodeURIComponent(courseId)}` : ""}`,
    thread: (threadId) => `/students/me/tutor/threads/${encodeURIComponent(threadId)}`,
    send: "/students/me/tutor/messages",
  },
  progress: (weekStart) => `/students/me/progress${weekStart ? `?week_start=${weekStart}` : ""}`,
  search: {
    query: (q) => `/search?q=${encodeURIComponent(q)}`,
    recent: "/students/me/recent-searches",
  },
  auth: {
    login: "/auth/login",
    logout: "/auth/logout",
    forgotPassword: "/auth/forgot-password",
    resetPassword: "/auth/reset-password",
  },
  teacher: {
    dashboard: "/teachers/me/dashboard",
    profile: "/teachers/me/profile",
    tracker: (allocationId) => `/teachers/me/tracker${allocationId ? `?allocation_id=${encodeURIComponent(allocationId)}` : ""}`,
    setTaught: (allocationId, topicId) =>
      `/teachers/me/allocations/${encodeURIComponent(allocationId)}/topics/${encodeURIComponent(topicId)}`,
    upload: "/teachers/me/materials",
    materials: "/teachers/me/materials",
    material: (id) => `/teachers/me/materials/${encodeURIComponent(id)}`,
    examCoverage: (courseId, exam) =>
      `/teachers/me/exam-coverage?${new URLSearchParams({ ...(courseId ? { course_id: courseId } : {}), ...(exam ? { exam } : {}) })}`,
    examWeeks: "/teachers/me/exam-weeks",
    examTopics: "/teachers/me/exam-topics",
    resetExamTopics: (courseId, exam) => `/teachers/me/exam-topics?${new URLSearchParams({ course_id: courseId, exam })}`,
    uploadRequests: "/teachers/me/upload-requests",
    uploadRequest: (id) => `/teachers/me/upload-requests/${encodeURIComponent(id)}`,
    review: (id) => `/teachers/me/upload-requests/${encodeURIComponent(id)}/review`,
    notifications: {
      list: "/teachers/me/notifications",
      markRead: (id) => `/teachers/me/notifications/${encodeURIComponent(id)}/read`,
      markAllRead: "/teachers/me/notifications/read-all",
    },
  },
  admin: {
    overview: "/admin/overview",
    departments: "/admin/departments",
    users: (params = {}) => `/admin/users?${new URLSearchParams(params)}`,
    createUser: "/admin/users",
    user: (id) => `/admin/users/${encodeURIComponent(id)}`,
    userPassword: (id) => `/admin/users/${encodeURIComponent(id)}/password`,
    sessions: "/admin/sessions",
    activateSession: (id) => `/admin/sessions/${encodeURIComponent(id)}/activate`,
    courses: (sessionId) => `/admin/courses${sessionId ? `?session_id=${encodeURIComponent(sessionId)}` : ""}`,
    createCourse: "/admin/courses",
    course: (id) => `/admin/courses/${encodeURIComponent(id)}`,
    offerings: "/admin/offerings",
    allocations: "/admin/allocations",
    allocation: (id) => `/admin/allocations/${encodeURIComponent(id)}`,
    allocationStudents: (id) => `/admin/allocations/${encodeURIComponent(id)}/students`,
    allocationStudent: (id, studentId) =>
      `/admin/allocations/${encodeURIComponent(id)}/students/${encodeURIComponent(studentId)}`,
    materials: (params = {}) => `/admin/materials?${new URLSearchParams(params)}`,
    material: (id) => `/admin/materials/${encodeURIComponent(id)}`,
    examCoverage: (courseId, exam) =>
      `/admin/exam-coverage?${new URLSearchParams({ ...(courseId ? { course_id: courseId } : {}), ...(exam ? { exam } : {}) })}`,
  },
  onboarding: {
    slides: "/onboarding/slides",
    complete: "/users/me/onboarding",
  },
};
