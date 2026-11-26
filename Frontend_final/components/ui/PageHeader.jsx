"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import ROUTES from "@/config/routes";

/**
 * Page title row: optional back button, title (+ optional subtitle), optional right-side action.
 * Back goes back in history when possible, otherwise to `fallbackHref`.
 *
 * @param {string} title
 * @param {string} [subtitle]
 * @param {boolean} [showBack=true]
 * @param {React.ComponentType} [backIcon] - ArrowLeft (default) or ChevronLeft
 * @param {React.ReactNode} [action] - e.g. an edit IconButton
 */
export default function PageHeader({
  title,
  subtitle,
  showBack = true,
  backIcon: BackIcon = ArrowLeft,
  fallbackHref = ROUTES.home,
  action,
}) {
  const router = useRouter();

  const goBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) router.back();
    else router.push(fallbackHref);
  };

  return (
    <header className="flex items-center gap-3.5 motion-safe:animate-fadeIn">
      {showBack && (
        <button
          type="button"
          onClick={goBack}
          aria-label="Go back"
          className="group self-start w-[36px] h-[36px] lg:w-[40px] lg:h-[40px] rounded-[10px] bg-white flex items-center justify-center text-curio-ink flex-shrink-0 shadow-[0_1px_2px_rgba(27,29,74,0.06)]
            transition-all duration-200 hover:shadow-md active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent"
        >
          <BackIcon
            className="w-[20px] h-[20px] transition-transform duration-200 group-hover:-translate-x-0.5"
            strokeWidth={2}
            aria-hidden="true"
          />
        </button>
      )}
      <div className="flex-1 min-w-0">
        <h1 className="text-[20px] leading-[25px] lg:text-[24px] lg:leading-[30px] font-bold tracking-tight text-curio-ink">
          {title}
        </h1>
        {subtitle && <p className="mt-0.5 text-[11.5px] lg:text-[13px] text-curio-muted">{subtitle}</p>}
      </div>
      {action}
    </header>
  );
}
