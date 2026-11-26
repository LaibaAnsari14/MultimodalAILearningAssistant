"use client";

import { useCallback } from "react";
import Link from "next/link";
import { ArrowRight, ListChecks, RotateCcw, Target, Trophy } from "lucide-react";

import ROUTES from "@/config/routes";
import quizService from "@/services/quizService";
import useAsyncData from "@/hooks/useAsyncData";
import { formatClipLength } from "@/lib/format";

import Card from "@/components/ui/Card";
import PageHeader from "@/components/ui/PageHeader";
import ErrorState from "@/components/ui/ErrorState";
import ProgressRing from "@/components/charts/ProgressRing";
import MiniBarChart from "@/components/charts/MiniBarChart";

/** Score band -> badge text. */
function badgeFor(percent) {
  if (percent >= 90) return "Excellent work";
  if (percent >= 70) return "Great progress";
  if (percent >= 50) return "Keep going";
  return "Let’s revise";
}

/**
 * Screen: Quiz complete (web view)
 * Score ring, accuracy/time, strong vs. weak topics, per-topic chart, next step.
 */
export default function QuizResultsScreen({ quizId }) {
  const fetchResult = useCallback(() => quizService.getResult(quizId), [quizId]);
  const { data: r, loading, error, reload } = useAsyncData(fetchResult);

  const percent = r ? Math.round((r.correct / r.total) * 100) : 0;
  const best = r ? r.topics.reduce((bi, t, i, all) => (t.accuracyPercent > all[bi].accuracyPercent ? i : bi), 0) : -1;

  return (
    <div className="max-w-[960px] mx-auto px-5 md:px-8 pt-5 lg:pt-9 pb-10">
      <PageHeader
        title="Quiz complete"
        subtitle={r ? `${r.title} · ${r.total} questions` : undefined}
        fallbackHref={ROUTES.practice}
      />

      {loading && !r ? (
        <div className="mt-5 space-y-3" aria-busy="true">
          {[130, 52, 70, 140].map((h, i) => (
            <div key={i} className="rounded-[16px] bg-[#E1E4F0] animate-pulse" style={{ height: h }} />
          ))}
        </div>
      ) : error && !r ? (
        <ErrorState title="Couldn’t load your result" message={error.message} onRetry={reload} />
      ) : (
        <div className="mt-5 grid gap-3 lg:gap-4 lg:grid-cols-2 lg:items-start">
          <div className="space-y-3 lg:space-y-4">
            <section className="flex items-center gap-4 lg:gap-6 rounded-[18px] bg-[#24287A] px-4 py-4 lg:px-6 lg:py-6 text-white shadow-[0_14px_30px_-18px_rgba(36,40,122,0.8)] motion-safe:animate-fadeUp">
              <ProgressRing percent={percent} size={104} stroke={9} label="Quiz score">
                <span className="text-[22px] font-bold leading-none">
                  {r.correct}/{r.total}
                </span>
                <span className="mt-0.5 text-[9px] uppercase tracking-wide text-[#CAD0EE]">Score</span>
              </ProgressRing>
              <div>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#D2F5F2] text-[#0B8C83] text-[10.5px] font-bold uppercase tracking-wide">
                  <Trophy className="w-[13px] h-[13px]" strokeWidth={2} aria-hidden="true" />
                  {badgeFor(percent)}
                </span>
                <p className="mt-2 text-[20px] lg:text-[24px] font-bold">You scored {percent}%</p>
              </div>
            </section>

            <div className="grid grid-cols-2 gap-2.5 lg:gap-4 motion-safe:animate-fadeUp" style={{ animationDelay: "60ms" }}>
              <Card className="px-3 py-2.5 lg:px-4 lg:py-3">
                <p className="text-[19px] lg:text-[22px] font-bold text-curio-ink">{percent}%</p>
                <p className="text-[11px] lg:text-[12px] text-curio-muted">Accuracy</p>
              </Card>
              <Card className="px-3 py-2.5 lg:px-4 lg:py-3">
                <p className="text-[19px] lg:text-[22px] font-bold text-curio-ink">
                  {formatClipLength(r.timeSeconds).padStart(5, "0")}
                </p>
                <p className="text-[11px] lg:text-[12px] text-curio-muted">Time</p>
              </Card>
            </div>

            <div className="grid grid-cols-2 gap-2.5 lg:gap-4 motion-safe:animate-fadeUp" style={{ animationDelay: "120ms" }}>
              <div className="rounded-[16px] bg-[#DDF3EC] px-3.5 py-3 lg:px-4 lg:py-4">
                <p className="text-[10.5px] lg:text-[11.5px] font-bold uppercase tracking-wide text-[#13866A]">Strong</p>
                <p className="mt-1.5 text-[12.5px] lg:text-[13.5px] leading-[18px] text-curio-ink">
                  {r.strong.length ? r.strong.join(" · ") : "Keep practising to build strengths"}
                </p>
              </div>
              <div className="rounded-[16px] bg-[#FCEFD8] px-3.5 py-3 lg:px-4 lg:py-4">
                <p className="text-[10.5px] lg:text-[11.5px] font-bold uppercase tracking-wide text-[#B7791F]">
                  Needs revision
                </p>
                <p className="mt-1.5 text-[12.5px] lg:text-[13.5px] leading-[18px] text-curio-ink">
                  {r.needsRevision.length ? r.needsRevision.join(" · ") : "Nothing flagged — nice!"}
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-3 lg:space-y-4">
            <Card className="px-4 pt-3.5 pb-3 lg:px-5 lg:pt-4 motion-safe:animate-fadeUp" style={{ animationDelay: "180ms" }}>
              <h2 className="text-[17px] lg:text-[19px] text-curio-ink">Topic performance</h2>
              <div className="mt-3">
                <MiniBarChart
                  data={r.topics.map((t) => ({ label: t.shortLabel, title: t.name, value: t.accuracyPercent }))}
                  max={100}
                  format={(v) => `${v}%`}
                  barClassName="bg-[#CDD0EE]"
                  highlightClassName="bg-curio-primary"
                  highlight={[best]}
                  caption="Accuracy by topic (percent correct)"
                  height={80}
                  barWidthClassName="w-[11px] lg:w-[14px]"
                />
              </div>
            </Card>

            {r.recommendation && (
              <Link
                href={ROUTES.revise(r.recommendation.topicId)}
                className="group flex items-center gap-2.5 rounded-[12px] bg-[#E4E6F8] px-3.5 py-3 text-[12px] lg:text-[13px] text-curio-ink transition-colors hover:bg-[#DADDF5] motion-safe:animate-fadeUp focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent"
                style={{ animationDelay: "240ms" }}
              >
                <Target className="w-[17px] h-[17px] text-curio-accent flex-shrink-0" strokeWidth={1.8} aria-hidden="true" />
                <span className="flex-1">{r.recommendation.text}</span>
                <ArrowRight
                  className="w-[16px] h-[16px] text-curio-accent transition-transform group-hover:translate-x-0.5"
                  strokeWidth={2}
                  aria-hidden="true"
                />
              </Link>
            )}

            <div className="grid grid-cols-2 gap-2.5 lg:gap-4 motion-safe:animate-fadeUp" style={{ animationDelay: "300ms" }}>
              <Link
                href={ROUTES.quizReview(r.id)}
                className="h-[48px] lg:h-[52px] inline-flex items-center justify-center gap-2 rounded-[12px] bg-curio-primary text-white text-[15px] lg:text-[16px] font-bold transition-all hover:bg-curio-accent active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent focus-visible:ring-offset-2"
              >
                <ListChecks className="w-[18px] h-[18px]" strokeWidth={1.9} aria-hidden="true" />
                Review answers
              </Link>
              <Link
                href={ROUTES.quiz()}
                className="h-[48px] lg:h-[52px] inline-flex items-center justify-center gap-2 rounded-[12px] bg-white border border-[#E2E5F0] text-curio-ink text-[15px] lg:text-[16px] font-bold transition-all hover:shadow-md active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent"
              >
                <RotateCcw className="w-[17px] h-[17px]" strokeWidth={1.9} aria-hidden="true" />
                Try again
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
