/**
 * Pill tabs: Uploads / My Uploads / Bookmarks.
 * @param {{id: string, label: string}[]} tabs
 */
export default function MaterialTabs({ tabs, value, onChange }) {
  return (
    <div role="tablist" aria-label="Material lists" className="grid grid-cols-3 gap-2 lg:flex lg:gap-3">
      {tabs.map((tab) => {
        const active = tab.id === value;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tab.id)}
            className={`h-[34px] lg:h-[38px] lg:px-8 rounded-full text-[13px] lg:text-[14px] font-semibold border transition-all duration-200
              focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent focus-visible:ring-offset-2 ${
                active
                  ? "bg-curio-primary border-curio-primary text-white shadow-[0_6px_16px_-8px_rgba(47,49,146,0.8)]"
                  : "bg-white border-curio-primary/70 text-curio-primary hover:bg-[#F1F2FC]"
              }`}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
