"use client";

import { useState } from "react";

import materialsService from "@/services/materialsService";
import useAsyncData from "@/hooks/useAsyncData";

import PageHeader from "@/components/ui/PageHeader";
import ErrorState from "@/components/ui/ErrorState";
import MaterialItemCard from "@/components/materials/MaterialItemCard";

const fetchBookmarks = () => materialsService.listBookmarks();

/** Screen: Bookmarks — every saved material across courses. */
export default function BookmarksScreen() {
  const { data, loading, error, reload } = useAsyncData(fetchBookmarks);
  const [removed, setRemoved] = useState(() => new Set());

  const unbookmark = async (id) => {
    setRemoved((prev) => new Set(prev).add(id));
    try {
      await materialsService.setBookmark(id, false);
    } catch {
      setRemoved((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  };

  const items = (data?.items ?? []).filter((i) => !removed.has(i.id));

  return (
    <div className="max-w-[760px] mx-auto px-5 md:px-8 pt-5 lg:pt-9 pb-10">
      <PageHeader title="Bookmarks" subtitle="Materials you saved for later" />

      {loading && !data ? (
        <div className="mt-5 space-y-2" aria-busy="true">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-[72px] rounded-[14px] bg-[#E1E4F0] animate-pulse" />
          ))}
        </div>
      ) : error && !data ? (
        <ErrorState title="Couldn’t load bookmarks" message={error.message} onRetry={reload} />
      ) : items.length === 0 ? (
        <p className="mt-10 text-center text-[14px] text-curio-muted">
          No bookmarks yet. Tap <strong>Bookmark</strong> on any material to save it here.
        </p>
      ) : (
        <div className="mt-5 space-y-2">
          {items.map((item) => (
            <MaterialItemCard key={item.id} item={{ ...item, bookmarked: true }} onToggleBookmark={unbookmark} />
          ))}
        </div>
      )}
    </div>
  );
}
