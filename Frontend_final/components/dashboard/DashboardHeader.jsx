"use client";

import { Bell, Menu } from "lucide-react";
import ROUTES from "@/config/routes";
import Avatar from "@/components/ui/Avatar";
import IconButton from "@/components/ui/IconButton";
import { useAppShell } from "@/components/layout/AppShellContext";
import SearchBar from "./SearchBar";

/**
 * Greeting row. Mobile: menu · avatar · greeting · bell, search below.
 * Desktop: menu · avatar · greeting left, search + bell right.
 *
 * @param {{fullName: string, firstName: string, avatarUrl: string|null}} student
 * @param {number} unreadNotifications
 */
export default function DashboardHeader({ student, unreadNotifications = 0 }) {
  const { openMenu } = useAppShell();

  return (
    <header className="motion-safe:animate-fadeIn">
      <div className="flex items-start gap-3 lg:items-center">
        <IconButton icon={Menu} label="Open menu" onClick={openMenu} className="mt-0.5 lg:mt-0" />

        <Avatar name={student.fullName} src={student.avatarUrl} className="w-[44px] h-[44px] lg:w-[52px] lg:h-[52px] text-[15px] lg:text-[17px]" />

        <div className="flex-1 min-w-0">
          <p className="text-[12.5px] lg:text-[13.5px] text-curio-muted truncate">Welcome, {student.firstName}</p>
          <h1 className="text-[19px] leading-[23px] lg:text-[26px] lg:leading-[32px] font-bold tracking-tight text-curio-ink">
            Ready to make progress?
          </h1>
        </div>

        <div className="hidden lg:block w-[380px] xl:w-[440px]">
          <SearchBar />
        </div>

        <IconButton
          icon={Bell}
          label={unreadNotifications > 0 ? `Notifications (${unreadNotifications} unread)` : "Notifications"}
          href={ROUTES.notifications}
          dot={unreadNotifications > 0}
          className="mt-0.5 lg:mt-0"
        />
      </div>

      <div className="mt-4 lg:hidden">
        <SearchBar />
      </div>
    </header>
  );
}
