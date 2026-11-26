/**
 * MOCK ONLY — stands in for the /students/me/materials/* endpoints
 * (backend snake_case shape, see config/api.js).
 */

export const MOCK_TERM = "Fall 2026";

export const MOCK_MATERIAL_COURSES = [
  {
    id: "anndl",
    abbreviation: "ANN & DL",
    title: "Artificial Neural Networks & Deep Learning",
    teacher_name: "Dr. Ayesha Khan",
    material_count: 24,
    icon: "brain",
    last_opened: true,
  },
  {
    id: "nlp",
    abbreviation: "NLP",
    title: "Natural Language Processing",
    teacher_name: "Dr. Omar Ali",
    material_count: 18,
    icon: "language",
    last_opened: false,
  },
  {
    id: "ap",
    abbreviation: "AP",
    title: "Advanced Programming",
    teacher_name: "Prof. Sara Ahmed",
    material_count: 16,
    icon: "code",
    last_opened: false,
  },
  {
    id: "hcicg",
    abbreviation: "HCI & CG",
    title: "Human–Computer Interaction & Computer Graphics",
    teacher_name: "Dr. Bilal Hassan",
    material_count: 21,
    icon: "monitor",
    last_opened: false,
  },
];

const date = (month, day) => new Date(new Date().getFullYear(), month - 1, day, 10).toISOString();

/** Seed items per scope. Larger "total" values simulate server-side pagination. */
export function buildMockMaterialItems(courseId) {
  const course = MOCK_MATERIAL_COURSES.find((c) => c.id === courseId);
  const teacher = { name: course?.teacher_name ?? "Course teacher", role: "teacher" };
  const student = { name: "Laiba Javaid", role: "student" };
  const me = { name: "Me", role: "me" };
  const prefix = (course?.abbreviation ?? "COURSE").replace(/\s/g, "");

  const teacherItems = [
    { id: `${courseId}-t1`, title: `${prefix}-Wk-5-Lec-9-10-CNN`, type: "pdf", uploader: teacher, page_count: 32, uploaded_at: date(10, 5) },
    { id: `${courseId}-t2`, title: "CNN architecture diagrams", type: "images", uploader: teacher, file_count: 6, uploaded_at: date(10, 3) },
    { id: `${courseId}-t3`, title: "Gradient descent derivation", type: "handwritten", uploader: teacher, uploaded_at: date(10, 2) },
    { id: `${courseId}-t4`, title: `${prefix}-Wk-4-Lec-7-8-Backpropagation`, type: "pdf", uploader: teacher, page_count: 28, uploaded_at: date(9, 28) },
    { id: `${courseId}-t5`, title: "Activation functions cheat sheet", type: "pdf", uploader: teacher, page_count: 4, uploaded_at: date(9, 24) },
    { id: `${courseId}-t6`, title: "Lecture 6 recording", type: "audio", uploader: teacher, duration_seconds: 48 * 60 + 12, uploaded_at: date(9, 21) },
    { id: `${courseId}-t7`, title: `${prefix}-Wk-3-Lec-5-6-MLP`, type: "pdf", uploader: teacher, page_count: 30, uploaded_at: date(9, 17) },
  ];

  // Pad with older lecture files so the total matches the course's material_count.
  const total = course?.material_count ?? teacherItems.length;
  for (let n = teacherItems.length; n < total; n++) {
    teacherItems.push({
      id: `${courseId}-t${n + 1}`,
      title: `${prefix} reading ${total - n}`,
      type: "pdf",
      uploader: teacher,
      page_count: 6 + (n % 9),
      uploaded_at: date(9, Math.max(1, 16 - (n - 7))),
    });
  }

  const studentItems = [
    { id: `${courseId}-s1`, title: "Handwritten notes Before Mids", type: "pdf", uploader: student, page_count: 32, uploaded_at: date(10, 5) },
    { id: `${courseId}-s2`, title: "CNN explained", type: "audio", uploader: student, duration_seconds: 10 * 60 + 42, uploaded_at: date(10, 4) },
  ];

  const myItems = [
    { id: `${courseId}-m1`, title: "Neural network foundations", type: "pdf", uploader: me, page_count: 12, uploaded_at: date(10, 2) },
    { id: `${courseId}-m2`, title: "CNN architecture diagrams", type: "images", uploader: me, file_count: 2, uploaded_at: date(10, 3) },
    { id: `${courseId}-m3`, title: "Gradient descent derivation", type: "handwritten", uploader: me, uploaded_at: date(10, 2) },
  ];

  return {
    teacher: { items: teacherItems, total: teacherItems.length },
    student: { items: studentItems, total: studentItems.length },
    mine: { items: myItems, total: myItems.length },
  };
}
