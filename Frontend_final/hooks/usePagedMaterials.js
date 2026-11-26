"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import materialsService from "@/services/materialsService";

/**
 * Paginated material list for one course + scope, with optimistic bookmarks.
 *
 * @param {string} courseId
 * @param {import("@/services/materialsService").MaterialScope} scope
 * @param {{query?: string, pageSize?: number}} [options]
 */
export default function usePagedMaterials(courseId, scope, { query = "", pageSize = 3 } = {}) {
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);
  const requestId = useRef(0);

  const loadFirstPage = useCallback(async () => {
    const id = ++requestId.current;
    setLoading(true);
    setError(null);
    try {
      const page = await materialsService.list(courseId, { scope, q: query, offset: 0, limit: pageSize });
      if (id !== requestId.current) return;
      setItems(page.items);
      setTotal(page.total);
    } catch (err) {
      if (id === requestId.current) setError(err);
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, [courseId, scope, query, pageSize]);

  useEffect(() => {
    loadFirstPage();
  }, [loadFirstPage]);

  const loadMore = useCallback(async () => {
    if (loadingMore) return;
    const id = requestId.current;
    setLoadingMore(true);
    try {
      const page = await materialsService.list(courseId, { scope, q: query, offset: items.length, limit: pageSize });
      if (id !== requestId.current) return;
      setItems((prev) => [...prev, ...page.items]);
      setTotal(page.total);
    } catch (err) {
      if (id === requestId.current) setError(err);
    } finally {
      setLoadingMore(false);
    }
  }, [courseId, scope, query, pageSize, items.length, loadingMore]);

  /** Optimistically toggle a bookmark; reverts on failure. */
  const toggleBookmark = useCallback(
    async (itemId) => {
      const current = items.find((i) => i.id === itemId);
      if (!current) return;
      const next = !current.bookmarked;
      const apply = (value) =>
        setItems((prev) => prev.map((i) => (i.id === itemId ? { ...i, bookmarked: value } : i)));

      apply(next);
      try {
        await materialsService.setBookmark(itemId, next);
        // In the Bookmarks list, an un-bookmarked item disappears.
        if (scope === "bookmarks" && !next) {
          setItems((prev) => prev.filter((i) => i.id !== itemId));
          setTotal((t) => Math.max(0, t - 1));
        }
      } catch {
        apply(!next);
      }
    },
    [items, scope]
  );

  return {
    items,
    total,
    loading,
    loadingMore,
    error,
    hasMore: items.length < total,
    loadMore,
    toggleBookmark,
    reload: loadFirstPage,
  };
}
