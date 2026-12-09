"use client";

import { useCallback, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ListChecks, Loader2, Pencil, RotateCcw } from "lucide-react";

import teacherService from "@/services/teacherService";
import useAsyncData from "@/hooks/useAsyncData";

import ErrorState from "@/components/ui/ErrorState";
import SegmentedTabs from "@/components/ui/SegmentedTabs";
import TeacherTopBar from "@/components/teacher/TeacherTopBar";
import CoverageBoard from "@/components/exam/CoverageBoard";
import ExamToggle from "@/components/exam/ExamToggle";

const SELECT =
  "h-[34px] rounded-[10px] border border-[#DADDEA] bg-white px-2 text-[13.5px] text-curio-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent";

/** "Weeks 1–8 · Edit" line; editing changes the exam's weeks for the whole course. */
function ExamWeeks({ courseId, coverage: c, onSaved }) {
  const [editing, setEditing] = useState(false);
  const [range, setRange] = useState({ from: c.fromWeek, to: c.toWeek });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const weeks = Array.from({ length: c.maxWeek }, (_, i) => i + 1);

  const save = async (from, to) => {
    setSaving(true);
    setError("");
    try {
      await teacherService.setExamWeeks({ courseId, exam: c.exam, fromWeek: from, toWeek: to });
      setEditing(false);
      onSaved();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  if (!editing) {
    return (
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <p className="text-[14px] text-curio-ink">
          <span className="font-bold">
            Weeks {c.fromWeek}–{c.toWeek}
          </span>
          <span className="text-curio-muted">
            {" "}
            · {c.examTopicsCount} {c.examTopicsCount === 1 ? "topic" : "topics"} in the exam
            {c.addedCount ? ` · ${c.addedCount} added` : ""}
            {c.removedCount ? ` · ${c.removedCount} removed` : ""}
          </span>
        </p>
        <button
          type="button"
          onClick={() => {
            setRange({ from: c.fromWeek, to: c.toWeek });
            setEditing(true);
          }}
          className="inline-flex items-center gap-1 text-[13px] font-semibold text-curio-accent hover:underline"
        >
          <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
          Edit weeks
        </button>
        {c.custom && c.updatedBy && <span className="text-[12px] text-curio-muted">Changed by {c.updatedBy}</span>}
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <label className="text-[13px] text-curio-muted" htmlFor="exam-from">
          Weeks
        </label>
        <select id="exam-from" className={SELECT} value={range.from} onChange={(e) => setRange((r) => ({ ...r, from: Number(e.target.value) }))}>
          {weeks.map((w) => (
            <option key={w} value={w}>
              {w}
            </option>
          ))}
        </select>
        <span className="text-curio-muted" aria-hidden="true">
          –
        </span>
        <select aria-label="Last week" className={SELECT} value={range.to} onChange={(e) => setRange((r) => ({ ...r, to: Number(e.target.value) }))}>
          {weeks.map((w) => (
            <option key={w} value={w} disabled={w < range.from}>
              {w}
            </option>
          ))}
        </select>
        <button
          type="button"
          disabled={saving || range.from > range.to}
          onClick={() => save(range.from, range.to)}
          className="h-[34px] px-4 inline-flex items-center gap-1.5 rounded-[10px] bg-curio-primary text-white text-[13px] font-semibold hover:bg-curio-accent disabled:opacity-50"
        >
          {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
          Save
        </button>
        <button type="button" onClick={() => setEditing(false)} className="h-[34px] px-3 text-[13px] font-semibold text-curio-muted hover:text-curio-ink">
          Cancel
        </button>
        {c.custom && (
          <button
            type="button"
            disabled={saving}
            onClick={() => save(c.defaultFromWeek, c.defaultToWeek)}
            className="h-[34px] px-1 text-[13px] font-semibold text-curio-accent hover:underline"
          >
            Reset to {c.defaultFromWeek}–{c.defaultToWeek}
          </button>
        )}
      </div>
      <p className="mt-1 text-[12px] text-curio-muted">Applies to every section and teacher of this course.</p>
      {error && (
        <p role="alert" className="mt-1 text-[12.5px] text-[#D63A4A]">
          {error}
        </p>
      )}
    </div>
  );
}

/**
 * Exam topics with checkboxes: include / exclude topics or whole lectures of the
 * exam weeks, and add lectures (or single topics) from other weeks.
 */
function ExamTopicsEditor({ courseId, coverage: c, me, onChanged, onDone }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const run = async (action) => {
    setBusy(true);
    setError("");
    try {
      await action();
      await onChanged();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };
  const toggle = (topicIds, include) => run(() => teacherService.setExamTopics({ courseId, exam: c.exam, topicIds, include }));
  const reset = () => run(() => teacherService.resetExamTopics(courseId, c.exam));

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1">
        <p className="flex-1 min-w-[220px] text-[12.5px] text-curio-muted">
          Tick the topics this exam covers. By default it covers the topics of weeks {c.fromWeek}–{c.toWeek} taught by every
          teacher. Changes apply to every section and teacher of this course.
        </p>
        {busy && <Loader2 className="w-4 h-4 animate-spin text-curio-muted" aria-label="Saving" />}
        {c.addedCount + c.removedCount > 0 && (
          <button
            type="button"
            disabled={busy}
            onClick={reset}
            className="inline-flex items-center gap-1 text-[13px] font-semibold text-curio-accent hover:underline disabled:opacity-50"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Reset topics
          </button>
        )}
        <button
          type="button"
          onClick={onDone}
          className="h-[32px] px-4 rounded-[10px] bg-curio-primary text-white text-[13px] font-semibold hover:bg-curio-accent"
        >
          Done
        </button>
      </div>
      {error && (
        <p role="alert" className="mb-2 text-[12.5px] text-[#D63A4A]">
          {error}
        </p>
      )}

      <CoverageBoard coverage={c} highlightTeacher={me} showTeachers onToggle={toggle} busy={busy} />

      <h2 className="mt-6 mb-1 text-[14px] font-bold text-curio-ink">Add from other weeks</h2>
      <p className="mb-2 text-[12.5px] text-curio-muted">Tick a lecture to add the whole week, or open it to add single topics.</p>
      <CoverageBoard
        coverage={c}
        lectures={c.otherLectures}
        showTeachers
        onToggle={toggle}
        busy={busy}
        emptyText="Every other lecture of this course is already in the exam."
      />
    </div>
  );
}

/**
 * Teacher screen: Exams. For the mid-term or final, the weeks it covers and its
 * topics (both editable, shared by all teachers of the course). By default an exam
 * covers the topics of its weeks every teacher has taught; teachers can add topics
 * from any week or remove topics. Students' exam summaries and quizzes use only
 * the exam topics.
 */
export default function TeacherExamScreen() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const courseParam = params.get("course") || undefined;
  const [exam, setExam] = useState(undefined);
  const [editingTopics, setEditingTopics] = useState(false);

  const fetcher = useCallback(() => teacherService.getExamCoverage(courseParam, exam), [courseParam, exam]);
  const { data, loading, error, reload } = useAsyncData(fetcher);
  const c = data?.coverage;

  return (
    <div className="max-w-[900px] mx-auto px-5 md:px-8 pt-5 lg:pt-9 pb-10">
      <TeacherTopBar title="Exams" titleClassName="text-curio-ink" />

      {loading && !data ? (
        <div className="mt-5 space-y-3" aria-busy="true">
          {[36, 24, 200].map((h, i) => (
            <div key={i} className="rounded-[14px] bg-[#E1E4F0] animate-pulse" style={{ height: h }} />
          ))}
        </div>
      ) : error && !data ? (
        <ErrorState title="Couldn’t load exams" message={error.message} onRetry={reload} />
      ) : !data.course ? (
        <p className="mt-10 text-center text-[14px] text-curio-muted">No courses are allocated to you yet.</p>
      ) : (
        <>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            {data.courses.length > 1 ? (
              <SegmentedTabs
                tabs={data.courses.map((x) => ({ id: x.id, label: x.code }))}
                value={data.course.id}
                onChange={(id) => router.replace(`${pathname}?course=${id}`, { scroll: false })}
                label="Course"
              />
            ) : (
              <p className="text-[15px] font-bold text-curio-ink">{data.course.title}</p>
            )}
            <ExamToggle value={c.exam} onChange={setExam} />
          </div>

          <div className="mt-4">
            <ExamWeeks key={`${data.course.id}-${c.exam}-${c.fromWeek}-${c.toWeek}`} courseId={data.course.id} coverage={c} onSaved={reload} />
          </div>

          <div className="mt-4">
            {editingTopics ? (
              <ExamTopicsEditor
                key={`${data.course.id}-${c.exam}`}
                courseId={data.course.id}
                coverage={c}
                me={data.me}
                onChanged={reload}
                onDone={() => setEditingTopics(false)}
              />
            ) : (
              <>
                <div className="mb-2 flex justify-end">
                  <button
                    type="button"
                    onClick={() => setEditingTopics(true)}
                    className="inline-flex items-center gap-1 text-[13px] font-semibold text-curio-accent hover:underline"
                  >
                    <ListChecks className="w-3.5 h-3.5" aria-hidden="true" />
                    Edit topics
                  </button>
                </div>
                <CoverageBoard key={`${data.course.id}-${c.exam}-${c.fromWeek}-${c.toWeek}`} coverage={c} highlightTeacher={data.me} showTeachers />
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
}
