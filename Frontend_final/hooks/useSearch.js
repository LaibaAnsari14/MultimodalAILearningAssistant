"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import searchService from "@/services/searchService";
import useDebouncedValue from "./useDebouncedValue";

/**
 * Search state: query text, debounced results, and recent searches.
 * @param {string} initialQuery - e.g. from the ?q= URL param
 */
export default function useSearch(initialQuery = "") {
  const [query, setQuery] = useState(initialQuery);
  const debounced = useDebouncedValue(query.trim(), 300);

  const [groups, setGroups] = useState([]);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState(null);
  const [recent, setRecent] = useState([]);
  const requestId = useRef(0);

  useEffect(() => {
    searchService.getRecent().then(setRecent).catch(() => setRecent([]));
  }, []);

  useEffect(() => {
    const id = ++requestId.current;
    if (!debounced) {
      setGroups([]);
      setSearching(false);
      setError(null);
      return;
    }
    setSearching(true);
    searchService
      .search(debounced)
      .then((result) => id === requestId.current && (setGroups(result), setError(null)))
      .catch((err) => id === requestId.current && setError(err))
      .finally(() => id === requestId.current && setSearching(false));
  }, [debounced]);

  /** Save the current (or given) query to recent searches. */
  const remember = useCallback(
    async (q = query) => {
      const value = q.trim();
      if (!value) return;
      await searchService.addRecent(value).catch(() => {});
      setRecent(await searchService.getRecent().catch(() => []));
    },
    [query]
  );

  const clearRecent = useCallback(async () => {
    setRecent([]);
    await searchService.clearRecent().catch(() => {});
  }, []);

  return {
    query,
    setQuery,
    debouncedQuery: debounced,
    groups,
    searching,
    error,
    recent,
    remember,
    clearRecent,
  };
}
