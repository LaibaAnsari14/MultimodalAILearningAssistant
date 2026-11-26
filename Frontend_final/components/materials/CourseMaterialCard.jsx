import Link from "next/link";
import { BookOpen, Brain, ChevronRight, CodeXml, Languages, Monitor } from "lucide-react";
import ROUTES from "@/config/routes";

/** Course icon keys from the API -> lucide icons. */
const COURSE_ICONS = { brain: Brain, language: Languages, code: CodeXml, monitor: Monitor, book: BookOpen };

/**
 * Course card on the Materials screen.
 * @param {import("@/services/materialsService").MaterialCourse} course
 */
export default function CourseMaterialCard({ course, style }) {
  const Icon = COURSE_ICONS[course.icon] ?? BookOpen;
  const highlighted = course.lastOpened;

  return (
    <Link
      href={ROUTES.courseMaterials(course.id)}
      style={style}
      className={`group flex items-center gap-3.5 lg:gap-4 px-3.5 py-4 lg:px-5 lg:py-5 rounded-[16px] border transition-all duration-200
        hover:-translate-y-0.5 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent motion-safe:animate-fadeUp ${
          highlighted
            ? "bg-[#E6E7F9] border-[#CFD2F3]"
            : "bg-white border-[#E6E8F2] shadow-[0_1px_2px_rgba(27,29,74,0.04)]"
        }`}
    >
      <span
        className={`w-[46px] h-[46px] lg:w-[52px] lg:h-[52px] rounded-[12px] flex items-center justify-center flex-shrink-0 text-curio-accent ${
          highlighted ? "bg-[#D5D8F5]" : "bg-[#E6E7F3]"
        }`}
      >
        <Icon className="w-[22px] h-[22px]" strokeWidth={1.7} aria-hidden="true" />
      </span>

      <span className="flex-1 min-w-0">
        <span className="block text-[17px] lg:text-[18px] font-bold text-curio-ink">{course.abbreviation}</span>
        <span className="block mt-0.5 text-[12px] lg:text-[13px] text-curio-muted">{course.title}</span>
        <span className="block mt-1 text-[10.5px] lg:text-[11.5px] text-curio-muted">{course.teacherName}</span>
        <span className="block mt-1 text-[11px] lg:text-[12px] font-bold text-curio-accent">
          {course.materialCount} {course.materialCount === 1 ? "material" : "materials"}
        </span>
      </span>

      <ChevronRight
        className="w-[18px] h-[18px] text-curio-ink/60 flex-shrink-0 transition-transform duration-200 group-hover:translate-x-0.5"
        strokeWidth={2}
        aria-hidden="true"
      />
    </Link>
  );
}
