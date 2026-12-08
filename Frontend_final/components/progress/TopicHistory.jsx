import Link from "next/link";
import { BookOpen, ChevronRight, CircleCheck, Target } from "lucide-react";
import ROUTES from "@/config/routes";
import { formatRelativeTime } from "@/lib/format";
import { tone } from "@/lib/tones";
import Card from "@/components/ui/Card";

/** Status -> icon, tone and label (status always shown as text too). */
const STATUS = {
  needs_revision: { icon: Target, tone: "amber", label: "Needs revision" },
  mastered: { icon: CircleCheck, tone: "green", label: "Mastered" },
  in_progress: { icon: BookOpen, tone: "indigo", label: "In progress" },
};

function detail(t) {
  const parts = [`Quiz ${t.quizPercent}%`];
  if (t.status === "mastered") parts.push(`${t.revisions} ${t.revisions === 1 ? "revision" : "revisions"}`);
  else if (t.lastReviewedAt) parts.push(`Reviewed ${formatRelativeTime(t.lastReviewedAt).toLowerCase()}`);
  return parts.join(" · ");
}

/**
 * "Topic & revision history" list.
 * @param {import("@/services/progressService").Progress["topics"]} topics
 * @param {number} sessionsCount - learning sessions this week (quizzes finished + summaries + flashcard decks)
 * @param {{quiz: number, summary: number, flashcards: number}} [sessionsBreakdown]
 */
export default function TopicHistory({ topics, sessionsCount, sessionsBreakdown, style }) {
  const b = sessionsBreakdown ?? { quiz: 0, summary: 0, flashcards: 0 };
  const breakdown = `This week: ${b.quiz} ${b.quiz === 1 ? "quiz" : "quizzes"}, ${b.summary} ${b.summary === 1 ? "summary" : "summaries"}, ${b.flashcards} flashcard ${b.flashcards === 1 ? "deck" : "decks"}`;
  return (
    <Card className="px-3.5 pt-3.5 pb-2.5 lg:px-5 lg:pt-4 motion-safe:animate-fadeUp" style={style}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-[17px] lg:text-[19px] text-curio-ink">Topic & revision history</h2>
        <span
          title={breakdown}
          aria-label={`${sessionsCount} learning ${sessionsCount === 1 ? "session" : "sessions"}. ${breakdown}`}
          className="px-2.5 py-0.5 rounded-full bg-[#E1E3FA] text-curio-accent text-[10.5px] font-bold uppercase tracking-wide cursor-help"
        >
          {sessionsCount} {sessionsCount === 1 ? "session" : "sessions"}
        </span>
      </div>
      <p className="mt-0.5 text-[11px] text-curio-muted">{breakdown}</p>

      {topics.length === 0 ? (
        <p className="py-4 text-[13px] text-curio-muted">No topics practised in quizzes this week.</p>
      ) : (
        <ul className="mt-2">
          {topics.map((t) => {
            const s = STATUS[t.status] ?? STATUS.in_progress;
            const Icon = s.icon;
            const needsRevision = t.status === "needs_revision";
            return (
              <li key={t.id} className="flex items-center gap-3 py-1.5">
                <span className={`w-[36px] h-[36px] lg:w-[40px] lg:h-[40px] rounded-[10px] flex items-center justify-center flex-shrink-0 ${tone(s.tone).tile}`}>
                  <Icon className="w-[18px] h-[18px]" strokeWidth={1.8} aria-hidden="true" />
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block text-[13.5px] lg:text-[14.5px] font-bold text-curio-ink truncate">
                    {t.name} · {s.label}
                  </span>
                  <span className="block text-[11px] lg:text-[12px] text-curio-muted truncate">{detail(t)}</span>
                </span>
                {needsRevision ? (
                  <Link
                    href={ROUTES.revise(t.id)}
                    className="h-[34px] px-4 inline-flex items-center rounded-full bg-curio-primary text-white text-[13px] font-semibold transition-all hover:bg-curio-accent active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent focus-visible:ring-offset-2"
                  >
                    Revise
                  </Link>
                ) : (
                  <Link
                    href={ROUTES.revise(t.id)}
                    aria-label={`Open ${t.name}`}
                    className="group w-8 h-8 rounded-full flex items-center justify-center text-curio-ink/70 hover:bg-curio-canvas hover:text-curio-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent"
                  >
                    <ChevronRight className="w-[17px] h-[17px] transition-transform group-hover:translate-x-0.5" strokeWidth={2.2} />
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
