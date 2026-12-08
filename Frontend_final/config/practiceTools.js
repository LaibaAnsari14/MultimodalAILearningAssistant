/** "Generate" tools on the Practice screen + icons per history item kind. */

import { FileText, GraduationCap, Layers, ListChecks } from "lucide-react";
import ROUTES from "./routes";

export const PRACTICE_TOOLS = [
  {
    id: "summary",
    title: "Generate Summary",
    description: "Turn notes into clear key takeaways.",
    href: ROUTES.summary(),
    icon: FileText,
  },
  {
    id: "quiz",
    title: "Generate Quiz",
    description: "Test understanding with practice questions.",
    href: ROUTES.quiz(),
    icon: ListChecks,
  },
  {
    id: "flashcards",
    title: "Generate Flashcards",
    description: "Remember key concepts with quick revision cards.",
    href: ROUTES.flashcards(),
    icon: Layers,
  },
  {
    id: "exam-prep",
    title: "Exam Preparation",
    description: "Mid-term or final prep from topics all your teachers covered.",
    href: ROUTES.examPrep(),
    icon: GraduationCap,
  },
];

export const PRACTICE_KIND = {
  summary: { icon: FileText, label: "Saved summary" },
  quiz: { icon: ListChecks, label: "Quiz attempt" },
  flashcards: { icon: Layers, label: "Flashcard set" },
  exam_summary: { icon: GraduationCap, label: "Exam summary" },
};
