"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Eye, Quote, RefreshCw, RotateCcw } from "lucide-react";

import ROUTES from "@/config/routes";
import flashcardsService from "@/services/flashcardsService";
import useAsyncData from "@/hooks/useAsyncData";
import useStudyTimer from "@/hooks/useStudyTimer";

import PageHeader from "@/components/ui/PageHeader";
import ErrorState from "@/components/ui/ErrorState";

/**
 * Screen: Study flashcards (web view)
 * Tap/Space flips (reveals the back), ←/→ move between cards.
 * "Review again" re-queues the current card at the end of the deck.
 */
export default function StudyFlashcardsScreen({ deckId }) {
  const fetchDeck = useCallback(() => flashcardsService.getDeck(deckId), [deckId]);
  const { data: deck, loading, error, reload } = useAsyncData(fetchDeck);

  const [queue, setQueue] = useState([]); // card ids in study order (re-queued cards appended)
  const [position, setPosition] = useState(0);
  const [revealed, setRevealed] = useState(false);
  useStudyTimer("flashcards", { enabled: Boolean(deck) });

  useEffect(() => {
    if (deck) {
      setQueue(deck.cards.map((c) => c.id));
      setPosition(0);
      setRevealed(false);
    }
  }, [deck]);

  const cardsById = useMemo(() => Object.fromEntries((deck?.cards ?? []).map((c) => [c.id, c])), [deck]);
  const card = cardsById[queue[position]];
  const total = queue.length;

  const go = useCallback(
    (delta) => {
      setPosition((p) => Math.min(total - 1, Math.max(0, p + delta)));
      setRevealed(false);
    },
    [total]
  );

  const reviewAgain = () => {
    if (!card) return;
    setQueue((q) => [...q, card.id]);
    setPosition((p) => p + 1);
    setRevealed(false);
  };

  useEffect(() => {
    const onKey = (e) => {
      if (e.target instanceof HTMLElement && ["INPUT", "TEXTAREA", "SELECT", "BUTTON"].includes(e.target.tagName)) return;
      if (e.key === " ") {
        e.preventDefault();
        setRevealed((r) => !r);
      }
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go]);

  return (
    <div className="max-w-[720px] mx-auto px-5 md:px-8 pt-5 lg:pt-9 pb-10">
      <PageHeader title="Study flashcards" subtitle={deck?.materialTitle} fallbackHref={ROUTES.practice} />

      {loading && !deck ? (
        <div className="mt-6 h-[380px] rounded-[22px] bg-[#E1E4F0] animate-pulse" aria-busy="true" />
      ) : error && !deck ? (
        <ErrorState title="Couldn’t load this deck" message={error.message} onRetry={reload} />
      ) : !card ? (
        <ErrorState title="This deck is empty" message="Generate a new deck with more categories selected." />
      ) : (
        <>
          <p className="mt-4 text-[11.5px] lg:text-[12.5px] uppercase tracking-wide text-curio-primary">
            Card {position + 1} of {total}
          </p>
          <div
            className="mt-1.5 h-[7px] rounded-full bg-[#DCDFEC] overflow-hidden"
            role="progressbar"
            aria-label="Deck progress"
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={position + 1}
          >
            <div className="h-full rounded-full bg-curio-primary transition-[width] duration-500" style={{ width: `${((position + 1) / total) * 100}%` }} />
          </div>

          <button
            key={`${card.id}-${position}`}
            type="button"
            onClick={() => setRevealed((r) => !r)}
            aria-pressed={revealed}
            aria-label={revealed ? "Hide answer" : "Reveal answer"}
            className="mt-4 w-full min-h-[380px] lg:min-h-[420px] flex flex-col rounded-[22px] bg-white border-2 border-curio-primary px-5 py-5 lg:px-8 lg:py-7 text-center
              shadow-[0_18px_40px_-24px_rgba(36,40,122,0.6)] transition-all duration-300 hover:shadow-[0_22px_48px_-24px_rgba(36,40,122,0.7)]
              focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent focus-visible:ring-offset-2 motion-safe:animate-scaleIn"
          >
            <span className="self-center inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E1E3FA] text-curio-primary text-[10.5px] font-bold uppercase tracking-wide">
              <RefreshCw className="w-[12px] h-[12px]" strokeWidth={2.2} aria-hidden="true" />
              Front · Tap to flip
            </span>
            <p className="mt-3 text-[22px] leading-[29px] lg:text-[26px] lg:leading-[34px] text-curio-ink">{card.front}</p>

            <hr className="my-auto w-full border-[#E2E5F0]" />

            <div className={`transition-all duration-300 ${revealed ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2 pointer-events-none"}`} aria-hidden={!revealed}>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#DDF3EC] text-[#13866A] text-[10.5px] font-bold uppercase tracking-wide">
                <Eye className="w-[12px] h-[12px]" strokeWidth={2.2} aria-hidden="true" />
                Back · Revealed
              </span>
              <p className="mt-2 font-mono text-[22px] lg:text-[26px] font-bold text-curio-primary">{card.back}</p>
              {card.explanation && (
                <p className="mt-1.5 text-[12px] lg:text-[13.5px] text-curio-muted max-w-[420px] mx-auto">{card.explanation}</p>
              )}
              {card.source && (
                <span className="mt-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-curio-canvas text-curio-muted text-[11px]">
                  <Quote className="w-[12px] h-[12px]" strokeWidth={2} aria-hidden="true" />
                  {card.source.label}
                </span>
              )}
            </div>
            {!revealed && <span className="sr-only">Answer hidden. Press to reveal.</span>}
          </button>

          <div className="mt-3 grid grid-cols-2 gap-3 max-w-[360px]">
            <button
              type="button"
              onClick={() => go(-1)}
              disabled={position === 0}
              className="h-[46px] inline-flex items-center justify-center gap-2 rounded-[12px] bg-white border border-[#E2E5F0] text-curio-primary text-[14.5px] font-semibold transition-all hover:shadow-md disabled:opacity-50 disabled:hover:shadow-none disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent"
            >
              <ArrowLeft className="w-[17px] h-[17px]" strokeWidth={2} aria-hidden="true" />
              Previous
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              disabled={position >= total - 1}
              className="h-[46px] inline-flex items-center justify-center gap-2 rounded-[12px] bg-white border border-[#E2E5F0] text-curio-primary text-[14.5px] font-semibold transition-all hover:shadow-md disabled:bg-[#F3F4F9] disabled:text-curio-muted disabled:hover:shadow-none disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent"
            >
              <ArrowRight className="w-[17px] h-[17px]" strokeWidth={2} aria-hidden="true" />
              Next
            </button>
          </div>

          <button
            type="button"
            onClick={reviewAgain}
            title="Show this card again at the end of the deck"
            className="mt-8 w-full h-[46px] inline-flex items-center justify-center gap-2 rounded-[12px] bg-[#FCE7E8] text-[#D63A4A] text-[14.5px] font-semibold transition-all hover:bg-[#F9DADC] active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D63A4A]"
          >
            <RotateCcw className="w-[17px] h-[17px]" strokeWidth={2} aria-hidden="true" />
            Review again
          </button>
        </>
      )}
    </div>
  );
}
