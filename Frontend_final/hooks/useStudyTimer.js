"use client";

import { useEffect, useRef } from "react";
import studyService from "@/services/studyService";

/**
 * Measures visible time on a study screen and records it when the student
 * leaves (navigation or closing the tab). Time while the tab is hidden is excluded.
 *
 * @param {string} activity - e.g. "reading", "summary", "flashcards"
 * @param {{materialId?: string, courseId?: string, enabled?: boolean}} [options]
 */
export default function useStudyTimer(activity, { materialId, courseId, enabled = true } = {}) {
  const elapsed = useRef(0);
  const startedAt = useRef(null);

  useEffect(() => {
    if (!enabled) return undefined;

    const start = () => {
      if (startedAt.current === null) startedAt.current = Date.now();
    };
    const pause = () => {
      if (startedAt.current !== null) {
        elapsed.current += (Date.now() - startedAt.current) / 1000;
        startedAt.current = null;
      }
    };
    const flush = () => {
      pause();
      if (elapsed.current > 0) studyService.record({ seconds: elapsed.current, activity, materialId, courseId });
      elapsed.current = 0;
    };
    const onVisibility = () => (document.visibilityState === "hidden" ? flush() : start());

    start();
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", flush);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, [activity, materialId, courseId, enabled]);
}
