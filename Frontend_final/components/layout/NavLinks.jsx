"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MAIN_NAV } from "@/config/navigation";

export function useActiveNavId() {
  const pathname = usePathname() || "";
  const match = MAIN_NAV.find(
    (item) =>
      pathname === item.href ||
      pathname.startsWith(`${item.href}/`) ||
      (item.activeOn ?? []).some((pattern) => pattern.test(pathname))
  );
  return match?.id;
}

/** Vertical nav list used by the desktop sidebar and the mobile drawer. */
export function SidebarNavLinks({ onNavigate }) {
  const activeId = useActiveNavId();

  return (
    <nav aria-label="Main" className="flex flex-col gap-1">
      {MAIN_NAV.map(({ id, label, href, icon: Icon }) => {
        const active = id === activeId;
        return (
          <Link
            key={id}
            href={href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={`group flex items-center gap-3 h-[44px] px-3.5 rounded-[12px] text-[14.5px] transition-all duration-200
              focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent ${
                active
                  ? "bg-white text-curio-primary font-semibold shadow-[0_1px_3px_rgba(27,29,74,0.08)]"
                  : "text-curio-muted hover:bg-white/70 hover:text-curio-ink"
              }`}
          >
            <Icon
              className="w-[20px] h-[20px] transition-transform duration-200 group-hover:scale-110"
              strokeWidth={active ? 2 : 1.7}
              aria-hidden="true"
            />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Bottom tab bar (mobile / tablet). */
export function BottomNavLinks() {
  const activeId = useActiveNavId();

  return (
    <nav
      aria-label="Main"
      className="fixed bottom-0 inset-x-0 z-30 lg:hidden bg-white/95 backdrop-blur border-t border-[#E6E8F2] pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="max-w-[640px] mx-auto grid grid-cols-5 h-[64px]">
        {MAIN_NAV.map(({ id, label, href, icon: Icon }) => {
          const active = id === activeId;
          return (
            <li key={id}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`h-full flex flex-col items-center justify-center gap-1 text-[11px] transition-colors
                  focus:outline-none focus-visible:bg-curio-canvas ${
                    active ? "text-curio-primary font-semibold" : "text-curio-muted hover:text-curio-ink"
                  }`}
              >
                <Icon className="w-[20px] h-[20px]" strokeWidth={active ? 2 : 1.7} aria-hidden="true" />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
