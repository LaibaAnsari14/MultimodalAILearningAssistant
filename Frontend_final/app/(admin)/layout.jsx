"use client";

import TeacherShell from "@/components/teacher/TeacherShell";
import useRequireAuth from "@/hooks/useRequireAuth";
import { ADMIN_NAV } from "@/config/navigation";

/** Shared layout for every admin route (/admin/...): same shell as the teacher side. */
export default function AdminLayout({ children }) {
  const allowed = useRequireAuth("admin");
  if (!allowed) return <div className="min-h-screen bg-curio-canvas" />;
  return (
    <TeacherShell nav={ADMIN_NAV} roleLabel="Admin">
      {children}
    </TeacherShell>
  );
}
