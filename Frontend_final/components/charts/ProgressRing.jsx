/**
 * Circular progress ring (single value, so no legend). The centre content is
 * supplied by the caller. Exposed to assistive tech as a progressbar.
 *
 * @param {number} percent - 0..100
 * @param {number} [size=108] - px
 * @param {number} [stroke=10] - px
 * @param {string} [trackColor]
 * @param {string} [color]
 * @param {string} label - accessible name, e.g. "Quiz score"
 */
export default function ProgressRing({
  percent,
  size = 108,
  stroke = 10,
  trackColor = "rgba(255,255,255,0.12)",
  color = "#1593A6",
  label,
  children,
  className = "",
}) {
  const value = Math.min(100, Math.max(0, percent));
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;

  return (
    <div
      className={`relative flex-shrink-0 ${className}`}
      style={{ width: size, height: size }}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(value)}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={trackColor} strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - value / 100)}
          className="transition-[stroke-dashoffset] duration-1000 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{children}</div>
    </div>
  );
}
