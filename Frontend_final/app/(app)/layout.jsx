"use client";

import AppShell from "@/components/layout/AppShell";
import useRequireAuth from "@/hooks/useRequireAuth";

/** Shared layout for every signed-in student route (home, materials, tutor, ...). */
export default function SignedInLayout({ children }) {
  const allowed = useRequireAuth("student");
  if (!allowed) return <div className="min-h-screen bg-curio-canvas" />;
  return <AppShell>{children}</AppShell>;
}
