import { Check } from "lucide-react";

/** Square checkbox row (button-based for consistent styling). */
export default function Checkbox({ checked, onChange, label, className = "", disabled = false }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`group w-full flex items-center gap-3 text-left rounded-[8px] focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent disabled:opacity-60 ${className}`}
    >
      <span
        aria-hidden="true"
        className={`w-[20px] h-[20px] rounded-[5px] flex items-center justify-center flex-shrink-0 border-[1.5px] transition-colors ${
          checked ? "bg-curio-primary border-curio-primary text-white" : "bg-white border-[#C9CDE3] group-hover:border-curio-accent"
        }`}
      >
        {checked && <Check className="w-[13px] h-[13px]" strokeWidth={3} />}
      </span>
      <span className="text-[14.5px] lg:text-[15px] text-curio-ink">{label}</span>
    </button>
  );
}
