"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { BrainCircuit, Check, CircleAlert, CircleCheck, Database, ExternalLink, ScanText, Sparkles } from "lucide-react";

import ROUTES from "@/config/routes";
import teacherService from "@/services/teacherService";
import { formatFileSize } from "@/lib/format";

import Card from "@/components/ui/Card";
import PageHeader from "@/components/ui/PageHeader";
import ErrorState from "@/components/ui/ErrorState";
import ProgressRing from "@/components/charts/ProgressRing";

const POLL_MS = 2000;
const STAGE_ORDER = ["uploaded", "extracting", "analyzing", "indexing", "indexed"];
const STAGE_TEXT = {
  uploaded: "Securing your upload…",
  extracting: "Reading text and running OCR…",
  analyzing: "Understanding concepts and examples…",
  indexing: "Building the searchable knowledge index…",
  indexed: "Ready for students — tutor, summaries and quizzes can use it now.",
  failed: "Processing failed.",
};

/**
 * Teacher screen 04: Material processing — live pipeline status (polls the API).
 * Uploaded -> Text extraction & OCR -> Content analysis -> Searchable knowledge.
 */
export default function MaterialProcessingScreen({ materialId }) {
  const [status, setStatus] = useState(null);
  const [error, setError] = useState(null);
  const timer = useRef(null);

  useEffect(() => {
    let active = true;
    const poll = async () => {
      try {
        const s = await teacherService.getStatus(materialId);
        if (!active) return;
        setStatus(s);
        if (s.status !== "indexed" && s.status !== "failed") timer.current = setTimeout(poll, POLL_MS);
      } catch (err) {
        if (active) setError(err);
      }
    };
    poll();
    return () => {
      active = false;
      clearTimeout(timer.current);
    };
  }, [materialId]);

  if (error && !status) {
    return (
      <div className="max-w-[760px] mx-auto px-5 md:px-8 pt-5 lg:pt-9">
        <PageHeader title="Preparing your material" fallbackHref={ROUTES.teacher.home} />
        <ErrorState title="Couldn’t load the status" message={error.message} />
      </div>
    );
  }

  const failed = status?.status === "failed";
  const stageIndex = status ? (failed ? -1 : STAGE_ORDER.indexOf(status.stage)) : 0;
  const steps = [
    {
      title: "File uploaded",
      detail: status?.sizeBytes ? `${formatFileSize(status.sizeBytes)} secured` : "Secured on the server",
      icon: CircleCheck,
      doneAt: 1,
    },
    {
      title: "Text extraction & OCR",
      detail: status?.totalPages ? `${status.totalPages} pages - ${status.wordCount ?? 0} words` : "Reading pages, slides and scans",
      icon: ScanText,
      doneAt: 2,
    },
    { title: "Content analysis", detail: "Identifying concepts and relationships", icon: BrainCircuit, doneAt: 3 },
    { title: "Searchable knowledge", detail: "Creating semantic index", icon: Database, doneAt: 4 },
  ];

  return (
    <div className="max-w-[760px] mx-auto px-5 md:px-8 pt-5 lg:pt-9 pb-10">
      <PageHeader title="Preparing your material" subtitle={status?.subtitle || status?.title} fallbackHref={ROUTES.teacher.home} />

      <div className="mt-6 flex flex-col items-center text-center" aria-live="polite">
        <ProgressRing
          percent={status?.progressPercent ?? 5}
          size={116}
          stroke={10}
          color={failed ? "#D63A4A" : "#2F3192"}
          trackColor="#E1E3FA"
          label="Processing progress"
        >
          {failed ? (
            <CircleAlert className="w-9 h-9 text-[#D63A4A]" strokeWidth={1.5} aria-hidden="true" />
          ) : (
            <Sparkles className="w-9 h-9 text-curio-primary" strokeWidth={1.4} aria-hidden="true" />
          )}
        </ProgressRing>
        <p className="mt-3 text-[30px] text-curio-ink">{status?.progressPercent ?? 0}%</p>
        <p className="text-[15px] text-curio-muted">{failed ? status.error : STAGE_TEXT[status?.stage] ?? "Starting…"}</p>
        {status?.note && <p className="mt-1 text-[12px] text-curio-muted">{status.note}</p>}
      </div>

      <ol className="mt-7 space-y-2.5">
        {steps.map((s, i) => {
          const done = stageIndex >= s.doneAt || status?.status === "indexed";
          const current = !done && !failed && stageIndex === i; // the step currently being worked on
          const Icon = s.icon;
          return (
            <li key={s.title}>
              <Card
                className={`flex items-center gap-3 px-3 py-3 lg:px-4 transition-colors ${
                  current ? "!bg-[#E6E7F9] !border-[#CFD2F3]" : ""
                }`}
              >
                <span
                  className={`w-[38px] h-[38px] rounded-full flex items-center justify-center flex-shrink-0 ${
                    current ? "bg-curio-primary text-white" : done ? "bg-[#DDF3EC] text-[#13866A]" : "bg-curio-canvas text-curio-muted"
                  }`}
                >
                  <Icon className="w-[18px] h-[18px]" strokeWidth={1.7} aria-hidden="true" />
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block text-[15px] font-bold text-curio-ink">{s.title}</span>
                  <span className="block text-[11.5px] text-curio-muted">{s.detail}</span>
                </span>
                {done ? (
                  <Check className="w-[18px] h-[18px] text-[#13866A]" aria-label="Done" />
                ) : current ? (
                  <span className="text-[12px] font-semibold text-curio-primary">In progress</span>
                ) : null}
              </Card>
            </li>
          );
        })}
      </ol>

      {(status?.status === "indexed" || failed) && (
        <div className="mt-6 grid grid-cols-2 gap-3 motion-safe:animate-fadeUp">
          <a
            href={status.fileUrl}
            target="_blank"
            rel="noreferrer"
            className="h-[46px] inline-flex items-center justify-center gap-2 rounded-[12px] border border-curio-primary/70 bg-white text-curio-primary text-[14.5px] font-semibold hover:bg-[#F1F2FC]"
          >
            <ExternalLink className="w-4 h-4" aria-hidden="true" />
            Open file
          </a>
          <Link
            href={failed ? ROUTES.teacher.upload() : ROUTES.teacher.tracker()}
            className="h-[46px] inline-flex items-center justify-center rounded-[12px] bg-curio-primary text-white text-[14.5px] font-semibold hover:bg-curio-accent"
          >
            {failed ? "Try another upload" : "Go to topic tracker"}
          </Link>
        </div>
      )}
    </div>
  );
}
