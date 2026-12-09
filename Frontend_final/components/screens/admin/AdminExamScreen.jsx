"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { BookOpen, GraduationCap } from "lucide-react";

import ROUTES from "@/config/routes";
import adminService from "@/services/adminService";
import useAsyncData from "@/hooks/useAsyncData";

import Card from "@/components/ui/Card";
import ErrorState from "@/components/ui/ErrorState";
import SelectField from "@/components/form/SelectField";
import CoverageBoard from "@/components/exam/CoverageBoard";
import ExamToggle from "@/components/exam/ExamToggle";
import { AdminHeader, AdminPage, EmptyState, Skeleton } from "@/components/admin/AdminUI";

/** Admin screen: exam coverage — common topics (taught by every teacher) of any course in the active session. */
export default function AdminExamScreen() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const courseParam = params.get("course") ?? undefined;
  const [exam, setExam] = useState(undefined); // undefined -> the current exam period

  const fetchCoverage = useCallback(() => adminService.getExamCoverage(courseParam, exam), [courseParam, exam]);
  const { data, loading, error, reload } = useAsyncData(fetchCoverage);

  const changeCourse = (id) => router.replace(`${pathname}?course=${encodeURIComponent(id)}`, { scroll: false });

  const coverage = data?.coverage;

  return (
    <AdminPage>
      <AdminHeader title="Exam coverage" subtitle="Which topics every teacher of a course has taught, per exam" />

      {loading && !data ? (
        <Skeleton heights={[120, 110, 72, 72, 72]} />
      ) : error && !data ? (
        <ErrorState title="Couldn’t load exam coverage" message={error.message} onRetry={reload} />
      ) : !data.course ? (
        <EmptyState
          icon={BookOpen}
          title="No courses in the active session"
          message="Offer courses in the active session to see their exam coverage."
          action={
            <Link href={ROUTES.admin.courses} className="text-[13.5px] font-bold text-curio-accent hover:underline">
              Go to courses
            </Link>
          }
        />
      ) : (
        <>
          <Card className="mt-5 px-4 py-4 lg:px-5 space-y-3.5">
            <SelectField
              id="exam-course"
              label="Course"
              icon={GraduationCap}
              options={data.courses.map((c) => ({ value: c.id, label: `${c.code} · ${c.title}` }))}
              value={data.course.id}
              onChange={changeCourse}
              disabled={loading}
            />
            <ExamToggle value={coverage.exam} onChange={setExam} />
            <p className="text-[14px] text-curio-ink">
              <span className="font-bold">
                Weeks {coverage.fromWeek}–{coverage.toWeek}
              </span>
              <span className="text-curio-muted">
                {" "}
                · {coverage.examTopicsCount} exam {coverage.examTopicsCount === 1 ? "topic" : "topics"}
                {coverage.addedCount ? ` · ${coverage.addedCount} added` : ""}
                {coverage.removedCount ? ` · ${coverage.removedCount} removed` : ""}
                {coverage.custom && coverage.updatedBy ? ` · weeks set by ${coverage.updatedBy}` : ""}
              </span>
            </p>
          </Card>

          {error && (
            <p role="alert" className="mt-3 text-[12.5px] text-[#B42C3B]">
              Couldn’t refresh: {error.message}
            </p>
          )}

          <div className={`mt-4 transition-opacity ${loading ? "opacity-60 pointer-events-none" : ""}`} aria-busy={loading}>
            <CoverageBoard key={`${data.course.id}-${coverage.exam}`} coverage={coverage} showTeachers />
          </div>
        </>
      )}
    </AdminPage>
  );
}
