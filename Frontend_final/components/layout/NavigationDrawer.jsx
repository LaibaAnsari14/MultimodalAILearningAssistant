"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, LogOut, X } from "lucide-react";

import ROUTES from "@/config/routes";
import { DRAWER_PRIMARY, DRAWER_SECONDARY } from "@/config/navigation";
import Avatar from "@/components/ui/Avatar";

const ITEM =
  "group w-full flex items-center gap-3 h-[42px] lg:h-[44px] px-2.5 rounded-[10px] text-[14px] lg:text-[14.5px] transition-colors duration-200 " +
  "focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent";
const ITEM_IDLE = "text-curio-ink hover:bg-curio-canvas";
const ITEM_ACTIVE = "bg-[#E6E7F9] text-curio-primary font-semibold";

function isActive(pathname, href) {
  return Boolean(href) && (pathname === href || pathname.startsWith(`${href}/`));
}

/**
 * Slide-in side menu: student identity, primary links (with expandable
 * Courses), account links, and Log Out.
 *
 * @param {boolean} open
 * @param {() => void} onClose
 * @param {import("@/services/profileService").Profile|null} profile
 * @param {() => void} onSignOut
 */
export default function NavigationDrawer({ open, onClose, profile, onSignOut }) {
  const pathname = usePathname() || "";
  const [coursesOpen, setCoursesOpen] = useState(false);
  const closeRef = useRef(null);

  // Auto-expand Courses when the user is viewing a course.
  useEffect(() => {
    if (open && pathname.startsWith("/courses/")) setCoursesOpen(true);
  }, [open, pathname]);

  useEffect(() => {
    if (!open) return undefined;
    closeRef.current?.focus();
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  const courses = profile?.courses ?? [];

  const renderItem = (item) => {
    const Icon = item.icon;

    if (item.expandable === "courses") {
      const anyCourseActive = courses.some((c) => isActive(pathname, ROUTES.course(c.id)));
      return (
        <li key={item.id}>
          <button
            type="button"
            onClick={() => setCoursesOpen((o) => !o)}
            aria-expanded={coursesOpen}
            className={`${ITEM} ${coursesOpen || anyCourseActive ? ITEM_ACTIVE : ITEM_IDLE}`}
          >
            <Icon className="w-[19px] h-[19px]" strokeWidth={1.7} aria-hidden="true" />
            <span className="flex-1 text-left">{item.label}</span>
            <ChevronDown
              className={`w-[17px] h-[17px] text-curio-accent transition-transform duration-200 ${coursesOpen ? "rotate-180" : ""}`}
              strokeWidth={2.2}
              aria-hidden="true"
            />
          </button>
          <div
            className={`grid transition-all duration-300 ease-out ${coursesOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}
          >
            <ul className="overflow-hidden pl-[40px] pt-1.5 space-y-0.5">
              {courses.length === 0 ? (
                <li className="px-2 py-2 text-[12px] text-curio-muted">No courses yet</li>
              ) : (
                courses.map((c) => {
                  const href = ROUTES.course(c.id);
                  const active = isActive(pathname, href);
                  return (
                    <li key={c.id}>
                      <Link
                        href={href}
                        onClick={onClose}
                        aria-current={active ? "page" : undefined}
                        className={`block px-2 py-[7px] rounded-[8px] text-[11.5px] lg:text-[12.5px] leading-[15px] lg:leading-[17px] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent ${
                          active
                            ? "bg-[#E6E7F9] text-curio-primary font-bold"
                            : "text-curio-ink/80 hover:bg-curio-canvas hover:text-curio-ink"
                        }`}
                      >
                        {c.title}
                        {c.abbreviation && ` (${c.abbreviation})`}
                      </Link>
                    </li>
                  );
                })
              )}
            </ul>
          </div>
        </li>
      );
    }

    const active = isActive(pathname, item.href);
    return (
      <li key={item.id}>
        <Link
          href={item.href}
          onClick={onClose}
          aria-current={active ? "page" : undefined}
          className={`${ITEM} ${active ? ITEM_ACTIVE : ITEM_IDLE}`}
        >
          <Icon className="w-[19px] h-[19px]" strokeWidth={active ? 2 : 1.7} aria-hidden="true" />
          {item.label}
        </Link>
      </li>
    );
  };

  return (
    <div
      className={`fixed inset-0 z-50 transition-opacity duration-300 ${open ? "opacity-100" : "opacity-0 pointer-events-none"}`}
      aria-hidden={!open}
    >
      <div className="absolute inset-0 bg-[#1B1D4A]/35" onClick={onClose} />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        className={`absolute inset-y-0 left-0 w-[305px] max-w-[85vw] bg-white flex flex-col px-[18px] pt-8 pb-6 shadow-2xl transition-transform duration-300 ease-out ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Identity */}
        <div className="flex items-center gap-3 px-0.5">
          <Avatar
            name={profile?.fullName ?? ""}
            src={profile?.avatarUrl}
            className="w-[50px] h-[50px] text-[16px]"
          />
          <div className="flex-1 min-w-0">
            <p className="text-[16px] font-bold text-curio-ink truncate">{profile?.fullName ?? " "}</p>
            <p className="text-[11.5px] text-curio-muted truncate">{profile?.aridNumber ?? " "}</p>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="w-9 h-9 -mr-1 rounded-[10px] flex items-center justify-center text-curio-muted transition-colors hover:bg-curio-canvas hover:text-curio-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent"
          >
            <X className="w-[19px] h-[19px]" strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        <nav aria-label="Menu" className="mt-7 flex-1 overflow-y-auto">
          <ul className="space-y-1">{DRAWER_PRIMARY.map(renderItem)}</ul>
          <hr className="my-4 border-[#E6E8F2]" />
          <ul className="space-y-1">{DRAWER_SECONDARY.map(renderItem)}</ul>
          <button
            type="button"
            onClick={onSignOut}
            className={`${ITEM} mt-3 text-[#D63A4A] font-semibold hover:bg-[#FCEBEC]`}
          >
            <LogOut className="w-[19px] h-[19px]" strokeWidth={1.9} aria-hidden="true" />
            Log Out
          </button>
        </nav>
      </aside>
    </div>
  );
}
