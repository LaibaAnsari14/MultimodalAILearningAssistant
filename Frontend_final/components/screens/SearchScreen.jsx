"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft } from "lucide-react";

import useSearch from "@/hooks/useSearch";
import Card from "@/components/ui/Card";
import PageHeader from "@/components/ui/PageHeader";
import SearchInput from "@/components/search/SearchInput";
import RecentSearches from "@/components/search/RecentSearches";
import SearchResultGroup from "@/components/search/SearchResultGroup";

/**
 * Screen: Search (web view)
 * Empty query -> recent searches. Typing -> debounced live results grouped by
 * type. The query is mirrored in the URL (?q=) so results are shareable.
 */
export default function SearchScreen() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const inputRef = useRef(null);

  const { query, setQuery, debouncedQuery, groups, searching, error, recent, remember, clearRecent } = useSearch(
    params.get("q") ?? ""
  );

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // Keep ?q= in sync with what's being searched.
  useEffect(() => {
    const current = params.get("q") ?? "";
    if (current === debouncedQuery) return;
    const next = debouncedQuery ? `${pathname}?q=${encodeURIComponent(debouncedQuery)}` : pathname;
    router.replace(next, { scroll: false });
  }, [debouncedQuery, params, pathname, router]);

  const runQuery = (q) => {
    setQuery(q);
    remember(q);
    inputRef.current?.focus();
  };

  const hasQuery = query.trim().length > 0;

  return (
    <div className="max-w-[760px] mx-auto px-5 md:px-8 pt-5 lg:pt-9 pb-10">
      <PageHeader title="Search" backIcon={ChevronLeft} />

      <div className="mt-5">
        <SearchInput
          ref={inputRef}
          value={query}
          onChange={setQuery}
          onSubmit={(q) => remember(q)}
          onClear={() => {
            setQuery("");
            inputRef.current?.focus();
          }}
        />
      </div>

      <div className="mt-3.5 space-y-3" aria-live="polite">
        {!hasQuery ? (
          <RecentSearches items={recent} onSelect={runQuery} onClear={clearRecent} />
        ) : error ? (
          <Card className="px-4 py-5 text-[13.5px] text-curio-muted">Search failed: {error.message}</Card>
        ) : searching && groups.length === 0 ? (
          <Card className="px-4 py-4 space-y-3" aria-busy="true">
            {[0, 1].map((i) => (
              <div key={i} className="flex items-center gap-3">
                <div className="w-[36px] h-[36px] rounded-[10px] bg-[#E1E4F0] animate-pulse" />
                <div className="flex-1 space-y-1.5">
                  <div className="h-3 w-2/3 rounded bg-[#E1E4F0] animate-pulse" />
                  <div className="h-2.5 w-1/3 rounded bg-[#E1E4F0] animate-pulse" />
                </div>
              </div>
            ))}
          </Card>
        ) : groups.length === 0 && debouncedQuery ? (
          <Card className="px-4 py-5 text-[13.5px] text-curio-muted motion-safe:animate-fadeIn">
            No results for “{debouncedQuery}”.
          </Card>
        ) : (
          groups.map((group) => (
            <SearchResultGroup key={group.id} group={group} query={debouncedQuery} onOpen={() => remember()} />
          ))
        )}
      </div>
    </div>
  );
}
