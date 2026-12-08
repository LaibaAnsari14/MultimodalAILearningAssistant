"use client";

import { useEffect, useRef, useState } from "react";
import { BookOpen, Check, ChevronDown, Layers, Presentation } from "lucide-react";

const PILL =
  "inline-flex items-center gap-1.5 h-[34px] max-w-full pl-2.5 pr-2 rounded-full bg-white border border-[#E2E5F0] text-[12.5px] lg:text-[13px] text-curio-ink " +
  "transition-colors hover:border-curio-accent/50 disabled:opacity-50 disabled:cursor-not-allowed " +
  "focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent";

/** Pill-shaped dropdown with a left-aligned option list. */
function ScopeSelect({ label, icon: Icon, options, value, onChange, placeholder, disabled }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const selected = options.find((o) => o.value === value);

  useEffect(() => {
    if (!open) return undefined;
    const onPointer = (e) => !ref.current?.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative min-w-0">
      <button
        type="button"
        className={`${PILL} ${open ? "border-curio-accent/60" : ""}`}
        onClick={() => setOpen((o) => !o)}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${label}: ${selected?.label ?? placeholder}`}
      >
        <Icon className="w-[15px] h-[15px] text-curio-accent flex-shrink-0" strokeWidth={1.9} aria-hidden="true" />
        <span className={`truncate ${selected?.value ? "font-semibold" : "text-curio-muted"}`}>{selected?.short ?? selected?.label ?? placeholder}</span>
        <ChevronDown className={`w-[15px] h-[15px] text-curio-muted flex-shrink-0 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>

      {open && (
        <ul
          role="listbox"
          aria-label={label}
          className="absolute left-0 top-full mt-1.5 z-30 w-[min(300px,85vw)] max-h-[300px] overflow-y-auto py-1.5 rounded-[12px] bg-white border border-[#E6E8F2] shadow-lg motion-safe:animate-fadeIn"
        >
          {options.map((option) => {
            const isSelected = option.value === value;
            return (
              <li key={String(option.value)} role="option" aria-selected={isSelected}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(option.value);
                    setOpen(false);
                  }}
                  className={`w-full flex items-start justify-between gap-3 px-3.5 py-2 text-[13.5px] text-left hover:bg-curio-canvas focus:bg-curio-canvas focus:outline-none ${
                    isSelected ? "text-curio-primary font-semibold" : "text-curio-ink"
                  }`}
                >
                  <span className="min-w-0">
                    {option.label}
                    {option.hint && <span className="block text-[11.5px] font-normal text-curio-muted">{option.hint}</span>}
                  </span>
                  {isSelected && <Check className="w-4 h-4 mt-0.5 flex-shrink-0" strokeWidth={2.4} aria-hidden="true" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/**
 * Course → lecture → topic picker that scopes the tutor's answers.
 * Lecture and topic are optional ("All lectures" / "All topics").
 *
 * @param {{id: string, title: string, abbreviation: string, lectures: {id: string, weekNo: number, title: string, topics: {id: string, title: string}[]}[]}[]} courses
 * @param {string|null} courseId
 * @param {string|null} lectureId
 * @param {string|null} topicId
 * @param {(courseId: string) => void} onCourseChange
 * @param {(scope: {lectureId: string|null, topicId: string|null}) => void} onScopeChange
 */
export default function TutorScopePicker({ courses, courseId, lectureId, topicId, onCourseChange, onScopeChange, disabled = false }) {
  const course = courses.find((c) => c.id === courseId);
  const lectures = course?.lectures ?? [];
  const lecture = lectures.find((l) => l.id === lectureId);
  const topics = lecture?.topics ?? [];

  const courseOptions = courses.map((c) => ({ value: c.id, label: c.title, short: c.abbreviation || c.title }));
  const lectureOptions = [
    { value: null, label: "All lectures", hint: "Search the whole course" },
    ...lectures.map((l) => ({ value: l.id, label: l.title, hint: `Week ${l.weekNo}`, short: `Wk ${l.weekNo} · ${l.title}` })),
  ];
  const topicOptions = [{ value: null, label: "All topics", hint: "Everything in this lecture" }, ...topics.map((t) => ({ value: t.id, label: t.title }))];

  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label="What should the tutor focus on?">
      <ScopeSelect
        label="Course"
        icon={BookOpen}
        options={courseOptions}
        value={courseId}
        onChange={(id) => id !== courseId && onCourseChange(id)}
        placeholder={courses.length ? "Choose a course" : "No courses"}
        disabled={disabled || !courses.length}
      />
      <ScopeSelect
        label="Lecture"
        icon={Presentation}
        options={lectureOptions}
        value={lecture ? lecture.id : null}
        onChange={(id) => onScopeChange({ lectureId: id, topicId: null })}
        placeholder={lectures.length ? "All lectures" : "No lectures yet"}
        disabled={disabled || !lectures.length}
      />
      {lecture && topics.length > 0 && (
        <ScopeSelect
          label="Topic"
          icon={Layers}
          options={topicOptions}
          value={topics.some((t) => t.id === topicId) ? topicId : null}
          onChange={(id) => onScopeChange({ lectureId: lecture.id, topicId: id })}
          placeholder="All topics"
          disabled={disabled}
        />
      )}
    </div>
  );
}
