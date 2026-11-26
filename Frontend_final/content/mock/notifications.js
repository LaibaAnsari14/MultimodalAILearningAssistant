/**
 * MOCK ONLY — stands in for GET /students/me/notifications
 * (backend snake_case shape, see config/api.js).
 */

function at(dayOffset, hours, minutes) {
  const d = new Date();
  d.setDate(d.getDate() + dayOffset);
  d.setHours(hours, minutes, 0, 0);
  return d.toISOString();
}

const TEACHER = { name: "Dr. Sadaf Gul", is_allocated: true };
const COURSE = { code: "CS301", name: "ANN & DL", semester: 5, section: "A" };

export function buildMockNotifications() {
  return [
    {
      id: "n-cnn-arch-pdf",
      audience: "teacher",
      kind: "pdf",
      title: "New material: CNN architecture",
      created_at: at(0, 9, 20),
      read: false,
      teacher: TEACHER,
      course: COURSE,
      action: { type: "open_material", target_id: "cnn-architecture", label: "View PDF" },
    },
    {
      id: "n-cnn-audio",
      audience: "teacher",
      kind: "audio",
      title: "New audio: CNN lecture notes",
      created_at: at(0, 8, 45),
      read: false,
      teacher: TEACHER,
      course: COURSE,
      action: { type: "open_material", target_id: "cnn-lecture-audio", label: "Listen to notes" },
    },
    {
      id: "s-bayes",
      audience: "suggestion",
      kind: "revise",
      title: "Bayes Theorem",
      created_at: at(0, 9, 0),
      read: false,
      teacher: null,
      course: null,
      action: { type: "revise_topic", target_id: "bayes-theorem", label: "Revise" },
    },
    {
      id: "s-gradient-descent",
      audience: "suggestion",
      kind: "refresh",
      title: "Refresh gradient descent",
      created_at: at(-1, 18, 30),
      read: true,
      teacher: null,
      course: null,
      action: { type: "revise_topic", target_id: "gradient-descent", label: "Revise" },
    },
    {
      id: "s-flashcards",
      audience: "suggestion",
      kind: "flashcards",
      title: "Try a short flashcard session",
      created_at: at(-1, 16, 0),
      read: true,
      teacher: null,
      course: null,
      action: { type: "flashcards", target_id: null, label: "Start flashcards" },
    },
  ];
}
