import { Bell, GraduationCap } from "lucide-react";
import ROUTES from "@/config/routes";
import IconButton from "@/components/ui/IconButton";

/**
 * Teacher top bar: graduation-cap mark + title, notification bell on the right.
 * @param {string} title
 * @param {number} [unread] - shows a dot on the bell when > 0
 */
export default function TeacherTopBar({ title, unread = 0, titleClassName = "text-curio-primary" }) {
  return (
    <header className="flex items-center gap-2.5 motion-safe:animate-fadeIn">
      <GraduationCap className="w-[24px] h-[24px] text-curio-primary" strokeWidth={1.8} aria-hidden="true" />
      <h1 className={`flex-1 text-[20px] lg:text-[22px] font-bold tracking-tight ${titleClassName}`}>{title}</h1>
      <IconButton
        icon={Bell}
        href={ROUTES.teacher.notifications}
        label={unread > 0 ? `Notifications (${unread} unread)` : "Notifications"}
        dot={unread > 0}
        className="!border-0 !bg-transparent hover:!bg-white"
      />
    </header>
  );
}
