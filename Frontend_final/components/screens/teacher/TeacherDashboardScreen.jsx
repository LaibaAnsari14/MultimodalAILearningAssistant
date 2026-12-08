"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronRight, ShieldCheck } from "lucide-react";

import ROUTES from "@/config/routes";
import teacherService from "@/services/teacherService";
import useAsyncData from "@/hooks/useAsyncData";

import Card from "@/components/ui/Card";
import FilterInput from "@/components/ui/FilterInput";
import ErrorState from "@/components/ui/ErrorState";
import TeacherTopBar from "@/components/teacher/TeacherTopBar";

const fetchDashboard = () => teacherService.getDashboard();

/** "A: 75% • B: 70% taught" or "60% syllabus taught" */
function taughtLabel(sections) {
  if (sections.length === 1) return `${sections[0].taughtPercent}% syllabus taught`;
  return `${sections.map((s) => `${s.section}: ${s.taughtPercent}%`).join(" • ")} taught`;
}

/**
 * Teacher screen 01: Dashboard — assigned courses with per-section syllabus progress.
 * Desktop: course cards in two columns.
 */
export default function TeacherDashboardScreen() {
  const { data, loading, error, reload } = useAsyncData(fetchDashboard);
  const [filter, setFilter] = useState("");

  const courses = useMemo(() => {
    const term = filter.trim().toLowerCase();
    return (data?.courses ?? []).filter((c) => !term || `${c.code} ${c.name} ${c.abbreviation}`.toLowerCase().includes(term));
  }, [data, filter]);

  const firstName = data?.teacher.name.replace(/^(dr|prof|mr|ms|mrs)\.?\s+/i, "").split(" ")[0];
  const title = data?.teacher.name.match(/^(dr|prof)\.?\s/i) ? `${data.teacher.name.split(" ")[0]} ${firstName}` : firstName;

  return (
    <div className="max-w-[1000px] mx-auto px-5 md:px-8 pt-5 lg:pt-9 pb-10">
      <TeacherTopBar title="CurioCortex" unread={data?.unreadNotifications ?? 0} />

      {loading && !data ? (
        <div className="mt-6 space-y-3" aria-busy="true">
          <div className="h-8 w-2/3 rounded-[10px] bg-[#E1E4F0] animate-pulse" />
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-[130px] rounded-[16px] bg-[#E1E4F0] animate-pulse" />
          ))}
        </div>
      ) : error && !data ? (
        <ErrorState title="Couldn’t load your dashboard" message={error.message} onRetry={reload} />
      ) : (
        <>
          <h2 className="mt-4 text-[24px] lg:text-[28px] font-bold tracking-tight text-curio-ink motion-safe:animate-fadeUp">
            Welcome, {title}
          </h2>

          <div className="mt-3 flex items-center justify-between gap-3">
            <h3 className="text-[17px] lg:text-[19px] font-bold text-curio-ink">Current semester</h3>
            {data.term && (
              <span className="px-2.5 py-1 rounded-full bg-[#E2E4F7] text-curio-accent text-[11px] font-semibold">{data.term}</span>
            )}
          </div>
          <p className="text-[11.5px] lg:text-[12.5px] text-curio-muted">
            {data.coursesCount} assigned {data.coursesCount === 1 ? "course" : "courses"} · {data.materialsCount} learning materials
          </p>

          {data.pendingReviews > 0 && (
            <Link
              href={ROUTES.teacher.materials("requests")}
              className="mt-3 flex items-center gap-2.5 rounded-[12px] bg-[#FCEFD8] px-3.5 py-2.5 text-[13px] text-curio-ink transition-colors hover:bg-[#F9E6C4]"
            >
              <ShieldCheck className="w-4 h-4 text-[#B7791F]" aria-hidden="true" />
              {data.pendingReviews} student {data.pendingReviews === 1 ? "upload is" : "uploads are"} waiting for your review
              <ChevronRight className="ml-auto w-4 h-4 text-[#B7791F]" aria-hidden="true" />
            </Link>
          )}


          <FilterInput className="mt-4" value={filter} onChange={setFilter} placeholder="Search course title or code" />

          <h3 className="mt-6 text-[19px] lg:text-[21px] font-bold text-curio-ink">Assigned courses</h3>
          <p className="text-[15px] text-curio-ink">
            {data.coursesCount} {data.coursesCount === 1 ? "course" : "courses"} • {data.allocationsCount}{" "}
            {data.allocationsCount === 1 ? "allocation" : "allocations"}
          </p>

          {courses.length === 0 ? (
            <p className="mt-6 text-[13.5px] text-curio-muted">{filter ? `No courses match “${filter}”.` : "No courses are allocated to you yet."}</p>
          ) : (
            <div className="mt-3 grid gap-3 lg:gap-4 lg:grid-cols-2">
              {courses.map((c, i) => (
                <Card
                  key={c.offeredId}
                  className="group relative px-4 py-5 lg:px-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md motion-safe:animate-fadeUp"
                  style={{ animationDelay: `${i * 60}ms` }}
                >
                  <Link
                    href={ROUTES.teacher.tracker(c.sections[0]?.allocationId)}
                    className="absolute inset-0 rounded-[16px] focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent"
                    aria-label={`Open topic tracker for ${c.name}`}
                  />
                  <div className="flex items-center gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="text-[14px] lg:text-[15px] font-bold text-curio-ink">
                        {c.code} • {c.abbreviation}
                      </p>
                      <p className="text-[15px] lg:text-[16px] font-bold text-curio-ink">{c.name}</p>
                      <p className="mt-1 text-[12.5px] lg:text-[13px] text-curio-muted">
                        Semester {c.semester}:{" "}
                        {c.sections.map((s, j) => (
                          <span key={s.allocationId}>
                            {j > 0 && <span className="mx-1.5 text-curio-dot">|</span>}
                            <Link
                              href={ROUTES.teacher.tracker(s.allocationId)}
                              className="relative z-10 text-curio-accent hover:underline underline-offset-2"
                            >
                              Section {s.section}
                            </Link>
                          </span>
                        ))}
                      </p>
                      <span className="mt-2 inline-block px-2 py-0.5 rounded-[6px] bg-[#E1E3FA] text-curio-primary text-[11.5px] font-semibold">
                        {taughtLabel(c.sections)}
                      </span>
                    </div>
                    <ChevronRight className="w-[18px] h-[18px] text-curio-ink/60 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                  </div>
                </Card>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
