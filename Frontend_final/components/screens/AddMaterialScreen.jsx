"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { LoaderCircle } from "lucide-react";

import ROUTES from "@/config/routes";
import { UPLOAD_TYPES, VISIBILITY_OPTIONS } from "@/config/uploadTypes";
import materialsService from "@/services/materialsService";
import academicService from "@/services/academicService";
import useAsyncData from "@/hooks/useAsyncData";
import useUploadMaterialForm from "@/hooks/useUploadMaterialForm";

import PageHeader from "@/components/ui/PageHeader";
import PrimaryButton from "@/components/ui/PrimaryButton";
import TextField from "@/components/form/TextField";
import UploadTypePicker from "@/components/upload/UploadTypePicker";
import FileDropZone from "@/components/upload/FileDropZone";
import SubjectSelect from "@/components/upload/SubjectSelect";
import WeekSelect from "@/components/upload/WeekSelect";
import VisibilityToggle from "@/components/upload/VisibilityToggle";
import UploadProgress from "@/components/upload/UploadProgress";

const fetchCourses = () => materialsService.getCourses();
const fetchWeeks = () => academicService.getWeeks();

/** Wait after a successful upload before leaving, so the student sees it finish. */
const REDIRECT_DELAY_MS = 900;

/**
 * Screen: Add Material (web view)
 * Pick a type, choose file(s) or type text, set subject/week/title/visibility, upload
 * with live progress, then land on the course's "My Uploads" tab.
 */
export default function AddMaterialScreen() {
  const router = useRouter();
  const params = useSearchParams();
  const { data: courseData } = useAsyncData(fetchCourses);
  const courses = courseData?.courses ?? [];
  const { data: semester } = useAsyncData(fetchWeeks);

  const form = useUploadMaterialForm({
    initialCourseId: params.get("course") ?? "",
    onUploaded: ({ courseId }) =>
      setTimeout(() => router.push(ROUTES.courseMaterials(courseId, "mine")), REDIRECT_DELAY_MS),
  });
  const busy = form.status === "uploading" || form.status === "done";

  // Default the subject to the most recently opened course.
  const { courseId, setCourseId } = form;
  useEffect(() => {
    if (!courseId && courses.length) setCourseId((courses.find((c) => c.lastOpened) ?? courses[0]).id);
  }, [courseId, courses, setCourseId]);

  // Default the week to the current teaching week.
  const { weekNo, setWeekNo } = form;
  useEffect(() => {
    if (!weekNo && semester?.current) setWeekNo(String(semester.current));
  }, [weekNo, semester, setWeekNo]);

  return (
    <div className="max-w-[760px] mx-auto px-5 md:px-8 pt-5 lg:pt-9 pb-10">
      <PageHeader title="Add Material" fallbackHref={ROUTES.materials} />

      <form noValidate onSubmit={form.submit} className="mt-4 space-y-4 lg:space-y-5">
        <div className="motion-safe:animate-fadeIn">
          <UploadTypePicker types={UPLOAD_TYPES} value={form.typeId} onChange={form.selectType} disabled={busy} />
        </div>

        <div className="motion-safe:animate-fadeUp">
          {form.type.kind === "text" ? (
            <div>
              <label htmlFor="material-text" className="sr-only">
                {form.type.prompt}
              </label>
              <textarea
                id="material-text"
                value={form.text}
                onChange={(e) => form.setText(e.target.value)}
                disabled={busy}
                placeholder={form.type.prompt}
                rows={8}
                className={`w-full px-4 py-3.5 rounded-[16px] bg-white border text-[14.5px] leading-[22px] text-curio-ink placeholder:text-curio-muted outline-none resize-y transition-all duration-200 focus:ring-[3px] ${
                  form.errors.files
                    ? "border-red-400 focus:ring-red-100"
                    : "border-[#E2E5F0] focus:border-curio-accent focus:ring-curio-accent/15"
                }`}
              />
              {form.errors.files && <p className="mt-1.5 text-[12px] text-red-500">{form.errors.files}</p>}
            </div>
          ) : (
            <FileDropZone
              type={form.type}
              files={form.files}
              onFiles={form.selectFiles}
              error={form.errors.files}
              disabled={busy}
            />
          )}
        </div>

        <SubjectSelect
          courses={courses}
          value={form.courseId}
          onChange={form.setCourseId}
          error={form.errors.courseId}
          disabled={busy}
        />

        <WeekSelect
          id="material-week"
          weeks={semester?.weeks ?? []}
          value={form.weekNo}
          onChange={form.setWeekNo}
          error={form.errors.weekNo}
          finals={semester?.finals}
          disabled={busy}
        />

        <TextField
          id="material-title"
          label="Material title"
          value={form.title}
          onChange={(e) => form.setTitle(e.target.value)}
          error={form.errors.title}
          disabled={busy}
          placeholder="e.g. Lecture 08 - Neural Networks"
        />

        <VisibilityToggle
          options={VISIBILITY_OPTIONS}
          value={form.visibility}
          onChange={form.setVisibility}
          disabled={busy}
        />

        {form.uploadError && (
          <p role="alert" className="text-[13px] text-red-500">
            {form.uploadError}
          </p>
        )}

        <PrimaryButton
          type="submit"
          disabled={busy}
          className="!h-[50px] lg:!h-[54px] !text-[16px] font-bold inline-flex items-center justify-center gap-2"
        >
          {form.status === "uploading" && (
            <LoaderCircle className="w-[18px] h-[18px] animate-spin" strokeWidth={2} aria-hidden="true" />
          )}
          {form.status === "uploading" ? "Uploading…" : form.status === "done" ? "Uploaded" : "Upload"}
        </PrimaryButton>

        {(form.status === "uploading" || form.status === "done") && (
          <UploadProgress status={form.status} progress={form.progress} totalBytes={form.totalBytes} />
        )}
      </form>
    </div>
  );
}
