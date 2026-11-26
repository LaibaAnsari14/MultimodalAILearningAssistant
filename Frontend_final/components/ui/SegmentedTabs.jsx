/**
 * Pill-style tab switcher.
 * @param {{id: string, label: string}[]} tabs
 * @param {string} value - active tab id
 * @param {(id: string) => void} onChange
 */
export default function SegmentedTabs({ tabs, value, onChange, label }) {
  return (
    <div role="tablist" aria-label={label} className="inline-flex p-[3px] rounded-[12px] bg-[#E1E4EF]">
      {tabs.map((tab) => {
        const active = tab.id === value;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tab.id)}
            className={`h-[30px] lg:h-[34px] px-4 rounded-[9px] text-[13px] lg:text-[14px] transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent ${
              active
                ? "bg-white text-curio-ink font-semibold shadow-[0_1px_2px_rgba(27,29,74,0.1)]"
                : "text-curio-muted hover:text-curio-ink"
            }`}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
