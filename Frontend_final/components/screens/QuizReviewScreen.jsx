"use client";

import { useCallback } from "react";
import { Check, X } from "lucide-react";

import ROUTES from "@/config/routes";
import quizService from "@/services/quizService";
import useAsyncData from "@/hooks/useAsyncData";

import Card from "@/components/ui/Card";
import PageHeader from "@/components/ui/PageHeader";
import ErrorState from "@/components/ui/ErrorState";

const LETTERS = ["A", "B", "C", "D", "E"];

/** Screen: Review answers — each question with your answer and the correct one. */
export default function QuizReviewScreen({ quizId }) {
  const fetchReview = useCallback(() => quizService.getReview(quizId), [quizId]);
  const { data, loading, error, reload } = useAsyncData(fetchReview);

  return (
    <div className="max-w-[760px] mx-auto px-5 md:px-8 pt-5 lg:pt-9 pb-10">
      <PageHeader title="Review answers" subtitle={data?.title} fallbackHref={ROUTES.quizResults(quizId)} />

      {loading && !data ? (
        <div className="mt-5 space-y-3" aria-busy="true">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-[180px] rounded-[16px] bg-[#E1E4F0] animate-pulse" />
          ))}
        </div>
      ) : error && !data ? (
        <ErrorState title="Couldn’t load the review" message={error.message} onRetry={reload} />
      ) : (
        <ol className="mt-5 space-y-3">
          {data.questions.map((q, i) => {
            const answeredRight = q.options.some((o) => o.correct && o.id === q.selectedOptionId);
            return (
              <li key={q.id}>
                <Card className="px-4 py-4 lg:px-5">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[11px] font-bold uppercase tracking-wide text-curio-primary">
                      Question {i + 1}
                      {q.topic ? ` · ${q.topic}` : ""}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                        q.selectedOptionId ? (answeredRight ? "bg-[#DDF3EC] text-[#13866A]" : "bg-[#FCE4E6] text-[#D63A4A]") : "bg-curio-canvas text-curio-muted"
                      }`}
                    >
                      {q.selectedOptionId ? (answeredRight ? "Correct" : "Incorrect") : "Not answered"}
                    </span>
                  </div>
                  <p className="mt-2 text-[15.5px] lg:text-[16.5px] text-curio-ink">{q.text}</p>
                  <ul className="mt-3 space-y-1.5">
                    {q.options.map((o, j) => {
                      const chosen = o.id === q.selectedOptionId;
                      return (
                        <li
                          key={o.id}
                          className={`flex items-center gap-2.5 px-3 py-2 rounded-[10px] border text-[13.5px] ${
                            o.correct ? "border-[#9FD3C1] bg-[#EEF9F5]" : chosen ? "border-[#F2B8BE] bg-[#FDF1F2]" : "border-[#E6E8F2]"
                          }`}
                        >
                          <span className="w-[22px] h-[22px] rounded-[6px] bg-curio-canvas text-curio-muted text-[10px] font-bold flex items-center justify-center">
                            {LETTERS[j]}
                          </span>
                          <span className="flex-1 text-curio-ink">{o.label}</span>
                          {o.correct && <Check className="w-4 h-4 text-[#13866A]" aria-label="Correct answer" />}
                          {chosen && !o.correct && <X className="w-4 h-4 text-[#D63A4A]" aria-label="Your answer" />}
                        </li>
                      );
                    })}
                  </ul>
                </Card>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
