/**
 * Static onboarding content.
 *
 * Shape mirrors what a backend endpoint (e.g. GET /onboarding/slides) would
 * return, so this file can be replaced by an API call in onboardingService
 * without touching any UI component.
 *
 * `icon` values are string keys resolved in components/onboarding/FeatureChip.jsx,
 * keeping this data JSON-serialisable.
 *
 * Optional `cta` overrides the primary button for a slide
 * ({ label, icon? }); slides without it use DEFAULT_CTA.
 */

export const DEFAULT_CTA = { label: "Next" };

/** Number of steps shown in the step indicator (design has 3). */
export const ONBOARDING_TOTAL_STEPS = 3;

export const ONBOARDING_SLIDES = [
  {
    id: "any-format",
    badge: "Any format",
    image: {
      src: "/images/onboarding/any-format.jpg",
      alt: "Two students studying on laptops in a university computer lab",
    },
    features: [
      { id: "pdf", icon: "document", label: "Lecture PDFs & slides" },
      { id: "handwriting", icon: "scan", label: "Handwriting & diagrams" },
      { id: "audio", icon: "audio", label: "Recorded explanations" },
    ],
    title: "Bring every way you learn",
    titleHighlight: "every way",
    description:
      "Upload lecture PDFs, screenshots, handwritten notes, recordings, or quick text. CurioCortex turns them into one searchable study library.",
  },
  {
    id: "grounded-intelligence",
    badge: "Grounded intelligence",
    image: {
      src: "/images/onboarding/grounded-intelligence.jpg",
      alt: "Student wearing headphones studying with the AI tutor",
    },
    features: [
      { id: "tutoring", icon: "chat", label: "Cited AI tutoring" },
      { id: "summaries", icon: "summary", label: "Exam-ready summaries" },
      { id: "quizzes", icon: "cards", label: "Quizzes & flashcards" },
    ],
    title: "Answers you can trust",
    titleHighlight: "trust",
    description:
      "Ask questions in your own words. Every explanation is grounded in your uploaded courses, with page-level citations you can open instantly.",
  },
  {
    id: "study-smarter",
    badge: "Study smarter",
    image: {
      src: "/images/onboarding/study-smarter.jpg",
      alt: "Students revising together on laptops in an evening study space",
    },
    features: [
      { id: "progress", icon: "progress", label: "Weekly progress signals" },
      { id: "weak-topics", icon: "target", label: "Weak-topic revision" },
      { id: "study-plan", icon: "calendar", label: "Personalized study plan" },
    ],
    title: "Revision that adapts to you",
    titleHighlight: "adapts",
    description:
      "See strong and weak topics, track quiz trends, and get a focused revision plan that changes as your understanding grows.",
    cta: { label: "Continue to sign in", icon: "arrow" },
  },
];
