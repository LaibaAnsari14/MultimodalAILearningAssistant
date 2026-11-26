import { ChevronDown } from "lucide-react";

/**
 * Labelled native <select> with a leading icon, styled to match the app.
 * @param {string} id
 * @param {string} [label]
 * @param {React.ComponentType} [icon]
 * @param {{value: string, label: string}[]} options
 * @param {string} [placeholder] - disabled first option
 * @param {string} [error]
 */
export default function SelectField({
  id,
  label,
  icon: Icon,
  options,
  value,
  onChange,
  placeholder,
  error,
  disabled = false,
}) {
  return (
    <div>
      {label && (
        <label htmlFor={id} className="block text-[12px] lg:text-[13px] text-curio-ink">
          {label}
        </label>
      )}
      <div
        className={`relative mt-1.5 h-[44px] lg:h-[50px] flex items-center rounded-[12px] bg-white border transition-all duration-200 focus-within:ring-[3px] ${
          error
            ? "border-red-400 focus-within:ring-red-100"
            : "border-[#E2E5F0] hover:border-[#C9CDE3] focus-within:border-curio-accent focus-within:ring-curio-accent/15"
        }`}
      >
        {Icon && (
          <Icon
            className="absolute left-3.5 w-[18px] h-[18px] text-curio-ink pointer-events-none"
            strokeWidth={1.7}
            aria-hidden="true"
          />
        )}
        <select
          id={id}
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={Boolean(error)}
          className={`w-full h-full ${Icon ? "pl-11" : "pl-4"} pr-10 bg-transparent appearance-none text-[14px] lg:text-[15px] text-curio-ink outline-none cursor-pointer disabled:cursor-not-allowed`}
        >
          {placeholder && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <ChevronDown
          className="absolute right-3.5 w-[18px] h-[18px] text-curio-muted pointer-events-none"
          strokeWidth={2}
          aria-hidden="true"
        />
      </div>
      {error && <p className="mt-1.5 text-[12px] text-red-500">{error}</p>}
    </div>
  );
}
