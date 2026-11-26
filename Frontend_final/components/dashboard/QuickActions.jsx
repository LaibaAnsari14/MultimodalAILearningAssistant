import Link from "next/link";
import { QUICK_ACTIONS } from "@/config/navigation";
import { tone } from "@/lib/tones";

/**
 * Row of icon shortcuts (dashboard: Upload/Summary/Quiz/Flashcards,
 * course: Ask AI/Summary/Quiz/Flashcards).
 *
 * @param {{id: string, label: string, href: string, icon: React.ComponentType, tone: string}[]} [actions]
 * @param {boolean} [bordered] - outlined tiles (course screen style)
 */
export default function QuickActions({ actions = QUICK_ACTIONS, bordered = false, label = "Quick actions" }) {
  return (
    <nav aria-label={label} className="grid grid-cols-4 gap-2">
      {actions.map(({ id, label: text, href, icon: Icon, tone: toneName }) => (
        <Link
          key={id}
          href={href}
          className="group flex flex-col items-center gap-2 py-1 rounded-[12px] focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent"
        >
          <span
            className={`w-[42px] h-[42px] lg:w-[52px] lg:h-[52px] rounded-[12px] lg:rounded-[14px] flex items-center justify-center transition-all duration-200 group-hover:-translate-y-0.5 group-hover:shadow-md ${
              tone(toneName).tile
            } ${bordered ? "shadow-[inset_0_0_0_1px_color-mix(in_srgb,currentColor_35%,transparent)]" : ""}`}
          >
            <Icon className="w-[20px] h-[20px] lg:w-[22px] lg:h-[22px]" strokeWidth={1.7} aria-hidden="true" />
          </span>
          <span className="text-[10.5px] lg:text-[12px] font-semibold text-curio-ink">{text}</span>
        </Link>
      ))}
    </nav>
  );
}
