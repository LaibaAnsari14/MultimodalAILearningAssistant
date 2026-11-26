"use client";

import { forwardRef } from "react";
import { Search, X } from "lucide-react";

/** Focused search field with clear button. Submit = Enter. */
const SearchInput = forwardRef(function SearchInput(
  { value, onChange, onSubmit, onClear, placeholder = "Search courses, materials, topics" },
  ref
) {
  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit?.(value);
      }}
    >
      <label className="h-[46px] lg:h-[52px] flex items-center gap-3 px-4 rounded-[14px] bg-white border-2 border-[#C9CDE3] transition-all duration-200 focus-within:border-curio-primary focus-within:ring-[3px] focus-within:ring-curio-accent/10">
        <Search className="w-[19px] h-[19px] text-curio-ink flex-shrink-0" strokeWidth={2} aria-hidden="true" />
        <span className="sr-only">Search</span>
        <input
          ref={ref}
          type="search"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          autoComplete="off"
          enterKeyHint="search"
          className="flex-1 min-w-0 bg-transparent text-[14.5px] lg:text-[15.5px] text-curio-ink placeholder:text-curio-muted outline-none [&::-webkit-search-cancel-button]:hidden"
        />
        {value && (
          <button
            type="button"
            onClick={onClear}
            aria-label="Clear search"
            className="w-7 h-7 -mr-1 rounded-full flex items-center justify-center text-curio-muted transition-colors hover:bg-curio-canvas hover:text-curio-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent"
          >
            <X className="w-[18px] h-[18px]" strokeWidth={2} aria-hidden="true" />
          </button>
        )}
      </label>
    </form>
  );
});

export default SearchInput;
