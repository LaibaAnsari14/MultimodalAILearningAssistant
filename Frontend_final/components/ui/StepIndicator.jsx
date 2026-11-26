/**
 * Pager dots: active step is a pill, others are small dots.
 * Steps with index < `available` are clickable when `onSelect` is given.
 *
 * @param {number} total     - number of steps shown
 * @param {number} current   - zero-based active index
 * @param {number} available - number of steps that actually have content
 * @param {(i: number) => void} [onSelect]
 */
export default function StepIndicator({ total, current, available = total, onSelect }) {
  return (
    <div className="flex items-center gap-[6px]" role="tablist" aria-label="Onboarding progress">
      {Array.from({ length: total }, (_, i) => {
        const active = i === current;
        const enabled = Boolean(onSelect) && i < available && !active;

        return (
          <button
            key={i}
            type="button"
            role="tab"
            aria-selected={active}
            aria-label={`Step ${i + 1} of ${total}`}
            disabled={!enabled}
            onClick={() => onSelect?.(i)}
            className={`h-[7px] rounded-full transition-all duration-300 disabled:cursor-default ${
              active ? "w-[28px] bg-curio-primary" : "w-[7px] bg-curio-dot enabled:hover:bg-curio-muted"
            }`}
          />
        );
      })}
    </div>
  );
}
