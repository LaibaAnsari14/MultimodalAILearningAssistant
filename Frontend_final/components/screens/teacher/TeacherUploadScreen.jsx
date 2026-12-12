"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CircleCheck, FileUp, LoaderCircle, Sparkles, X } from "lucide-react";

import ROUTES from "@/config/routes";
import teacherService from "@/services/teacherService";
import academicService from "@/services/academicService";
import useAsyncData from "@/hooks/useAsyncData";
import { formatFileSize } from "@/lib/format";

import Card from "@/components/ui/Card";
import PageHeader from "@/components/ui/PageHeader";
import ErrorState from "@/components/ui/ErrorState";
import StickyFooter from "@/components/ui/StickyFooter";
import SelectField from "@/components/form/SelectField";
import TextField from "@/components/form/TextField";
import UploadProgress from "@/components/upload/UploadProgress";
import WeekSelect from "@/components/upload/WeekSelect";

const fetchDashboard = () => teacherService.getDashboard();
const fetchWeeks = () => academicService.getWeeks();
const ACCEPT = ".pdf,.ppt,.pptx,.doc,.docx,audio/*,image/*";
const ALL_SECTIONS = "all";

/** "AI-WK-1-Lec-1-2" -> "1", "Wk03 Supervised" -> "3", "Week 12" -> "12" (same rule as the backend). */
function weekFromName(name, maxWeek) {
  const match = /(?:\bweek|\bwk)[\s\-_.]*0*(\d{1,2})(?!\d)/i.exec(name ?? "");
  const week = match ? Number(match[1]) : 0;
  return week >= 1 && week <= maxWeek ? String(week) : "";
}

function kindFor(file) {
  if (file.type.startsWith("audio/")) return "audio";
  if (file.type.startsWith("image/")) return "images";
  return "document";
}

/**
 * Teacher screen 03: Upload learning material — course, section(s), week,
 * file -> upload with progress -> processing screen.
 */
