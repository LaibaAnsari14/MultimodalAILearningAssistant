import Link from "next/link";
import ROUTES from "@/config/routes";

/**
 * Navy card for the module in progress, with a "Continue <lesson>" button.
 * @param {string} courseId
 * @param {import("@/services/courseService").CourseDetail["currentModule"]} module
 */
export default function CurrentModuleCard({ courseId, module }) {
  return (
    <section className="rounded-[18px] bg-[#24287A] px-3.5 pt-3.5 pb-3 lg:px-6 lg:pt-6 lg:pb-5 text-white shadow-[0_14px_30px_-18px_rgba(36,40,122,0.8)] motion-safe:animate-fadeUp">
      <span className="inline-flex items-center h-[26px] lg:h-[30px] px-3 rounded-full bg-white text-curio-ink text-[12px] lg:text-[13px] font-semibold max-w-full truncate">
        {module.code}
      </span>

      <h2 className="mt-2.5 lg:mt-4 text-[17px] lg:text-[24px] font-bold tracking-tight">{module.title}</h2>

      <div
        className="mt-2.5 h-[7px] rounded-full bg-[#E5E7F0] overflow-hidden"
        role="progressbar"
        aria-label="Module progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={module.progressPercent}
      >
        <div
          className="h-full rounded-full bg-[#1593A6] transition-[width] duration-700 ease-out"
          style={{ width: `${module.progressPercent}%` }}
        />
      </div>

      {module.nextLesson && (
        <Link
          href={module.nextLesson.materialId ? ROUTES.material(module.nextLesson.materialId) : ROUTES.courseMaterials(courseId)}
          className="mt-3 lg:mt-5 h-[42px] lg:h-[48px] flex items-center justify-center rounded-[12px] bg-[#3A3FA8] text-[14px] lg:text-[15px] font-semibold
            transition-all duration-200 hover:bg-[#4A50BE] active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
        >
          Continue {module.nextLesson.title}
        </Link>
      )}
    </section>
  );
}
