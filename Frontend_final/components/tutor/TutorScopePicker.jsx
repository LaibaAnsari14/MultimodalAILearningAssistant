"use client";

import { useEffect, useRef, useState } from "react";
import { BookOpen, Check, ChevronDown, Layers, Lock, Presentation, Users } from "lucide-react";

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

function uploadHint(m) {
  const parts = [m.weekNo ? `Week ${m.weekNo}` : null, m.mine ? "Your upload" : m.uploader];
  if (m.mine) parts.push(m.visibility === "private" ? "Private" : m.visibility === "public" ? "Public" : "Awaiting approval");
  return parts.filter(Boolean).join(" · ");
}

/**
 * Multi-select of student uploads to add to the search. Nothing is selected by
 * default: the tutor searches the teachers' materials only.
 */
function UploadsSelect({ uploads, value, onChange, disabled }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const selected = uploads.filter((m) => value.includes(m.id));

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

  const toggle = (id) => onChange(value.includes(id) ? value.filter((x) => x !== id) : [...value, id]);
  const label = selected.length === 0 ? "Student uploads: off" : selected.length === 1 ? selected[0].title : `${selected.length} student uploads`;

  return (
    <div ref={ref} className="relative min-w-0">
      <button
        type="button"
        className={`${PILL} ${open || selected.length ? "border-curio-accent/60" : ""}`}
        onClick={() => setOpen((o) => !o)}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Student uploads to include: ${selected.length ? selected.map((m) => m.title).join(", ") : "none"}`}
      >
        <Users className="w-[15px] h-[15px] text-curio-accent flex-shrink-0" strokeWidth={1.9} aria-hidden="true" />
        <span className={`truncate ${selected.length ? "font-semibold" : "text-curio-muted"}`}>{label}</span>
        <ChevronDown className={`w-[15px] h-[15px] text-curio-muted flex-shrink-0 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>

      {open && (
        <div className="absolute left-0 top-full mt-1.5 z-30 w-[min(330px,88vw)] rounded-[12px] bg-white border border-[#E6E8F2] shadow-lg motion-safe:animate-fadeIn">
          <p className="px-3.5 pt-2.5 pb-1.5 text-[11.5px] leading-[16px] text-curio-muted border-b border-[#EEF0F6]">
            The tutor searches your teachers’ materials. Tick student uploads to search them too — your private uploads are only ever used for you.
          </p>
          <ul role="listbox" aria-multiselectable="true" aria-label="Student uploads" className="max-h-[260px] overflow-y-auto py-1.5">
            {uploads.map((m) => {
              const isSelected = value.includes(m.id);
              return (
                <li key={m.id} role="option" aria-selected={isSelected}>
                  <button
                    type="button"
                    onClick={() => toggle(m.id)}
                    className="w-full flex items-start gap-2.5 px-3.5 py-2 text-left hover:bg-curio-canvas focus:bg-curio-canvas focus:outline-none"
                  >
                    <span
                      className={`mt-0.5 w-4 h-4 flex-shrink-0 rounded-[4px] border flex items-center justify-center ${
                        isSelected ? "bg-curio-primary border-curio-primary text-white" : "border-[#C9CDE3] bg-white"
                      }`}
                      aria-hidden="true"
                    >
                      {isSelected && <Check className="w-3 h-3" strokeWidth={3} />}
                    </span>
                    <span className="min-w-0 text-[13.5px] text-curio-ink">
                      <span className={isSelected ? "font-semibold" : ""}>{m.title}</span>
                      <span className="flex items-center gap-1 text-[11.5px] text-curio-muted">
                        {m.mine && m.visibility === "private" && <Lock className="w-3 h-3" aria-hidden="true" />}
                        {uploadHint(m)}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          {selected.length > 0 && (
            <button
              type="button"
              onClick={() => onChange([])}
              className="w-full px-3.5 py-2 text-left text-[12.5px] font-semibold text-curio-accent border-t border-[#EEF0F6] hover:bg-curio-canvas"
            >
              Clear — teachers’ materials only
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * Course → lecture → topic picker that scopes the tutor's answers, plus an
 * opt-in list of student uploads (none are searched unless picked).
 * Lecture and topic are optional ("All lectures" / "All topics").
 *
 * @param {{id: string, title: string, abbreviation: string, lectures: {id: string, weekNo: number, title: string, topics: {id: string, title: string}[]}[]}[]} courses
 * @param {string|null} courseId
 * @param {string|null} lectureId
 * @param {string|null} topicId
 * @param {(courseId: string) => void} onCourseChange
 * @param {(scope: {lectureId: string|null, topicId: string|null}) => void} onScopeChange
 * @param {string[]} materialIds - picked student uploads
 * @param {(ids: string[]) => void} onMaterialsChange
 */
export default function TutorScopePicker({
  courses,
  courseId,
  lectureId,
  topicId,
  onCourseChange,
  onScopeChange,
  materialIds = [],
  onMaterialsChange,
  disabled = false,
}) {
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
      {course?.studentMaterials?.length > 0 && onMaterialsChange && (
        <UploadsSelect uploads={course.studentMaterials} value={materialIds} onChange={onMaterialsChange} disabled={disabled} />
      )}
    </div>
  );
}
