"use client";

import usePagedMaterials from "@/hooks/usePagedMaterials";
import MaterialItemCard from "./MaterialItemCard";

/**
 * A titled, paginated list of materials ("Teacher uploads", "My uploads", ...).
 * Owns its own data via usePagedMaterials so each section loads independently.
 *
 * @param {string} courseId
 * @param {import("@/services/materialsService").MaterialScope} scope
 * @param {string} title
 * @param {string} [query]
 * @param {boolean} [showActions]
 * @param {string} [emptyText]
 */
export default function MaterialSection({ courseId, scope, title, query = "", showActions = true, emptyText, style }) {
  const { items, total, loading, loadingMore, error, hasMore, loadMore, toggleBookmark, reload } = usePagedMaterials(
    courseId,
    scope,
    { query }
  );

  return (
    <section aria-label={title} style={style} className="motion-safe:animate-fadeUp">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-[14.5px] lg:text-[16px] font-bold text-curio-ink">{title}</h2>
        {!loading && total > 0 && (
          <span className="text-[11px] lg:text-[12px] text-curio-muted whitespace-nowrap">
            Latest {items.length} of {total} · Newest first
          </span>
        )}
      </div>

      <div className="mt-2 space-y-2">
        {loading ? (
          [0, 1].map((i) => <div key={i} className="h-[72px] rounded-[14px] bg-[#E1E4F0] animate-pulse" />)
        ) : error && items.length === 0 ? (
          <p className="text-[13px] text-curio-muted">
            Couldn’t load materials.{" "}
            <button type="button" onClick={reload} className="font-semibold text-curio-accent hover:underline">
              Try again
            </button>
          </p>
        ) : items.length === 0 ? (
          <p className="px-1 py-3 text-[13px] text-curio-muted">
            {query ? `No materials match “${query}”.` : emptyText ?? "Nothing here yet."}
          </p>
        ) : (
          items.map((item) => (
            <MaterialItemCard
              key={item.id}
              item={item}
              showActions={showActions}
              onToggleBookmark={toggleBookmark}
            />
          ))
        )}
      </div>

      {hasMore && !loading && (
        <button
          type="button"
          onClick={loadMore}
          disabled={loadingMore}
          className="mt-2 text-[11.5px] lg:text-[12.5px] font-medium text-curio-accent rounded hover:text-curio-primary hover:underline underline-offset-2 disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent"
        >
          {loadingMore ? "Loading…" : "Show more"}
        </button>
      )}
    </section>
  );
}
