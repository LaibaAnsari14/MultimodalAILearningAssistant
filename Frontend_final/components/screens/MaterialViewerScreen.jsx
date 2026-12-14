/* eslint-disable @next/next/no-img-element */
"use client";

import { useCallback, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Bookmark, Download, ExternalLink, LoaderCircle } from "lucide-react";

import ROUTES from "@/config/routes";
import materialsService from "@/services/materialsService";
import useAsyncData from "@/hooks/useAsyncData";
import useStudyTimer from "@/hooks/useStudyTimer";
import { formatFileSize, formatUploadMeta, formatUploader } from "@/lib/format";

import Card from "@/components/ui/Card";
import PageHeader from "@/components/ui/PageHeader";
import ErrorState from "@/components/ui/ErrorState";
import MaterialTypeIcon from "@/components/materials/MaterialTypeIcon";

/** Can the browser show this file inline? */
function previewKind(file) {
  if (!file) return "none";
  if (file.previewUrl) return "office"; // docx / pptx, converted to PDF by the server
  if (file.mime === "application/pdf") return "pdf";
  if (file.mime.startsWith("image/")) return "image";
  if (file.mime.startsWith("audio/")) return "audio";
  if (file.mime.startsWith("text/") || file.name.endsWith(".md")) return "text";
  return "download";
}

/**
 * Screen: Material viewer (web view)
 * Opens a learning material inline (PDF, images, audio, notes) with
 * bookmark + download. Time spent here counts as study time.
 */
export default function MaterialViewerScreen({ materialId }) {
  // ?page=N (from a tutor citation) opens PDFs and slide previews at that page.
  const page = Number(useSearchParams().get("page")) || null;
  const atPage = (url) => (page && url ? `${url}#page=${page}` : url);
  const fetchMaterial = useCallback(() => materialsService.getMaterial(materialId), [materialId]);
  const { data: m, loading, error, reload } = useAsyncData(fetchMaterial);
  const [bookmarked, setBookmarked] = useState(null);

  useStudyTimer("reading", { materialId, enabled: Boolean(m) });

  const isBookmarked = bookmarked ?? m?.bookmarked ?? false;
  const toggleBookmark = async () => {
    const next = !isBookmarked;
    setBookmarked(next);
    try {
      await materialsService.setBookmark(materialId, next);
    } catch {
      setBookmarked(!next);
    }
  };

  const primary = m?.files?.[0];
  const kind = previewKind(primary);
  // First open of an Office file waits for the server-side conversion (a few seconds).
  const [previewLoaded, setPreviewLoaded] = useState(false);

  return (
    <div className="max-w-[1100px] mx-auto px-5 md:px-8 pt-5 lg:pt-9 pb-10">
      <PageHeader
        title={m?.title ?? "Material"}
        subtitle={m?.course ? `${m.course.code} · ${m.course.title}` : undefined}
        backHref={m?.course ? ROUTES.courseMaterials(m.course.id) : ROUTES.materials}
      />

      {loading && !m ? (
        <div className="mt-5 h-[70vh] rounded-[16px] bg-[#E1E4F0] animate-pulse" aria-busy="true" />
      ) : error && !m ? (
        <ErrorState title="Couldn’t open this material" message={error.message} onRetry={reload} />
      ) : (
        <div className="mt-5 space-y-4">
          <Card className="flex flex-wrap items-center gap-3 px-3.5 py-3 lg:px-5">
            <MaterialTypeIcon type={m.type} />
            <div className="flex-1 min-w-0">
              <p className="text-[13px] lg:text-[14px] text-curio-accent">{formatUploader(m.uploader)}</p>
              <p className="text-[11.5px] lg:text-[12.5px] text-curio-muted">
                {formatUploadMeta(m)}
                {m.sizeBytes ? ` · ${formatFileSize(m.sizeBytes)}` : ""}
              </p>
            </div>
            <button
              type="button"
              onClick={toggleBookmark}
              aria-pressed={isBookmarked}
              className="h-[38px] px-3.5 inline-flex items-center gap-1.5 rounded-[10px] border border-[#E2E5F0] bg-white text-[13px] font-semibold text-curio-accent transition-all hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent"
            >
              <Bookmark className={`w-4 h-4 ${isBookmarked ? "fill-current" : ""}`} strokeWidth={1.9} aria-hidden="true" />
              {isBookmarked ? "Saved" : "Bookmark"}
            </button>
            {primary?.previewUrl && (
              <a
                href={primary.previewUrl}
                target="_blank"
                rel="noreferrer"
                className="h-[38px] px-3.5 inline-flex items-center gap-1.5 rounded-[10px] border border-[#E2E5F0] bg-white text-[13px] font-semibold text-curio-accent transition-all hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent"
              >
                <ExternalLink className="w-4 h-4" aria-hidden="true" />
                Open
              </a>
            )}
            {primary && (
              <a
                href={primary.url}
                target="_blank"
                rel="noreferrer"
                className="h-[38px] px-3.5 inline-flex items-center gap-1.5 rounded-[10px] bg-curio-primary text-white text-[13px] font-semibold transition-colors hover:bg-curio-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent focus-visible:ring-offset-2"
              >
                {kind === "download" || kind === "office" ? <Download className="w-4 h-4" aria-hidden="true" /> : <ExternalLink className="w-4 h-4" aria-hidden="true" />}
                {kind === "download" || kind === "office" ? "Download" : "Open"}
              </a>
            )}
          </Card>

          {m.status !== "indexed" && (
            <p className="rounded-[12px] bg-[#FCEFD8] px-4 py-2.5 text-[12.5px] text-curio-ink">
              {m.status === "failed" ? `Processing failed: ${m.error}` : "This material is still being processed for AI features (tutor, summaries, quizzes)."}
            </p>
          )}

          <Card className="overflow-hidden">
            {kind === "office" ? (
              <div className="relative">
                {!previewLoaded && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-white text-[13px] text-curio-muted" aria-live="polite">
                    <LoaderCircle className="w-6 h-6 animate-spin text-curio-accent" aria-hidden="true" />
                    Preparing preview…
                  </div>
                )}
                <iframe src={atPage(primary.previewUrl)} title={m.title} onLoad={() => setPreviewLoaded(true)} className="w-full h-[75vh] bg-white" />
              </div>
            ) : kind === "pdf" || kind === "text" ? (
              <iframe src={kind === "pdf" ? atPage(primary.url) : primary.url} title={m.title} className="w-full h-[75vh] bg-white" />
            ) : kind === "image" ? (
              <div className="p-3 grid gap-3 sm:grid-cols-2">
                {m.files.map((f) => (
                  <a key={f.index} href={f.url} target="_blank" rel="noreferrer" className="block rounded-[10px] overflow-hidden border border-[#E6E8F2]">
                    <img src={f.url} alt={`${m.title} — ${f.index + 1}`} className="w-full h-auto" />
                  </a>
                ))}
              </div>
            ) : kind === "audio" ? (
              <div className="p-6">
                <audio controls src={primary.url} className="w-full" />
              </div>
            ) : (
              <p className="p-8 text-center text-[14px] text-curio-muted">
                This file type can’t be previewed in the browser — use <strong>Download</strong> to open it.
              </p>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
