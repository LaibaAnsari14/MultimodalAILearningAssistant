"use client";

import TeacherShell from "@/components/teacher/TeacherShell";
import useRequireAuth from "@/hooks/useRequireAuth";

/** Shared layout for every teacher route (/teacher/...). */
export default function TeacherLayout({ children }) {
  const allowed = useRequireAuth("teacher");
  if (!allowed) return <div className="min-h-screen bg-curio-canvas" />;
  return <TeacherShell>{children}</TeacherShell>;
}