export default function TeacherUploadScreen() {
  const router = useRouter();
  const params = useSearchParams();
  const { data, loading, error, reload } = useAsyncData(fetchDashboard);
  const { data: semester } = useAsyncData(fetchWeeks);

  const [offeredId, setOfferedId] = useState(params.get("course") ?? "");
  const [section, setSection] = useState(ALL_SECTIONS);
  const [weekNo, setWeekNo] = useState("");
  const [title, setTitle] = useState("");
  const [file, setFile] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState("idle"); // idle | uploading | done
  const [formError, setFormError] = useState("");
  const [weekMissing, setWeekMissing] = useState(false);
  const inputRef = useRef(null);

  const course = useMemo(() => data?.courses.find((c) => c.offeredId === offeredId), [data, offeredId]);

  useEffect(() => {
    if (data?.courses.length && !course) setOfferedId(data.courses[0].offeredId);
  }, [data, course]);

  useEffect(() => {
    setSection(course?.sections.length === 1 ? course.sections[0].allocationId : ALL_SECTIONS);
  }, [course]);

  const pick = (list) => {
    const f = list?.[0];
    if (!f) return;
    setFile(f);
    setFormError("");
    if (!title) setTitle(f.name.replace(/\.[^.]+$/, "").replace(/[_]+/g, " "));
    if (!weekNo) {
      const guess = weekFromName(title || f.name, semester?.total ?? 17);
      setWeekNo(guess);
      if (guess) setWeekMissing(false);
    }
  };

  const submit = async () => {
    if (!course || !file || status === "uploading") {
      if (!file) setFormError("Choose a lecture file to upload.");
      return;
    }
    if (!weekNo) {
      setWeekMissing(true);
      setFormError("Choose the week this material belongs to, so it appears in the Topic Tracker.");
      return;
    }
    setStatus("uploading");
    setFormError("");
    try {
      const { id } = await teacherService.upload(
        {
          offeredId: course.offeredId,
          allocationId: section === ALL_SECTIONS ? "" : section,
          weekNo: Number(weekNo),
          title: title.trim(),
          type: kindFor(file),
          files: [file],
        },
        setProgress
      );
      setStatus("done");
      router.push(ROUTES.teacher.processing(id));
    } catch (err) {
      setStatus("idle");
      setFormError(err.message || "Upload failed. Please try again.");
    }
  };

  const busy = status !== "idle";

  return (
    <div className="max-w-[760px] mx-auto px-5 md:px-8 pt-5 lg:pt-9 min-h-[calc(100vh-88px)] lg:min-h-screen flex flex-col">
      <PageHeader title="Upload Material" fallbackHref={ROUTES.teacher.home} />

      {loading && !data ? (
        <div className="mt-5 space-y-3" aria-busy="true">
          <div className="h-[110px] rounded-[16px] bg-[#E1E4F0] animate-pulse" />
          <div className="h-[200px] rounded-[16px] bg-[#E1E4F0] animate-pulse" />
        </div>
      ) : error && !data ? (
        <ErrorState title="Couldn’t load your courses" message={error.message} onRetry={reload} />
      ) : (
        <div className="mt-5 flex-1 space-y-4">
          <Card className="px-3.5 py-3 lg:px-4">
            <SelectField
              id="upload-course"
              options={data.courses.map((c) => ({ value: c.offeredId, label: `${c.code} - ${c.name}` }))}
              value={offeredId}
              onChange={setOfferedId}
              disabled={busy}
            />
            {course && (
              <div role="radiogroup" aria-label="Sections" className="mt-3 pt-3 border-t border-[#E6E8F2] flex flex-wrap gap-2">
                {[...course.sections.map((s) => ({ id: s.allocationId, label: `Section ${s.section}` })),
                  ...(course.sections.length > 1 ? [{ id: ALL_SECTIONS, label: "All Sections (Broadcast)" }] : [])].map((o) => {
                  const active = section === o.id;
                  return (
                    <button
                      key={o.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      disabled={busy}
                      onClick={() => setSection(o.id)}
                      className={`h-[30px] px-3 rounded-full text-[12px] font-semibold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent ${
                        active ? "bg-curio-primary text-white" : "bg-[#E1E4EF] text-curio-ink hover:bg-[#D5D9EA]"
                      }`}
                    >
                      {o.label}
                    </button>
                  );
                })}
              </div>
            )}
            <div className="mt-3 grid grid-cols-1 sm:grid-cols-[250px_1fr] gap-3">
              <WeekSelect
                id="upload-week"
                weeks={semester?.weeks ?? []}
                value={weekNo}
                onChange={(v) => (setWeekNo(v), setWeekMissing(false), setFormError(""))}
                disabled={busy}
                error={weekMissing ? "Required" : ""}
                finals={semester?.finals}
              />
              <div className="-mt-0.5">
                <TextField id="upload-title" label="Title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Wk03 Supervised Learning" disabled={busy} />
              </div>
            </div>
          </Card>

          <div
            role="button"
            tabIndex={busy ? -1 : 0}
            onClick={() => !busy && inputRef.current?.click()}
            onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && !busy && (e.preventDefault(), inputRef.current?.click())}
            onDragOver={(e) => (e.preventDefault(), setDragging(true))}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => (e.preventDefault(), setDragging(false), !busy && pick(e.dataTransfer.files))}
            className={`flex flex-col items-center text-center px-4 py-7 lg:py-9 rounded-[16px] border-[1.5px] border-dashed cursor-pointer transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent ${
              dragging ? "border-curio-primary bg-[#DCDFF7]" : "border-curio-accent/70 bg-[#EEF0FB] hover:bg-[#E6E8F8]"
            }`}
          >
            <FileUp className="w-[34px] h-[34px] text-curio-accent" strokeWidth={1.5} aria-hidden="true" />
            <p className="mt-3 text-[15px] lg:text-[16px] text-curio-ink max-w-[320px]">
              Tap to browse or drop lecture slides (PDF, Audio, PPTX)
            </p>
            {file && (
              <div className="mt-4 w-full max-w-[340px] flex items-center gap-2.5 rounded-[12px] bg-white border border-[#E2E5F0] px-3 py-2.5 text-left" onClick={(e) => e.stopPropagation()}>
                <CircleCheck className="w-[18px] h-[18px] text-[#13866A] flex-shrink-0" aria-hidden="true" />
                <span className="flex-1 min-w-0 text-[13px] text-curio-ink break-words">
                  {file.name} ({formatFileSize(file.size)})
                </span>
                {!busy && (
                  <button type="button" onClick={() => setFile(null)} aria-label="Remove file" className="text-curio-muted hover:text-curio-ink">
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            )}
            <input ref={inputRef} type="file" accept={ACCEPT} className="sr-only" tabIndex={-1} onChange={(e) => (pick(e.target.files), (e.target.value = ""))} />
          </div>

          {formError && (
            <p role="alert" className="text-[13px] text-red-500">
              {formError}
            </p>
          )}
          {busy && <UploadProgress status={status === "done" ? "done" : "uploading"} progress={progress} totalBytes={file?.size ?? 0} />}
        </div>
      )}

      <StickyFooter>
        <button
          type="button"
          onClick={submit}
          disabled={busy || !course}
          className="w-full h-[50px] lg:h-[54px] inline-flex items-center justify-center gap-2.5 rounded-[14px] bg-curio-primary text-white text-[15.5px] font-bold transition-all hover:bg-curio-accent active:scale-[0.99] disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent focus-visible:ring-offset-2"
        >
          {busy ? (
            <LoaderCircle className="w-[18px] h-[18px] animate-spin" aria-hidden="true" />
          ) : (
            <Sparkles className="w-[18px] h-[18px] text-[#7FE3DA]" strokeWidth={1.8} aria-hidden="true" />
          )}
          {busy ? "Uploading…" : "Upload & Process Material"}
        </button>
      </StickyFooter>
    </div>
  );
}
