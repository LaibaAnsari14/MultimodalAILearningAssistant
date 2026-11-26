"use client";

import { useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, LoaderCircle } from "lucide-react";

import ROUTES from "@/config/routes";
import useQuizSession from "@/hooks/useQuizSession";
import { formatClipLength } from "@/lib/format";

import PageHeader from "@/components/ui/PageHeader";
import PrimaryButton from "@/components/ui/PrimaryButton";
import StickyFooter from "@/components/ui/StickyFooter";
import ErrorState from "@/components/ui/ErrorState";

/**
 * Screen: Quiz in progress (web view)
 * One question at a time; answer can change until "Next question".
 * Keyboard: A–D / 1–4 select, Enter continues.
 */
export default function QuizScreen({ quizId }) {
  const router = useRouter();
  const onFinished = useCallback((id) => router.replace(ROUTES.quizResults(id)), [router]);
  const { session, question, selected, select, next, submitting, error, remaining } = useQuizSession(quizId, {
    onFinished,
  });

  useEffect(() => {
    if (!question) return undefined;
    const onKey = (e) => {
      if (e.target instanceof HTMLElement && ["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName)) return;
      const key = e.key.toUpperCase();
      const byLetter = question.options.find((o) => o.letter === key);
      const byNumber = question.options[Number(key) - 1];
      const option = byLetter ?? byNumber;
      if (option) select(option.id);
      if (e.key === "Enter" && selected !== null) next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [question, selected, select, next]);

  if (error) {
    return (
      <div className="max-w-[760px] mx-auto px-5 md:px-8 pt-5 lg:pt-9">
        <PageHeader title="Quiz" fallbackHref={ROUTES.practice} />
        <ErrorState title="Couldn’t load this quiz" message={error.message} />
      </div>
    );
  }

  const isLast = session && question && question.index + 1 >= session.total;
  const progress = session && question ? ((question.index + 1) / session.total) * 100 : 0;
  const lowTime = remaining !== null && remaining <= 60;

  return (
    <div className="max-w-[760px] mx-auto px-5 md:px-8 pt-5 lg:pt-9 min-h-[calc(100vh-88px)] lg:min-h-screen flex flex-col">
      <PageHeader
        title={session?.title ?? "Quiz"}
        subtitle={session ? `Adaptive difficulty · ${session.difficultyLabel}` : undefined}
        fallbackHref={ROUTES.practice}
      />

      {!session || !question ? (
        <div className="mt-6 space-y-3" aria-busy="true">
          <div className="h-3 rounded bg-[#E1E4F0] animate-pulse" />
          <div className="h-20 rounded-[14px] bg-[#E1E4F0] animate-pulse" />
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-[52px] rounded-[14px] bg-[#E1E4F0] animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="flex-1">
          <div className="mt-3 flex items-center justify-between text-[11.5px] lg:text-[12.5px] uppercase tracking-wide">
            <span className="text-curio-primary">
              Question {question.index + 1} of {session.total}
            </span>
            <span
              className={`font-mono normal-case ${lowTime ? "text-red-500 font-semibold" : "text-curio-ink"}`}
              aria-label={`Time remaining ${formatClipLength(remaining ?? 0)}`}
            >
              {formatClipLength(remaining ?? 0).padStart(5, "0")}
            </span>
          </div>
          <div
            className="mt-1.5 h-[7px] rounded-full bg-[#DCDFEC] overflow-hidden"
            role="progressbar"
            aria-label="Quiz progress"
            aria-valuemin={0}
            aria-valuemax={session.total}
            aria-valuenow={question.index + 1}
          >
            <div className="h-full rounded-full bg-curio-primary transition-[width] duration-500" style={{ width: `${progress}%` }} />
          </div>

          <div key={question.id} className="motion-safe:animate-fadeUp">
            <span className="mt-4 inline-block px-2.5 py-1 rounded-[6px] bg-[#E1E3FA] text-curio-primary text-[10.5px] lg:text-[11.5px] font-bold uppercase tracking-wide">
              {question.topic}
            </span>
            <h2 className="mt-3 text-[23px] leading-[30px] lg:text-[28px] lg:leading-[36px] text-curio-ink">{question.text}</h2>

            <div role="radiogroup" aria-label="Answer options" className="mt-4 space-y-2.5">
              {question.options.map((o) => {
                const active = selected === o.id;
                return (
                  <button
                    key={o.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => select(o.id)}
                    disabled={submitting}
                    className={`w-full flex items-center gap-3 px-3 py-3 lg:px-4 lg:py-3.5 text-left rounded-[14px] border transition-all duration-200
                      focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent ${
                        active
                          ? "bg-[#E1E3FA] border-curio-primary border-2 -m-px"
                          : "bg-white border-[#E2E5F0] hover:border-[#C9CDE3] hover:shadow-sm"
                      }`}
                  >
                    <span
                      className={`w-[26px] h-[26px] rounded-[6px] flex items-center justify-center flex-shrink-0 text-[11px] font-bold ${
                        active ? "bg-curio-primary text-white" : "bg-curio-canvas text-curio-muted"
                      }`}
                    >
                      {o.letter}
                    </span>
                    <span className="flex-1 text-[14.5px] lg:text-[15.5px] text-curio-ink">{o.label}</span>
                    {active && <Check className="w-[18px] h-[18px] text-curio-primary" strokeWidth={2} aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
            <p className="mt-3 text-[11.5px] lg:text-[12.5px] text-curio-muted">You can change your answer before continuing.</p>
          </div>
        </div>
      )}

      <StickyFooter>
        <PrimaryButton
          onClick={next}
          disabled={!question || selected === null || submitting}
          className="!h-[48px] lg:!h-[52px] inline-flex items-center justify-center gap-2.5"
        >
          {submitting ? (
            <LoaderCircle className="w-[18px] h-[18px] animate-spin" strokeWidth={2} aria-hidden="true" />
          ) : (
            <ArrowRight className="w-[18px] h-[18px]" strokeWidth={1.8} aria-hidden="true" />
          )}
          {isLast ? "Finish quiz" : "Next question"}
        </PrimaryButton>
      </StickyFooter>
    </div>
  );
}
