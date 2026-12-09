"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

import ROUTES from "@/config/routes";
import { HIDE_BOTTOM_NAV_ON } from "@/config/navigation";
import authService from "@/services/authService";
import profileService from "@/services/profileService";
import { AVATAR_CHANGED_EVENT } from "@/services/avatarService";
import useAsyncData from "@/hooks/useAsyncData";
import { inter } from "@/lib/fonts";
import BrandMark from "@/components/ui/BrandMark";
import { AppShellContext } from "./AppShellContext";
import NavigationDrawer from "./NavigationDrawer";
import { BottomNavLinks, SidebarNavLinks } from "./NavLinks";

const fetchProfile = () => profileService.getProfile();

/**
 * Layout for all signed-in screens.
 * - Desktop (lg+): fixed left sidebar with the main sections
 * - Mobile/tablet: bottom tab bar, except on focus screens listed in
 *   HIDE_BOTTOM_NAV_ON (Notifications, Search)
 * - Side menu drawer on every size, opened via useAppShell().openMenu
 */
export default function AppShell({ children }) {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const { data: profile, reload: reloadProfile } = useAsyncData(fetchProfile);
  useEffect(() => {
    window.addEventListener(AVATAR_CHANGED_EVENT, reloadProfile);
    return () => window.removeEventListener(AVATAR_CHANGED_EVENT, reloadProfile);
  }, [reloadProfile]);
  const pathname = usePathname() || "";
  const showBottomNav = !HIDE_BOTTOM_NAV_ON.some((p) => pathname === p || pathname.startsWith(`${p}/`));

  const openMenu = useCallback(() => setMenuOpen(true), []);
  const closeMenu = useCallback(() => setMenuOpen(false), []);

  const signOut = async () => {
    setMenuOpen(false);
    await authService.signOut();
    router.replace(ROUTES.afterSignOut);
  };

  return (
    <AppShellContext.Provider value={{ openMenu, profile, signOut }}>
      <div className={`${inter.className} min-h-screen bg-curio-canvas text-curio-ink`}>
        <aside className="hidden lg:flex fixed inset-y-0 left-0 w-[248px] flex-col px-4 py-7 border-r border-[#E2E5F0] bg-curio-canvas">
          <div className="px-2">
            <BrandMark />
          </div>
          <div className="mt-8">
            <SidebarNavLinks />
          </div>
        </aside>

        <NavigationDrawer open={menuOpen} onClose={closeMenu} profile={profile} onSignOut={signOut} />

        <div className={`lg:pl-[248px] ${showBottomNav ? "pb-[88px] lg:pb-0" : ""}`}>{children}</div>

        {showBottomNav && <BottomNavLinks />}
      </div>
    </AppShellContext.Provider>
  );
}
