import { Search, X } from "lucide-react";

/** White search/filter field with a clear button. Controlled. */
export default function FilterInput({ value, onChange, placeholder = "Search", label, className = "" }) {
  return (
    <label
      className={`h-[46px] lg:h-[50px] flex items-center gap-3 px-4 rounded-[14px] bg-white border border-[#E2E5F0] transition-all duration-200
        hover:border-[#C9CDE3] focus-within:border-curio-accent focus-within:ring-[3px] focus-within:ring-curio-accent/15 ${className}`}
    >
      <Search className="w-[19px] h-[19px] text-curio-accent flex-shrink-0" strokeWidth={2} aria-hidden="true" />
      <span className="sr-only">{label ?? placeholder}</span>
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete="off"
        className="flex-1 min-w-0 bg-transparent text-[14.5px] lg:text-[15px] text-curio-ink placeholder:text-curio-muted outline-none [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Clear"
          className="w-7 h-7 -mr-1 rounded-full flex items-center justify-center text-curio-muted transition-colors hover:bg-curio-canvas hover:text-curio-ink"
        >
          <X className="w-[17px] h-[17px]" strokeWidth={2} aria-hidden="true" />
        </button>
      )}
    </label>
  );
}
