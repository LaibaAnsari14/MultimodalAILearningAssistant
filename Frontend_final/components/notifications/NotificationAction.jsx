import Link from "next/link";
import { ArrowRight } from "lucide-react";

/** "View PDF →" style action link. Calls onActivate (mark read) before navigating. */
export default function NotificationAction({ action, onActivate, className = "" }) {
  return (
    <Link
      href={action.href}
      onClick={onActivate}
      className={`group inline-flex items-center gap-1.5 font-bold text-curio-accent rounded transition-colors hover:text-curio-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent ${className}`}
    >
      {action.label}
      <ArrowRight
        className="w-[15px] h-[15px] transition-transform duration-200 group-hover:translate-x-1"
        strokeWidth={2.2}
        aria-hidden="true"
      />
    </Link>
  );
}
