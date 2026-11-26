"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import quizService from "@/services/quizService";

/**
 * Drives one quiz attempt: loads the session and the current question,
 * tracks the selected option, submits answers, counts down the timer, and
 * finishes the quiz (also automatically when time runs out).
 *
 * @param {string} quizId
 * @param {{onFinished: (quizId: string) => void}} options
 */
export default function useQuizSession(quizId, { onFinished }) {
  const [session, setSession] = useState(null);
  const [question, setQuestion] = useState(null);
  const [selected, setSelected] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [remaining, setRemaining] = useState(null);
  const finishing = useRef(false);

  const finish = useCallback(async () => {
    if (finishing.current) return;
    finishing.current = true;
    try {
      await quizService.finish(quizId);
      onFinished(quizId);
    } catch (err) {
      finishing.current = false;
      setError(err);
    }
  }, [quizId, onFinished]);

  // Load session + first unanswered question.
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const s = await quizService.getSession(quizId);
        const q = await quizService.getNextQuestion(quizId);
        if (!active) return;
        setSession(s);
        const elapsed = Math.floor((Date.now() - s.startedAt.getTime()) / 1000);
        setRemaining(Math.max(0, s.timeLimitSeconds - elapsed));
        if (q) setQuestion(q);
        else finish();
      } catch (err) {
        if (active) setError(err);
      }
    })();
    return () => {
      active = false;
    };
  }, [quizId, finish]);

  // Countdown; finish automatically at zero.
  useEffect(() => {
    if (remaining === null) return undefined;
    if (remaining <= 0) {
      finish();
      return undefined;
    }
    const id = setTimeout(() => setRemaining((r) => r - 1), 1000);
    return () => clearTimeout(id);
  }, [remaining, finish]);

  const next = useCallback(async () => {
    if (!question || selected === null || submitting) return;
    setSubmitting(true);
    try {
      const { difficultyLabel } = await quizService.answer(quizId, question.id, selected);
      setSession((s) => ({ ...s, difficultyLabel, answered: s.answered + 1 }));
      const q = await quizService.getNextQuestion(quizId);
      setSelected(null);
      if (q) setQuestion(q);
      else await finish();
    } catch (err) {
      setError(err);
    } finally {
      setSubmitting(false);
    }
  }, [quizId, question, selected, submitting, finish]);

  return { session, question, selected, select: setSelected, next, submitting, error, remaining };
}
