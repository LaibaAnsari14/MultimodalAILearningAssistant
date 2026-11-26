/**
 * Row of material type tiles (Document / Image / Handwritten / Voice / Text).
 * @param {{id: string, label: string, icon: React.ComponentType}[]} types
 */
export default function UploadTypePicker({ types, value, onChange, disabled = false }) {
  return (
    <div role="radiogroup" aria-label="Material type" className="grid grid-cols-5 gap-2 lg:flex lg:gap-5">
      {types.map(({ id, label, icon: Icon }) => {
        const active = id === value;
        return (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={active}
            disabled={disabled}
            onClick={() => onChange(id)}
            className="group flex flex-col items-center gap-1.5 rounded-[12px] disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent"
          >
            <span
              className={`w-[46px] h-[46px] lg:w-[54px] lg:h-[54px] rounded-[12px] flex items-center justify-center border transition-all duration-200 ${
                active
                  ? "bg-curio-primary border-curio-primary text-white shadow-[0_8px_18px_-10px_rgba(47,49,146,0.9)]"
                  : "bg-white border-[#DCDFEC] text-curio-ink group-hover:border-curio-accent group-hover:-translate-y-0.5"
              }`}
            >
              <Icon className="w-[20px] h-[20px]" strokeWidth={1.7} aria-hidden="true" />
            </span>
            <span className={`text-[10.5px] lg:text-[12px] ${active ? "text-curio-primary font-semibold" : "text-curio-muted"}`}>
              {label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
