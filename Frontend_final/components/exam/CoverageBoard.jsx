"use client";

import { useState } from "react";
import { ChevronDown, CircleCheck, CircleDashed, CircleAlert } from "lucide-react";

import Card from "@/components/ui/Card";

const STATUS = {
  common: { icon: CircleCheck, className: "text-[#11845B]", label: "Taught by all teachers" },
  partial: { icon: CircleAlert, className: "text-[#A0650B]", label: "Partly taught by all teachers" },
  none: { icon: CircleDashed, className: "text-curio-dot", label: "Not taught by all teachers yet" },
};

/**
 * Compact week-by-week list of an exam's lectures. A tick means every teacher of
 * the course has taught it ("common"); expand a lecture to see its topics.
 * Used by the student Exam Preparation screen and the teacher/admin Exam screens.
 *
 * @param {{ coverage: import("@/services/examService").ExamCoverage, highlightTeacher?: string, showTeachers?: boolean }} props
 *   showTeachers - also list the teachers and who taught each topic (teacher/admin screens)
 */
export default function CoverageBoard({ coverage, highlightTeacher, showTeachers = false }) {
  const [open, setOpen] = useState(() => new Set());
  const toggle = (id) =>
    setOpen((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

  return (
    <div>
      {showTeachers && coverage.teachers.length > 0 && (
        <p className="mb-2 text-[12.5px] text-curio-muted">
          Teachers:{" "}
          {coverage.teachers.map((t, i) => (
            <span key={t.id}>
              {i > 0 && " · "}
              <span className={t.id === highlightTeacher ? "font-semibold text-curio-ink" : ""}>
                {t.name}
                {t.id === highlightTeacher && " (you)"}
              </span>
            </span>
          ))}
        </p>
      )}

      {coverage.lectures.length === 0 ? (
        <p className="text-[13.5px] text-curio-muted">
          No lectures for weeks {coverage.fromWeek}–{coverage.toWeek} yet.
        </p>
      ) : (
        <Card className="overflow-hidden divide-y divide-[#EEF0F6]">
          {coverage.lectures.map((l) => {
            const s = STATUS[l.status] ?? STATUS.none;
            const Icon = s.icon;
            const expanded = open.has(l.id);
            const topics = l.topics.length ? l.topics : [{ id: l.id, title: l.title, common: l.status === "common", taughtBy: l.taughtBy }];
            return (
              <div key={l.id}>
                <button
                  type="button"
                  onClick={() => toggle(l.id)}
                  aria-expanded={expanded}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-[#F7F8FC] focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-curio-accent"
                >
                  <span className="w-[42px] flex-shrink-0 text-[11px] font-bold uppercase text-curio-muted">Wk {l.weekNo}</span>
                  <span className="flex-1 min-w-0 text-[14px] font-medium text-curio-ink truncate">{l.title}</span>
                  <span className="text-[12px] text-curio-muted">
                    {l.commonCount}/{l.topicCount}
                  </span>
                  <Icon className={`w-4 h-4 flex-shrink-0 ${s.className}`} aria-label={s.label} />
                  <ChevronDown className={`w-4 h-4 text-curio-muted transition-transform ${expanded ? "rotate-180" : ""}`} aria-hidden="true" />
                </button>
                {expanded && (
                  <ul className="px-4 pb-2.5 pl-[70px]">
                    {topics.map((t) => (
                      <li key={t.id} className="flex items-start gap-2 py-1">
                        {t.common ? (
                          <CircleCheck className="w-3.5 h-3.5 mt-[3px] text-[#11845B] flex-shrink-0" aria-label="Taught by all teachers" />
                        ) : (
                          <CircleDashed className="w-3.5 h-3.5 mt-[3px] text-curio-dot flex-shrink-0" aria-label="Not taught by all teachers" />
                        )}
                        <span className="text-[13px] text-curio-ink">
                          {t.title}
                          {showTeachers && !t.common && (
                            <span className="text-curio-muted"> — {t.taughtBy.length ? t.taughtBy.join(", ") : "not marked yet"}</span>
                          )}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </Card>
      )}
    </div>
  );
}
