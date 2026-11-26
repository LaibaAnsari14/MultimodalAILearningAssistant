"use client";

import { useCallback, useEffect, useState } from "react";

/**
 * Simple seconds countdown.
 * @returns {{ remaining: number, start: (seconds: number) => void, formatted: string }}
 */
export default function useCountdown() {
  const [remaining, setRemaining] = useState(0);

  useEffect(() => {
    if (remaining <= 0) return undefined;
    const id = setTimeout(() => setRemaining((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [remaining]);

  const start = useCallback((seconds) => setRemaining(Math.max(0, Math.floor(seconds))), []);

  const mm = String(Math.floor(remaining / 60)).padStart(2, "0");
  const ss = String(remaining % 60).padStart(2, "0");

  return { remaining, start, formatted: `${mm}:${ss}` };
}
