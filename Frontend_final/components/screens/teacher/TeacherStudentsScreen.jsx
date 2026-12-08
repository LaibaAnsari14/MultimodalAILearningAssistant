"use client";

import { useCallback, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Users } from "lucide-react";

import teacherService from "@/services/teacherService";
import useAsyncData from "@/hooks/useAsyncData";

import Card from "@/components/ui/Card";
import Avatar from "@/components/ui/Avatar";
import FilterInput from "@/components/ui/FilterInput";
import ErrorState from "@/components/ui/ErrorState";
import SelectField from "@/components/form/SelectField";
import TeacherTopBar from "@/components/teacher/TeacherTopBar";

function scoreTone(p) {
  if (p == null) return "bg-[#ECEDF3] text-curio-muted";
  if (p >= 75) return "bg-[#DDF5EC] text-[#11845B]";
  if (p >= 50) return "bg-[#FCEFD8] text-[#A0650B]";
  return "bg-[#FCEBEC] text-[#D63A4A]";
}

function lastSeen(iso) {
  if (!iso) return "Not active yet";
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
  if (days <= 0) return "Active today";
  if (days === 1) return "Active yesterday";
  return `Active ${days} days ago`;
}

/**
 * Teacher screen: Students — roster of one section with each student's quiz
 * average in the course, quizzes taken, weak topics and last activity.
 */
export default function TeacherStudentsScreen() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const allocationParam = params.get("allocation") || undefined;

  const fetcher = useCallback(() => teacherService.getStudents(allocationParam), [allocationParam]);
  const { data, loading, error, reload } = useAsyncData(fetcher);
  const [filter, setFilter] = useState("");

  const students = useMemo(() => {
    const term = filter.trim().toLowerCase();
    return (data?.students ?? []).filter((s) => !term || `${s.name} ${s.rollNumber}`.toLowerCase().includes(term));
  }, [data, filter]);

  const withScores = (data?.students ?? []).filter((s) => s.quizAveragePercent != null);
  const classAverage = withScores.length
    ? Math.round(withScores.reduce((sum, s) => sum + s.quizAveragePercent, 0) / withScores.length)
    : null;

  return (
    <div className="max-w-[1000px] mx-auto px-5 md:px-8 pt-5 lg:pt-9 pb-10">
      <TeacherTopBar title="Students" titleClassName="text-curio-ink" />

      {loading && !data ? (
        <div className="mt-5 space-y-3" aria-busy="true">
          {[64, 80, 60, 60, 60].map((h, i) => (
            <div key={i} className="rounded-[16px] bg-[#E1E4F0] animate-pulse" style={{ height: h }} />
          ))}
        </div>
      ) : error && !data ? (
        <ErrorState title="Couldn’t load students" message={error.message} onRetry={reload} />
      ) : !data.allocation ? (
        <p className="mt-10 text-center text-[14px] text-curio-muted">No sections are allocated to you yet.</p>
      ) : (
        <>
          <Card className="mt-4 flex items-center gap-3 px-3 py-3">
            <span className="w-[44px] h-[44px] rounded-[12px] bg-[#E4E6F5] text-curio-accent flex items-center justify-center flex-shrink-0">
              <Users className="w-[20px] h-[20px]" strokeWidth={1.7} aria-hidden="true" />
            </span>
            <div className="flex-1 -mt-1.5">
              <SelectField
                id="students-allocation"
                options={data.allocations.map((a) => ({ value: a.id, label: a.label }))}
                value={data.allocation.id}
                onChange={(id) => router.replace(`${pathname}?allocation=${id}`, { scroll: false })}
              />
            </div>
          </Card>

          <div className="mt-3 grid grid-cols-3 gap-3">
            {[
              { label: "Students", value: data.students.length },
              { label: "Took a quiz", value: withScores.length },
              { label: "Class quiz average", value: classAverage == null ? "—" : `${classAverage}%` },
            ].map((s) => (
              <div key={s.label} className="rounded-[14px] bg-[#E1E4EF] px-3 py-3">
                <p className="text-[20px] font-bold text-curio-primary">{s.value}</p>
                <p className="text-[11px] text-curio-muted">{s.label}</p>
              </div>
            ))}
          </div>

          <FilterInput className="mt-4" value={filter} onChange={setFilter} placeholder="Search by name or ARID number" />

          {students.length === 0 ? (
            <p className="mt-8 text-center text-[14px] text-curio-muted">
              {filter ? `No students match “${filter}”.` : "No students are enrolled in this section yet."}
            </p>
          ) : (
            <ul className="mt-3 grid gap-2.5 lg:grid-cols-2">
              {students.map((s) => (
                <li key={s.id}>
                  <Card className="px-3.5 py-3">
                    <div className="flex items-center gap-3">
                      <Avatar name={s.name} className="w-[40px] h-[40px] text-[13px]" />
                      <div className="flex-1 min-w-0">
                        <p className="text-[14.5px] font-semibold text-curio-ink truncate">{s.name}</p>
                        <p className="text-[11.5px] text-curio-muted">
                          {s.rollNumber} · {lastSeen(s.lastActiveAt)}
                        </p>
                      </div>
                      <span className={`px-2.5 py-1 rounded-full text-[12px] font-bold ${scoreTone(s.quizAveragePercent)}`}>
                        {s.quizAveragePercent == null ? "No quiz" : `${s.quizAveragePercent}%`}
                      </span>
                    </div>
                    {(s.quizzesTaken > 0 || s.weakTopics.length > 0) && (
                      <p className="mt-2 text-[12px] text-curio-muted">
                        {s.quizzesTaken} {s.quizzesTaken === 1 ? "quiz" : "quizzes"}
                        {s.weakTopics.length > 0 && (
                          <>
                            {" · Needs revision: "}
                            <span className="text-[#A0650B] font-medium">{s.weakTopics.join(", ")}</span>
                          </>
                        )}
                      </p>
                    )}
                  </Card>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
