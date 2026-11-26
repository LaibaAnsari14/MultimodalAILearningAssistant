"use client";

import { useCallback, useState } from "react";
import { Check, Clock3, ExternalLink, FileText, LoaderCircle, X } from "lucide-react";

import ROUTES from "@/config/routes";
import teacherService from "@/services/teacherService";
import useAsyncData from "@/hooks/useAsyncData";
import { formatFileSize } from "@/lib/format";

import Card from "@/components/ui/Card";
import Avatar from "@/components/ui/Avatar";
import PageHeader from "@/components/ui/PageHeader";
import ErrorState from "@/components/ui/ErrorState";
import Checkbox from "@/components/form/Checkbox";

const TYPE_LABEL = { pdf: "PDF", images: "Images", handwritten: "Handwritten", audio: "Audio", slides: "Slides", text: "Notes" };

/**
 * Teacher screen 05: Review a student's public-sharing request.
 * Approve (once / always for this student) or decline with feedback.
 */
export default function ReviewUploadScreen({ materialId }) {
  const fetchRequest = useCallback(() => teacherService.getUploadRequest(materialId), [materialId]);
  const { data: r, loading, error, reload } = useAsyncData(fetchRequest);

  const [feedback, setFeedback] = useState("");
  const [scope, setScope] = useState("once");
  const [submitting, setSubmitting] = useState(null); // "approve" | "decline" | null
  const [formError, setFormError] = useState("");
  const [decided, setDecided] = useState(null);

  const decide = async (decision) => {
    if (decision === "decline" && !feedback.trim()) {
      setFormError(`Add a note for ${r.student.name.split(" ")[0]} before declining.`);
      return;
    }
    setSubmitting(decision);
    setFormError("");
    try {
      const res = await teacherService.reviewUpload(materialId, { decision, feedback: feedback.trim(), scope });
      setDecided(res.status);
    } catch (err) {
      setFormError(err.message || "Couldn’t save your decision.");
    } finally {
      setSubmitting(null);
    }
  };

  const status = decided ?? r?.status;
  const firstName = r?.student.name.split(" ")[0];

  return (
    <div className="max-w-[760px] mx-auto px-5 md:px-8 pt-5 lg:pt-9 pb-10">
      <PageHeader title="Review Public Upload" fallbackHref={ROUTES.teacher.notifications} />

      {loading && !r ? (
        <div className="mt-5 space-y-3" aria-busy="true">
          {[64, 240, 110].map((h, i) => (
            <div key={i} className="rounded-[16px] bg-[#E1E4F0] animate-pulse" style={{ height: h }} />
          ))}
        </div>
      ) : error && !r ? (
        <ErrorState title="Couldn’t load this request" message={error.message} onRetry={reload} />
      ) : (
        <div className="mt-5 space-y-3">
          <Card className="flex items-center gap-3 px-3.5 py-3">
            <Avatar name={r.student.name} className="w-[34px] h-[34px] text-[12px]" />
            <div className="min-w-0">
              <p className="text-[14.5px] text-curio-ink">
                <span className="font-bold">{r.student.name}</span>
                <span className="ml-2 text-[11.5px] text-curio-muted">{r.student.aridNumber}</span>
              </p>
              <p className="text-[11px] text-curio-muted">Reviewer: {r.reviewer} · Allocated subject teacher</p>
            </div>
          </Card>

          <Card className="px-3.5 py-3.5 lg:px-5">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[11px] uppercase tracking-wide text-curio-muted">Public sharing request</p>
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-[6px] text-[11px] font-semibold ${
                  status === "approved" ? "bg-[#DDF3EC] text-[#13866A]" : status === "declined" ? "bg-[#FCE4E6] text-[#D63A4A]" : "bg-[#FCEFD8] text-[#B7791F]"
                }`}
              >
                {status === "pending" && <Clock3 className="w-3 h-3" aria-hidden="true" />}
                {status === "approved" ? "Approved" : status === "declined" ? "Declined" : "Pending Review"}
              </span>
            </div>
            <h2 className="mt-2 text-[19px] lg:text-[21px] font-bold text-curio-ink">{r.title}</h2>
            <p className="mt-2 text-[13.5px] text-curio-ink">{r.course.name}</p>
            <p className="text-[11.5px] text-curio-muted">
              Semester {r.course.semester} · Section {r.course.section}
            </p>
            <div className="mt-3 flex items-center gap-3 rounded-[12px] bg-curio-canvas px-3 py-3">
              <FileText className="w-[22px] h-[22px] text-curio-accent" strokeWidth={1.6} aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-[13px] font-semibold text-curio-ink truncate">{r.file.name}</p>
                <p className="text-[11px] text-curio-muted">
                  {TYPE_LABEL[r.file.type] ?? "File"}
                  {r.file.sizeBytes ? ` · ${formatFileSize(r.file.sizeBytes)}` : ""} · Student upload
                </p>
              </div>
            </div>
            <a
              href={r.fileUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-3 h-[40px] flex items-center justify-center gap-2 rounded-[10px] border border-[#E2E5F0] text-curio-primary text-[14px] font-semibold transition-colors hover:bg-[#F1F2FC]"
            >
              <ExternalLink className="w-4 h-4" aria-hidden="true" />
              View Material
            </a>
          </Card>

          {status === "pending" ? (
            <>
              <div>
                <div className="flex items-center justify-between">
                  <label htmlFor="review-feedback" className="text-[13px] font-semibold text-curio-ink">
                    Feedback (optional)
                  </label>
                  <span className="text-[11px] text-red-500">Required if declining</span>
                </div>
                <textarea
                  id="review-feedback"
                  rows={3}
                  value={feedback}
                  onChange={(e) => (setFeedback(e.target.value), setFormError(""))}
                  maxLength={1000}
                  placeholder={`Add a note for ${r.student.name}...`}
                  className="mt-1.5 w-full px-3.5 py-3 rounded-[14px] bg-white border border-[#E2E5F0] text-[14px] text-curio-ink placeholder:text-curio-muted outline-none resize-y focus:border-curio-accent focus:ring-[3px] focus:ring-curio-accent/15"
                />
              </div>
              <p className="text-[12px] text-curio-muted">
                Approve to make this material public within this course. Decline to keep it private and return your feedback to {firstName}.
              </p>

              <div>
                <p className="text-[13px] font-semibold text-curio-ink">Approval scope · choose one</p>
                <Card role="radiogroup" className="mt-1.5 px-3 py-2.5 space-y-2.5">
                  <Checkbox label="Allow only this time" checked={scope === "once"} onChange={() => setScope("once")} />
                  <Checkbox label="Allow all future uploads from this account" checked={scope === "always"} onChange={() => setScope("always")} />
                </Card>
              </div>

              {formError && (
                <p role="alert" className="text-[13px] text-red-500">
                  {formError}
                </p>
              )}

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => decide("decline")}
                  disabled={Boolean(submitting)}
                  className="h-[50px] inline-flex items-center justify-center gap-2 rounded-[14px] border-[1.5px] border-[#D63A4A] bg-white text-[#D63A4A] text-[15.5px] font-semibold transition-colors hover:bg-[#FCEBEC] disabled:opacity-60"
                >
                  {submitting === "decline" ? <LoaderCircle className="w-4 h-4 animate-spin" /> : <X className="w-4 h-4" aria-hidden="true" />}
                  Decline
                </button>
                <button
                  type="button"
                  onClick={() => decide("approve")}
                  disabled={Boolean(submitting)}
                  className="h-[50px] inline-flex items-center justify-center gap-2 rounded-[14px] bg-curio-primary text-white text-[15.5px] font-semibold transition-colors hover:bg-curio-accent disabled:opacity-60"
                >
                  {submitting === "approve" ? <LoaderCircle className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" aria-hidden="true" />}
                  Approve
                </button>
              </div>
            </>
          ) : (
            <Card className="px-4 py-3.5 text-[13.5px] text-curio-ink motion-safe:animate-fadeIn">
              {status === "approved"
                ? `Approved — “${r.title}” is now available to the class. ${firstName} has been notified.`
                : `Declined — the upload stays private and ${firstName} has received your note.`}
              {r.feedback && !decided && <p className="mt-1 text-curio-muted">Your note: {r.feedback}</p>}
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
