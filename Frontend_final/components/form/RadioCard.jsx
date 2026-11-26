/**
 * Selectable card with a radio indicator on the right (or left).
 * Use inside an element with role="radiogroup".
 *
 * @param {boolean} checked
 * @param {string} label
 * @param {string} [description]
 * @param {React.ComponentType} [icon] - optional icon tile on the left
 * @param {"left"|"right"} [indicator="right"]
 */
export default function RadioCard({
  checked,
  onSelect,
  label,
  description,
  icon: Icon,
  indicator = "right",
  className = "",
  disabled = false,
}) {
  const dot = (
    <span
      aria-hidden="true"
      className={`w-[18px] h-[18px] rounded-full flex items-center justify-center flex-shrink-0 border-[1.5px] transition-colors ${
        checked ? "border-curio-primary bg-curio-primary" : "border-[#C9CDE3] bg-white"
      }`}
    >
      {checked && <span className="w-[6px] h-[6px] rounded-full bg-white" />}
    </span>
  );

  return (
    <button
      type="button"
      role="radio"
      aria-checked={checked}
      disabled={disabled}
      onClick={onSelect}
      className={`group w-full flex items-center gap-3 text-left rounded-[14px] border transition-all duration-200
        focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent disabled:opacity-60 ${
          checked
            ? "bg-[#E1E3FA] border-curio-primary"
            : "bg-white border-[#E2E5F0] hover:border-[#C9CDE3] hover:shadow-sm"
        } ${className}`}
    >
      {indicator === "left" && dot}
      {Icon && (
        <span
          className={`w-[34px] h-[34px] lg:w-[38px] lg:h-[38px] rounded-[10px] flex items-center justify-center flex-shrink-0 ${
            checked ? "bg-white text-curio-primary" : "bg-curio-canvas text-curio-muted"
          }`}
        >
          <Icon className="w-[17px] h-[17px]" strokeWidth={1.8} aria-hidden="true" />
        </span>
      )}
      <span className="flex-1 min-w-0">
        <span className={`block text-[15px] lg:text-[16px] ${Icon ? "font-bold" : ""} text-curio-ink`}>{label}</span>
        {description && <span className="block text-[11px] lg:text-[12px] text-curio-muted">{description}</span>}
      </span>
      {indicator === "right" && dot}
    </button>
  );
}
