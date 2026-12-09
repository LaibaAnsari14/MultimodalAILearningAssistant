"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, CircleCheck, CircleDashed, CircleAlert } from "lucide-react";

import Card from "@/components/ui/Card";

const INCLUSION = {
  all: { icon: CircleCheck, className: "text-[#11845B]", label: "All topics are in the exam" },
  some: { icon: CircleAlert, className: "text-[#A0650B]", label: "Some topics are in the exam" },
  none: { icon: CircleDashed, className: "text-curio-dot", label: "Not in the exam" },
};

const CHANGE = {
  added: { label: "Added", className: "bg-[#E4F5EC] text-[#11845B]" },
  removed: { label: "Removed", className: "bg-[#FBE7E9] text-[#B42C3B]" },
};

function ChangeBadge({ change }) {
  const c = CHANGE[change];
  if (!c) return null;
  return <span className={`ml-2 inline-block rounded-full px-1.5 py-[1px] text-[10.5px] font-bold uppercase ${c.className}`}>{c.label}</span>;
}

/** Checkbox that can show the "some selected" state. */
function Check({ checked, indeterminate = false, disabled, onChange, label }) {
  const ref = useRef(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminate;
  }, [indeterminate]);
  return (
    <input
      ref={ref}
      type="checkbox"
      checked={checked}
      disabled={disabled}
      onChange={(e) => onChange(e.target.checked)}
      aria-label={label}
      className="w-4 h-4 flex-shrink-0 accent-curio-primary cursor-pointer disabled:cursor-wait"
    />
  );
}

/**
 * Week-by-week list of an exam's lectures. A tick means the topic is in the exam:
 * by default the topics of the exam weeks every teacher has taught, plus topics
 * teachers added (from any week) and minus those they removed. Expand a lecture
 * to see its topics. Used by the student Exam Preparation screen and the
 * teacher/admin Exam screens.
 *
 * @param {{
 *   coverage: import("@/services/examService").ExamCoverage,
 *   lectures?: import("@/services/examService").ExamLecture[],
 *   highlightTeacher?: string,
 *   showTeachers?: boolean,
 *   onToggle?: (topicIds: string[], include: boolean) => void,
 *   busy?: boolean,
 *   emptyText?: string,
 * }} props
 *   lectures     - list to show instead of coverage.lectures (e.g. lectures of other weeks)
 *   showTeachers - also list the teachers and who taught each topic (teacher/admin screens)
 *   onToggle     - makes topics editable: checkboxes include / exclude them (teacher screen)
 */
export default function CoverageBoard({ coverage, lectures, highlightTeacher, showTeachers = false, onToggle, busy = false, emptyText }) {
  const [open, setOpen] = useState(() => new Set());
  const toggle = (id) =>
    setOpen((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  const list = lectures ?? coverage.lectures;
  const editable = Boolean(onToggle);

  return (
    <div>
      {showTeachers && !lectures && coverage.teachers.length > 0 && (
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

      {list.length === 0 ? (
        <p className="text-[13.5px] text-curio-muted">{emptyText ?? `No lectures for weeks ${coverage.fromWeek}–${coverage.toWeek} yet.`}</p>
      ) : (
        <Card className="overflow-hidden divide-y divide-[#EEF0F6]">
          {list.map((l) => {
            const s = INCLUSION[l.includedCount === 0 ? "none" : l.includedCount === l.topicCount ? "all" : "some"];
            const Icon = s.icon;
            const expanded = open.has(l.id);
            const topics = l.topics.length
              ? l.topics
              : [{ id: l.id, title: l.title, common: l.status === "common", included: l.included, change: l.change, taughtBy: l.taughtBy }];
            return (
              <div key={l.id}>
                <div className="flex items-center hover:bg-[#F7F8FC]">
                  {editable && (
                    <span className="pl-4">
                      <Check
                        checked={l.includedCount === l.topicCount}
                        indeterminate={l.includedCount > 0 && l.includedCount < l.topicCount}
                        disabled={busy}
                        onChange={(include) => onToggle([l.id], include)}
                        label={`Week ${l.weekNo}: ${l.title} in the exam`}
                      />
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => toggle(l.id)}
                    aria-expanded={expanded}
                    className="flex-1 min-w-0 flex items-center gap-3 px-4 py-2.5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-curio-accent"
                  >
                    <span className="w-[42px] flex-shrink-0 text-[11px] font-bold uppercase text-curio-muted">Wk {l.weekNo}</span>
                    <span className="flex-1 min-w-0 text-[14px] font-medium text-curio-ink truncate">
                      {l.title}
                      {!l.inWindow && l.includedCount > 0 && <ChangeBadge change="added" />}
                    </span>
                    <span className="text-[12px] text-curio-muted" title="Topics in the exam">
                      {l.includedCount}/{l.topicCount}
                    </span>
                    {!editable && <Icon className={`w-4 h-4 flex-shrink-0 ${s.className}`} aria-label={s.label} />}
                    <ChevronDown className={`w-4 h-4 text-curio-muted transition-transform ${expanded ? "rotate-180" : ""}`} aria-hidden="true" />
                  </button>
                </div>
                {expanded && (
                  <ul className={`px-4 pb-2.5 ${editable ? "pl-[86px]" : "pl-[70px]"}`}>
                    {topics.map((t) => (
                      <li key={t.id} className="flex items-start gap-2 py-1">
                        {editable ? (
                          <span className="mt-[2px]">
                            <Check checked={t.included} disabled={busy} onChange={(include) => onToggle([t.id], include)} label={`${t.title} in the exam`} />
                          </span>
                        ) : t.included ? (
                          <CircleCheck className="w-3.5 h-3.5 mt-[3px] text-[#11845B] flex-shrink-0" aria-label="In the exam" />
                        ) : (
                          <CircleDashed className="w-3.5 h-3.5 mt-[3px] text-curio-dot flex-shrink-0" aria-label="Not in the exam" />
                        )}
                        <span className={`text-[13px] ${t.included ? "text-curio-ink" : "text-curio-muted"}`}>
                          {t.title}
                          <ChangeBadge change={t.change} />
                          {showTeachers && !t.common && (
                            <span className="text-curio-muted">
                              {" "}
                              — {t.taughtBy.length ? `taught by ${t.taughtBy.join(", ")} only` : "not marked taught yet"}
                            </span>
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
