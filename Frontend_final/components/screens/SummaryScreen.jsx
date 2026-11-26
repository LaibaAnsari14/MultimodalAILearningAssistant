"use client";

import { useCallback, useState } from "react";
import { Check } from "lucide-react";

import ROUTES from "@/config/routes";
import summaryService from "@/services/summaryService";
import useAsyncData from "@/hooks/useAsyncData";
import useStudyTimer from "@/hooks/useStudyTimer";

import Card from "@/components/ui/Card";
import PageHeader from "@/components/ui/PageHeader";
import ErrorState from "@/components/ui/ErrorState";

/** Key concepts shown before expanding. */
const CONCEPT_PREVIEW = 3;

/**
 * Screen: Summary view (web view)
 * Renders whichever sections the summary contains (short summaries omit some).
 * "Important points" can be ticked / unticked while revising (kept for this visit).
 */
export default function SummaryScreen({ summaryId }) {
  const fetchSummary = useCallback(() => summaryService.get(summaryId), [summaryId]);
  const { data: s, loading, error, reload } = useAsyncData(fetchSummary);
  const [showAllConcepts, setShowAllConcepts] = useState(false);
  useStudyTimer("summary", { materialId: s?.material.id, enabled: Boolean(s) });
  const [unticked, setUnticked] = useState(() => new Set()); // points start ticked, as in the design

  const title = s ? (s.style === "short" ? "Short Summary" : "Detailed Summary") : "Summary";

  const togglePoint = (i) =>
    setUnticked((prev) => {
      const next = new Set(prev);
      next.has(i) ? next.delete(i) : next.add(i);
      return next;
    });

  return (
    <div className="max-w-[960px] mx-auto px-5 md:px-8 pt-5 lg:pt-9 pb-10">
      <PageHeader title={title} fallbackHref={ROUTES.practice} />

      {loading && !s ? (
        <div className="mt-5 space-y-3" aria-busy="true">
          {[44, 96, 140, 90].map((h, i) => (
            <div key={i} className="rounded-[16px] bg-[#E1E4F0] animate-pulse" style={{ height: h }} />
          ))}
        </div>
      ) : error && !s ? (
        <ErrorState title="Couldn’t load this summary" message={error.message} onRetry={reload} />
      ) : (
        <div className="mt-5 space-y-3 lg:space-y-4">
          <Card className="px-4 py-3 lg:px-5 lg:py-4 motion-safe:animate-fadeUp">
            <p className="text-[15px] lg:text-[17px] font-bold text-curio-ink">{s.material.title}</p>
          </Card>

          <div className="grid gap-3 lg:gap-4 lg:grid-cols-2 lg:items-start">
            <Card className="px-4 py-3.5 lg:px-5 lg:py-4 motion-safe:animate-fadeUp" style={{ animationDelay: "60ms" }}>
              <h2 className="text-[17px] lg:text-[19px] text-curio-ink">Overview</h2>
              <p className="mt-1 text-[13px] lg:text-[14.5px] leading-[19px] lg:leading-[22px] text-curio-ink/90">
                {s.overview}
              </p>
            </Card>

            {s.keyConcepts.length > 0 && (
              <Card className="px-4 py-3.5 lg:px-5 lg:py-4 motion-safe:animate-fadeUp" style={{ animationDelay: "120ms" }}>
                <div className="flex items-baseline justify-between gap-3">
                  <h2 className="text-[17px] lg:text-[19px] text-curio-ink">Key concepts</h2>
                  {s.keyConcepts.length > CONCEPT_PREVIEW ? (
                    <button
                      type="button"
                      onClick={() => setShowAllConcepts((v) => !v)}
                      aria-expanded={showAllConcepts}
                      className="text-[12px] lg:text-[13px] font-bold text-curio-accent rounded hover:underline underline-offset-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent"
                    >
                      {showAllConcepts ? "Show fewer" : `${s.keyConcepts.length} concepts`}
                    </button>
                  ) : (
                    <span className="text-[12px] lg:text-[13px] font-bold text-curio-accent">
                      {s.keyConcepts.length} concepts
                    </span>
                  )}
                </div>
                <ol className="mt-2 space-y-2">
                  {(showAllConcepts ? s.keyConcepts : s.keyConcepts.slice(0, CONCEPT_PREVIEW)).map((c, i) => (
                    <li key={c} className="flex items-start gap-2.5 text-[13px] lg:text-[14px] text-curio-ink">
                      <span className="mt-[1px] w-[18px] h-[18px] rounded-[5px] bg-[#E4E6F8] text-curio-accent text-[10px] font-bold flex items-center justify-center flex-shrink-0">
                        {i + 1}
                      </span>
                      {c}
                    </li>
                  ))}
                </ol>
              </Card>
            )}
          </div>

          {(s.formula || s.examTip) && (
            <div className="grid grid-cols-2 gap-3 lg:gap-4 motion-safe:animate-fadeUp" style={{ animationDelay: "180ms" }}>
              {s.formula && (
                <Card className={`px-3.5 py-3 lg:px-5 lg:py-4 ${s.examTip ? "" : "col-span-2"}`}>
                  <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#E4E6F8] text-curio-accent text-[10px] lg:text-[11px] font-bold uppercase tracking-wide">
                    Formula
                  </span>
                  <p className="mt-1.5 font-mono text-[12.5px] lg:text-[14px] text-curio-accent">{s.formula.expression}</p>
                  {s.formula.note && <p className="mt-0.5 text-[11px] lg:text-[12px] text-curio-muted">{s.formula.note}</p>}
                </Card>
              )}
              {s.examTip && (
                <div className={`rounded-[16px] bg-[#FCEFD8] px-3.5 py-3 lg:px-5 lg:py-4 ${s.formula ? "" : "col-span-2"}`}>
                  <p className="text-[10.5px] lg:text-[11.5px] font-bold uppercase tracking-wide text-[#B7791F]">Exam tip</p>
                  <p className="mt-1.5 text-[12px] lg:text-[13.5px] leading-[17px] lg:leading-[20px] text-curio-ink">{s.examTip}</p>
                </div>
              )}
            </div>
          )}

          <div className="grid gap-3 lg:gap-4 lg:grid-cols-2 lg:items-start">
            {s.importantPoints.length > 0 && (
              <section
                className="rounded-[16px] bg-[#DDF3EC] px-4 py-3.5 lg:px-5 lg:py-4 motion-safe:animate-fadeUp"
                style={{ animationDelay: "240ms" }}
              >
                <h2 className="text-[17px] lg:text-[19px] text-curio-ink">Important points</h2>
                <ul className="mt-2 space-y-2">
                  {s.importantPoints.map((p, i) => {
                    const done = !unticked.has(i);
                    return (
                      <li key={p}>
                        <button
                          type="button"
                          role="checkbox"
                          aria-checked={done}
                          onClick={() => togglePoint(i)}
                          className="flex items-center gap-2.5 text-left text-[14.5px] lg:text-[15.5px] text-curio-ink rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent"
                        >
                          <span
                            aria-hidden="true"
                            className={`w-[20px] h-[20px] rounded-[5px] flex items-center justify-center flex-shrink-0 border-[1.5px] transition-colors ${
                              done ? "bg-curio-primary border-curio-primary text-white" : "bg-white border-[#9FD3C1]"
                            }`}
                          >
                            {done && <Check className="w-[13px] h-[13px]" strokeWidth={3} />}
                          </span>
                          {p}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}

            {s.examples.length > 0 && (
              <Card className="px-4 py-3.5 lg:px-5 lg:py-4 motion-safe:animate-fadeUp" style={{ animationDelay: "300ms" }}>
                <h2 className="text-[15.5px] lg:text-[17px] font-bold text-curio-ink">Examples</h2>
                <ol className="mt-2 space-y-2">
                  {s.examples.map((ex, i) => (
                    <li key={ex.title}>
                      <p className="text-[12.5px] lg:text-[13.5px] font-bold text-curio-accent">
                        {i + 1}. {ex.title}
                      </p>
                      {ex.lines.map((line) => (
                        <p key={line} className="text-[12px] lg:text-[13px] leading-[17px] lg:leading-[19px] text-curio-ink">
                          {line}
                        </p>
                      ))}
                    </li>
                  ))}
                </ol>
              </Card>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
