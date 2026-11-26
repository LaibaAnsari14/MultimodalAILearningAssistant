/** MOCK ONLY — stands in for GET /students/me (backend snake_case shape). */

export const MOCK_COURSES = [
  { id: "nlp", code: "CAI-362", title: "Natural Language Processing", short_title: null, abbreviation: "NLP" },
  {
    id: "anndl",
    code: "CAI-361",
    title: "Artificial Neural Networks and Deep Learning",
    short_title: "Artificial Neural Networks",
    abbreviation: "ANN&DL",
  },
  { id: "os", code: "CS-421", title: "Operating Systems", short_title: null, abbreviation: "OS" },
  { id: "ap", code: "PHY-101", title: "Applied Physics", short_title: null, abbreviation: "AP" },
  {
    id: "hcicg",
    code: "CS-433",
    title: "Human Computer Interaction & Computer Graphics",
    short_title: "HCI & Computer Graphics",
    abbreviation: "HCI&CG",
  },
];

export function buildMockProfile() {
  return {
    id: "2023-arid-1259",
    full_name: "Amna Rashid",
    arid_number: "2023-ARID-1259",
    avatar_url: null,
    program: "BS Artificial Intelligence",
    semester: 5,
    stats: { courses_count: MOCK_COURSES.length, study_time_minutes: 86 * 60, streak_days: 12 },
    courses: MOCK_COURSES,
  };
}
