"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut } from "lucide-react";

import ROUTES from "@/config/routes";
import { TEACHER_NAV } from "@/config/navigation";
import authService from "@/services/authService";
import { inter } from "@/lib/fonts";
import BrandMark from "@/components/ui/BrandMark";

function useActiveNav(nav) {
  const pathname = usePathname() || "";
  const base = (href) => href.split("?")[0];
  return nav.find((item) =>
    item.exact
      ? pathname === base(item.href)
      : pathname === base(item.href) ||
        pathname.startsWith(`${base(item.href)}/`) ||
        (item.activeOn ?? []).some((p) => p.test(pathname))
  )?.id;
}

/**
 * Layout for teacher (and admin) screens: desktop sidebar (with sign out),
 * mobile bottom tab bar (items without `mobile: false`).
 *
 * @param {Array} [nav] - navigation items (default: TEACHER_NAV)
 * @param {string} [roleLabel] - label under the logo (default: "Teacher")
 */
export default function TeacherShell({ children, nav = TEACHER_NAV, roleLabel = "Teacher" }) {
  const router = useRouter();
  const activeId = useActiveNav(nav);
  const mobileNav = nav.filter((item) => item.mobile !== false);

  const signOut = async () => {
    await authService.signOut();
    router.replace(ROUTES.afterSignOut);
  };

  return (
    <div className={`${inter.className} min-h-screen bg-curio-canvas text-curio-ink`}>
      <aside className="hidden lg:flex fixed inset-y-0 left-0 w-[248px] flex-col px-4 py-7 border-r border-[#E2E5F0] bg-curio-canvas">
        <div className="px-2">
          <BrandMark />
        </div>
        <p className="mt-1.5 px-2 text-[11px] font-bold uppercase tracking-wide text-curio-muted">{roleLabel}</p>
        <nav aria-label={roleLabel} className="mt-7 flex-1 flex flex-col gap-1">
          {nav.map(({ id, label, href, icon: Icon }) => {
            const active = id === activeId;
            return (
              <Link
                key={id}
                href={href}
                aria-current={active ? "page" : undefined}
                className={`group flex items-center gap-3 h-[44px] px-3.5 rounded-[12px] text-[14.5px] transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent ${
                  active ? "bg-white text-curio-primary font-semibold shadow-[0_1px_3px_rgba(27,29,74,0.08)]" : "text-curio-muted hover:bg-white/70 hover:text-curio-ink"
                }`}
              >
                <Icon className="w-[20px] h-[20px] transition-transform group-hover:scale-110" strokeWidth={active ? 2 : 1.7} aria-hidden="true" />
                {label}
              </Link>
            );
          })}
        </nav>
        <button
          type="button"
          onClick={signOut}
          className="flex items-center gap-3 h-[44px] px-3.5 rounded-[12px] text-[14.5px] text-[#D63A4A] font-semibold transition-colors hover:bg-[#FCEBEC] focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent"
        >
          <LogOut className="w-[20px] h-[20px]" strokeWidth={1.8} aria-hidden="true" />
          Log Out
        </button>
      </aside>

      <div className="lg:pl-[248px] pb-[88px] lg:pb-0">{children}</div>

      <nav
        aria-label={roleLabel}
        className="fixed bottom-0 inset-x-0 z-30 lg:hidden bg-white/95 backdrop-blur border-t border-[#E6E8F2] pb-[env(safe-area-inset-bottom)]"
      >
        <ul className="max-w-[640px] mx-auto grid h-[64px]" style={{ gridTemplateColumns: `repeat(${mobileNav.length}, minmax(0, 1fr))` }}>
          {mobileNav.map(({ id, label, href, icon: Icon }) => {
            const active = id === activeId;
            return (
              <li key={id}>
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`relative h-full flex flex-col items-center justify-center gap-1 text-[11px] transition-colors ${
                    active ? "text-curio-primary font-semibold" : "text-curio-muted hover:text-curio-ink"
                  }`}
                >
                  {active && <span className="absolute top-1.5 w-1 h-1 rounded-full bg-curio-primary" />}
                  <Icon className="w-[20px] h-[20px]" strokeWidth={active ? 2 : 1.7} aria-hidden="true" />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
