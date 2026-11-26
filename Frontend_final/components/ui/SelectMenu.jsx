"use client";

import { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";

/**
 * Option picker that opens below its trigger.
 * The trigger is rendered by the caller: renderTrigger({ open, toggle, selected }).
 *
 * @param {{value: any, label: string}[]} options
 * @param {any} value
 * @param {(value: any) => void} onChange
 */
export default function SelectMenu({ options, value, onChange, renderTrigger, label }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const selected = options.find((o) => o.value === value);

  useEffect(() => {
    if (!open) return undefined;
    const onPointer = (e) => !ref.current?.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      {renderTrigger({ open, toggle: () => setOpen((o) => !o), selected })}

      {open && (
        <ul
          role="listbox"
          aria-label={label}
          className="absolute right-1 top-full mt-1 z-20 min-w-[170px] py-1.5 rounded-[12px] bg-white border border-[#E6E8F2] shadow-lg motion-safe:animate-fadeIn"
        >
          {options.map((option) => {
            const isSelected = option.value === value;
            return (
              <li key={String(option.value)} role="option" aria-selected={isSelected}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(option.value);
                    setOpen(false);
                  }}
                  className={`w-full flex items-center justify-between gap-3 px-3.5 py-2 text-[13.5px] text-left hover:bg-curio-canvas focus:bg-curio-canvas focus:outline-none ${
                    isSelected ? "text-curio-primary font-semibold" : "text-curio-ink"
                  }`}
                >
                  {option.label}
                  {isSelected && <Check className="w-4 h-4" strokeWidth={2.4} aria-hidden="true" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
