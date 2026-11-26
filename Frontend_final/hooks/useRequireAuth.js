"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import ROUTES from "@/config/routes";
import authService from "@/services/authService";

/**
 * Client-side guard for signed-in pages.
 * - No session -> sign-in.
 * - Wrong role (e.g. a teacher opening a student page) -> that user's own home.
 * Returns `true` once access is confirmed.
 *
 * @param {"student"|"teacher"} [role] - required role (omit for any signed-in user)
 */
export default function useRequireAuth(role) {
  const router = useRouter();
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    if (!authService.isAuthenticated()) {
      router.replace(ROUTES.signIn);
      return;
    }
    const userRole = authService.getRole() ?? "student";
    if (role && userRole !== role) {
      router.replace(ROUTES.homeFor(userRole));
      return;
    }
    setAllowed(true);
  }, [router, role]);

  return allowed;
}
