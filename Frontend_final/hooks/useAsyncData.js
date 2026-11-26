"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Generic loader for a service call: { data, loading, error, reload }.
 * Reusable by every data-driven screen.
 *
 * @param {() => Promise<any>} fetcher - stable function (define outside the component or memoise)
 */
export default function useAsyncData(fetcher) {
  const [state, setState] = useState({ data: null, loading: true, error: null });
  const requestId = useRef(0);

  const load = useCallback(async () => {
    const id = ++requestId.current;
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const data = await fetcher();
      if (id === requestId.current) setState({ data, loading: false, error: null });
    } catch (error) {
      if (id === requestId.current) setState((s) => ({ ...s, loading: false, error }));
    }
  }, [fetcher]);

  useEffect(() => {
    load();
    return () => {
      requestId.current++; // ignore in-flight results after unmount
    };
  }, [load]);

  return { ...state, reload: load };
}
