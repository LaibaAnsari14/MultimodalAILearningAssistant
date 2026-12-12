"use client";

import { useCallback } from "react";
import { CircleCheck, HelpCircle, Lightbulb } from "lucide-react";

import ROUTES from "@/config/routes";
import examService from "@/services/examService";
import useAsyncData from "@/hooks/useAsyncData";
import useStudyTimer from "@/hooks/useStudyTimer";

import Card from "@/components/ui/Card";
import PageHeader from "@/components/ui/PageHeader";
import ErrorState from "@/components/ui/ErrorState";

/**
 * Screen: Exam summary — revision notes for the topics every teacher of the
 * course has taught (mid-term or final exam weeks).
 */
export default function ExamSummaryScreen({ summaryId }) {
  const fetchSummary = useCallback(() => examService.getSummary(summaryId), [summaryId]);
  const { data: s, loading, error, reload } = useAsyncData(fetchSummary);
  useStudyTimer("summary", { courseId: s?.course.id, enabled: Boolean(s) });

  return (
    <div className="max-w-[960px] mx-auto px-5 md:px-8 pt-5 lg:pt-9 pb-10">
      <PageHeader
        title={s ? `${s.label} summary` : "Exam summary"}
        subtitle={s ? `${s.course.title} · weeks ${s.fromWeek}–${s.toWeek}` : undefined}
        fallbackHref={s ? ROUTES.examPrep(s.course.id, s.exam) : ROUTES.examPrep()}
      />

      {loading && !s ? (
        <div className="mt-5 space-y-3" aria-busy="true">
          {[90, 160, 120, 120].map((h, i) => (
            <div key={i} className="rounded-[16px] bg-[#E1E4F0] animate-pulse" style={{ height: h }} />
          ))}
        </div>
      ) : error && !s ? (
        <ErrorState title="Couldn’t load this summary" message={error.message} onRetry={reload} />
      ) : (
        <div className="mt-5 space-y-3 lg:space-y-4">
          <Card className="px-4 py-3.5 lg:px-5 lg:py-4 motion-safe:animate-fadeUp">
            <h2 className="text-[17px] lg:text-[19px] text-curio-ink">Overview</h2>
            <p className="mt-1 text-[13.5px] lg:text-[14.5px] leading-[20px] lg:leading-[22px] text-curio-ink/90">{s.overview}</p>
            {s.materials.length > 0 && (
              <p className="mt-2 text-[12px] text-curio-muted">
                From: <span className="text-curio-ink">{s.materials.join(" · ")}</span>
              </p>
            )}
            {s.commonTopics.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {s.commonTopics.map((t) => (
                  <span key={t} className="px-2.5 py-1 rounded-full bg-[#DDF5EC] text-[#11845B] text-[11.5px] font-semibold">
                    {t}
                  </span>
                ))}
              </div>
            )}
          </Card>

          {s.topics.length > 0 && (
            <div className="grid gap-3 lg:gap-4 lg:grid-cols-2 lg:items-start">
              {s.topics.map((t, i) => (
                <Card
                  key={`${t.name}-${i}`}
                  className="px-4 py-3.5 lg:px-5 motion-safe:animate-fadeUp"
                  style={{ animationDelay: `${60 + i * 40}ms` }}
                >
                  <h3 className="text-[15px] lg:text-[16px] font-bold text-curio-accent">{t.name}</h3>
                  <ul className="mt-1.5 space-y-1.5">
                    {t.points.map((p) => (
                      <li key={p} className="flex items-start gap-2 text-[13px] lg:text-[14px] text-curio-ink">
                        <CircleCheck className="w-[14px] h-[14px] mt-[3px] text-[#11845B] flex-shrink-0" aria-hidden="true" />
                        {p}
                      </li>
                    ))}
                  </ul>
                </Card>
              ))}
            </div>
          )}

          {s.keyDefinitions.length > 0 && (
            <Card className="px-4 py-3.5 lg:px-5">
              <h2 className="text-[17px] lg:text-[19px] text-curio-ink">Key definitions</h2>
              <ol className="mt-2 space-y-2">
                {s.keyDefinitions.map((d, i) => (
                  <li key={d} className="flex items-start gap-2.5 text-[13px] lg:text-[14px] text-curio-ink">
                    <span className="mt-[1px] w-[18px] h-[18px] rounded-[5px] bg-[#E4E6F8] text-curio-accent text-[10px] font-bold flex items-center justify-center flex-shrink-0">
                      {i + 1}
                    </span>
                    {d}
                  </li>
                ))}
              </ol>
            </Card>
          )}

          {s.formulas.length > 0 && (
            <div className="grid gap-3 lg:grid-cols-2">
              {s.formulas.map((f) => (
                <Card key={f.expression} className="px-4 py-3">
                  <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#E4E6F8] text-curio-accent text-[10px] font-bold uppercase tracking-wide">
                    Formula
                  </span>
                  <p className="mt-1.5 font-mono text-[13px] lg:text-[14px] text-curio-accent">{f.expression}</p>
                  {f.note && <p className="mt-0.5 text-[11.5px] text-curio-muted">{f.note}</p>}
                </Card>
              ))}
            </div>
          )}

          <div className="grid gap-3 lg:gap-4 lg:grid-cols-2 lg:items-start">
            {s.examTips.length > 0 && (
              <section className="rounded-[16px] bg-[#FCEFD8] px-4 py-3.5 lg:px-5">
                <h2 className="flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-wide text-[#B7791F]">
                  <Lightbulb className="w-4 h-4" aria-hidden="true" /> Exam tips
                </h2>
                <ul className="mt-2 space-y-1.5">
                  {s.examTips.map((t) => (
                    <li key={t} className="text-[13px] lg:text-[14px] text-curio-ink">
                      • {t}
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {s.likelyQuestions.length > 0 && (
              <section className="rounded-[16px] bg-[#DDF3EC] px-4 py-3.5 lg:px-5">
                <h2 className="flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-wide text-[#11845B]">
                  <HelpCircle className="w-4 h-4" aria-hidden="true" /> Likely exam questions
                </h2>
                <ol className="mt-2 space-y-1.5 list-decimal pl-5">
                  {s.likelyQuestions.map((q) => (
                    <li key={q} className="text-[13px] lg:text-[14px] text-curio-ink">
                      {q}
                    </li>
                  ))}
                </ol>
              </section>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
