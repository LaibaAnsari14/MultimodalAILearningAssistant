/**
 * Central route map. Screens navigate via these keys, never hard-coded paths,
 * so flows can be re-wired in one place.
 *
 * Routes marked (TODO) don't have a screen yet and will 404 until built.
 */
export const ROUTES = {
  // Public
  splash: "/splash",
  onboarding: "/onboarding",
  signIn: "/sign-in",
  forgotPassword: "/forgot-password",

  // Signed-in app (app/(app)/...)
  home: "/home",
  materials: "/materials",
  tutor: "/tutor",
  tutorHistory: "/tutor/history", // TODO
  practice: "/practice",
  progress: "/progress",
  summaryView: (id) => `/practice/summary/${encodeURIComponent(id)}`,
  quizPlay: (id) => `/practice/quiz/${encodeURIComponent(id)}`,
  quizResults: (id) => `/practice/quiz/${encodeURIComponent(id)}/results`,
  quizReview: (id) => `/practice/quiz/${encodeURIComponent(id)}/review`,
  flashcardsStudy: (id) => `/practice/flashcards/${encodeURIComponent(id)}`,
  upload: "/upload",
  uploadFor: (courseId) => `/upload?course=${encodeURIComponent(courseId)}`,
  courseMaterials: (courseId, tab) =>
    `/courses/${encodeURIComponent(courseId)}/materials${tab ? `?tab=${encodeURIComponent(tab)}` : ""}`,
  /** Saved practice item -> its viewer (summary / quiz results / flashcard deck). */
  practiceHistoryItem: (kind, id) =>
    kind === "quiz"
      ? `/practice/quiz/${encodeURIComponent(id)}/results`
      : `/practice/${encodeURIComponent(kind)}/${encodeURIComponent(id)}`,
  notifications: "/notifications",
  search: "/search",
  bookmarks: "/bookmarks",
  profile: "/profile",
  editProfile: "/settings", // student details are managed by the university; preferences live in Settings
  activity: "/practice", // activity history lives on Practice
  settings: "/settings",
  accountDetails: "/profile",
  courses: "/materials", // course list = Materials

  // Parameterised
  course: (id) => `/courses/${encodeURIComponent(id)}`,
  // (TODO)
  courseModule: (courseId, moduleId) =>
    `/courses/${encodeURIComponent(courseId)}/modules/${encodeURIComponent(moduleId)}`,
  lesson: (courseId, lessonId) => `/courses/${encodeURIComponent(courseId)}/lessons/${encodeURIComponent(lessonId)}`,
  courseTutor: (courseId) => `/tutor?course=${encodeURIComponent(courseId)}`,
  courseTool: (tool, courseId) => `/practice/${tool}?course=${encodeURIComponent(courseId)}`,
  material: (id) => `/materials/${encodeURIComponent(id)}`,
  materialsSearch: (query) => `/materials?q=${encodeURIComponent(query)}`,
  /** Focused revision = a quiz on that topic. */
  revise: (topicId) => `/practice/quiz?topic=${encodeURIComponent(topicId)}`,
  summary: (materialId) => `/practice/summary${materialId ? `?material=${encodeURIComponent(materialId)}` : ""}`,
  quiz: (materialId) => `/practice/quiz${materialId ? `?material=${encodeURIComponent(materialId)}` : ""}`,
  flashcards: (materialId) =>
    `/practice/flashcards${materialId ? `?material=${encodeURIComponent(materialId)}` : ""}`,
  searchFor: (query) => `/search?q=${encodeURIComponent(query)}`,

  // Teacher side (app/(teacher)/teacher/...)
  teacher: {
    home: "/teacher",
    tracker: (allocationId) => `/teacher/tracker${allocationId ? `?allocation=${encodeURIComponent(allocationId)}` : ""}`,
    upload: (offeredId) => `/teacher/upload${offeredId ? `?course=${encodeURIComponent(offeredId)}` : ""}`,
    processing: (materialId) => `/teacher/materials/${encodeURIComponent(materialId)}`,
    review: (materialId) => `/teacher/reviews/${encodeURIComponent(materialId)}`,
    notifications: "/teacher/notifications",
    profile: "/teacher/profile",
    editProfile: "/teacher/profile/edit",
    settings: "/teacher/profile",
  },

  // Flow destinations
  afterSplash: "/onboarding",
  afterOnboarding: "/sign-in", // Skip or "Continue to sign in"
  afterSignIn: "/home",
  afterSignOut: "/sign-in",
  /** Landing page for a signed-in user's role. */
  homeFor: (role) => (role === "teacher" ? "/teacher" : "/home"),
};

export default ROUTES;
