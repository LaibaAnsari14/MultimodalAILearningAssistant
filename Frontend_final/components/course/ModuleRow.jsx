import { CircleCheck, CirclePlay, Lock } from "lucide-react";
import ROUTES from "@/config/routes";
import { formatStartsIn } from "@/lib/format";
import ListRow from "@/components/ui/ListRow";

/** Visuals per module status (keys match the API `status`). */
const STATUS = {
  covered: { icon: CircleCheck, tone: "green" },
  current: { icon: CirclePlay, tone: "cyan" },
  locked: { icon: Lock, tone: "indigo" },
};

function subtitleFor(module) {
  if (module.status === "covered") return "Covered";
  if (module.status === "current") return `${module.lessonCount} lessons · Current module`;
  return module.startsAt ? formatStartsIn(module.startsAt) : "Coming soon";
}

/**
 * @param {string} courseId
 * @param {import("@/services/courseService").CourseModule} module
 */
export default function ModuleRow({ courseId, module }) {
  const { icon, tone } = STATUS[module.status] ?? STATUS.locked;

  return (
    <ListRow
      href={module.materialId ? ROUTES.material(module.materialId) : ROUTES.courseMaterials(courseId)}
      icon={icon}
      tone={tone}
      chevronTone={tone}
      title={module.code}
      subtitle={subtitleFor(module)}
      highlighted={module.status === "current"}
      aria-current={module.status === "current" ? "step" : undefined}
      titleClassName="text-[13.5px] lg:text-[14.5px] font-semibold text-curio-ink"
    />
  );
}
