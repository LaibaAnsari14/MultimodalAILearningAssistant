import { Globe, Lock } from "lucide-react";
import Card from "@/components/ui/Card";

const ICONS = { private: Lock, public: Globe };

/**
 * "Only me" / "Public" segmented choice with explanation.
 * @param {{value: string, label: string}[]} options
 */
export default function VisibilityToggle({ options, value, onChange, disabled = false }) {
  return (
    <Card className="px-3.5 py-3 lg:px-4 lg:py-4">
      <p id="visibility-label" className="text-[13px] lg:text-[14px] font-semibold text-curio-ink">
        Visibility
      </p>
      <div
        role="radiogroup"
        aria-labelledby="visibility-label"
        className="mt-2 grid grid-cols-2 p-[3px] rounded-[10px] bg-[#E9EBF5]"
      >
        {options.map((o) => {
          const active = o.value === value;
          const Icon = ICONS[o.value];
          return (
            <button
              key={o.value}
              type="button"
              role="radio"
              aria-checked={active}
              disabled={disabled}
              onClick={() => onChange(o.value)}
              className={`h-[28px] lg:h-[32px] inline-flex items-center justify-center gap-1.5 rounded-[8px] text-[12px] lg:text-[13px] transition-all duration-200
                focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent ${
                  active ? "bg-curio-primary text-white font-semibold shadow-sm" : "text-curio-muted hover:text-curio-ink"
                }`}
            >
              {Icon && <Icon className="w-[13px] h-[13px]" strokeWidth={2} aria-hidden="true" />}
              {o.label}
            </button>
          );
        })}
      </div>
      <p className="mt-2 text-[10.5px] lg:text-[12px] leading-[15px] lg:leading-[17px] text-curio-muted">
        Only me keeps your upload private. Public uploads must be approved by the teacher first and can be accessed by
        others in this course.
      </p>
    </Card>
  );
}
