/**
 * Labelled input with a leading icon and optional trailing slot.
 * All extra props are forwarded to the <input>.
 *
 * @param {string} id
 * @param {string} label
 * @param {React.ComponentType} [icon] - lucide icon component
 * @param {string} [error] - shown below the field and marks it invalid
 * @param {React.ReactNode} [trailing] - e.g. a show/hide password button
 */
export default function TextField({ id, label, icon: Icon, error, trailing, ...inputProps }) {
  const errorId = error ? `${id}-error` : undefined;

  return (
    <div>
      <label htmlFor={id} className="block text-[11.5px] lg:text-[13px] font-medium text-curio-ink">
        {label}
      </label>

      <div
        className={`group mt-2 h-[46px] lg:h-[50px] flex items-center gap-[10px] pl-[14px] pr-3 rounded-[14px] bg-white border transition-all duration-200
          focus-within:ring-[3px] ${
            error
              ? "border-red-400 focus-within:ring-red-100"
              : "border-[#E2E5F0] hover:border-[#C9CDE3] focus-within:border-curio-accent focus-within:ring-curio-accent/15"
          }`}
      >
        {Icon && (
          <Icon
            className={`w-[18px] h-[18px] flex-shrink-0 transition-colors ${
              error ? "text-red-400" : "text-curio-muted group-focus-within:text-curio-accent"
            }`}
            strokeWidth={1.8}
            aria-hidden="true"
          />
        )}
        <input
          id={id}
          aria-invalid={Boolean(error)}
          aria-describedby={errorId}
          className="flex-1 min-w-0 h-full bg-transparent text-[15px] lg:text-[16px] text-curio-ink placeholder:text-curio-muted outline-none"
          {...inputProps}
        />
        {trailing}
      </div>

      {error && (
        <p id={errorId} className="mt-1.5 text-[12px] text-red-500 motion-safe:animate-fadeIn">
          {error}
        </p>
      )}
    </div>
  );
}
