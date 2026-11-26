import { ArrowUpRight, History } from "lucide-react";
import Card from "@/components/ui/Card";

/**
 * @param {string[]} items
 * @param {(query: string) => void} onSelect
 * @param {() => void} onClear
 */
export default function RecentSearches({ items, onSelect, onClear }) {
  return (
    <Card className="px-3 pt-3.5 pb-2 lg:px-4 shadow-[0_8px_24px_-12px_rgba(27,29,74,0.18)] motion-safe:animate-fadeUp">
      <div className="flex items-center justify-between px-1">
        <h2 className="text-[15px] lg:text-[16px] font-bold text-curio-ink">Recent searches</h2>
        {items.length > 0 && (
          <button
            type="button"
            onClick={onClear}
            className="text-[11.5px] lg:text-[12.5px] font-bold text-curio-accent rounded hover:text-curio-primary hover:underline underline-offset-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent"
          >
            Clear
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <p className="px-1 py-4 text-[13px] text-curio-muted">No recent searches.</p>
      ) : (
        <ul className="mt-1.5">
          {items.map((query) => (
            <li key={query}>
              <button
                type="button"
                onClick={() => onSelect(query)}
                className="group w-full flex items-center gap-3 py-1.5 px-1 rounded-[12px] text-left transition-colors hover:bg-curio-canvas focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent"
              >
                <span className="w-[36px] h-[36px] rounded-[10px] bg-[#E4E6F8] text-curio-ink flex items-center justify-center flex-shrink-0">
                  <History className="w-[17px] h-[17px]" strokeWidth={2} aria-hidden="true" />
                </span>
                <span className="flex-1 min-w-0 text-[14px] lg:text-[14.5px] font-semibold text-curio-ink truncate">
                  {query}
                </span>
                <ArrowUpRight
                  className="w-[16px] h-[16px] text-curio-accent flex-shrink-0 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                  strokeWidth={2}
                  aria-hidden="true"
                />
              </button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
