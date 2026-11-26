"use client";

import { useState } from "react";

/**
 * Compact single-series vertical bar chart (one measure, one axis, so no legend —
 * the card title names the series).
 *
 * - Bars are anchored to the baseline with rounded data-ends and a gap between them.
 * - Hover / focus a bar to see its exact value (tooltip); hit area is the full column.
 * - A visually hidden table carries the same data for screen readers.
 *
 * @param {{label: string, value: number, title?: string}[]} data
 * @param {number} [max] - scale maximum (defaults to the data max)
 * @param {(value: number) => string} [format] - value formatter for tooltip/table
 * @param {string} barClassName - normal bar colour (e.g. "bg-[#BFE5EC]")
 * @param {string} [highlightClassName] - colour for highlighted bars
 * @param {number[]} [highlight] - indexes to highlight
 * @param {string} caption - accessible description of the chart
 * @param {number} [height=72] - plot height in px
 */
export default function MiniBarChart({
  data,
  max,
  format = (v) => String(v),
  barClassName,
  highlightClassName = "bg-curio-primary",
  highlight = [],
  caption,
  height = 72,
  barWidthClassName = "w-[12px] lg:w-[14px]",
  labelClassName = "text-[9.5px] lg:text-[10.5px]",
}) {
  const [active, setActive] = useState(null);
  const scaleMax = max ?? Math.max(1, ...data.map((d) => d.value));

  return (
    <figure className="w-full">
      <div className="flex items-end justify-between gap-[2px]" style={{ height }} aria-hidden="true">
        {data.map((d, i) => {
          const pct = Math.max(4, (d.value / scaleMax) * 100);
          const isActive = active === i;
          return (
            <div
              key={`${d.label}-${i}`}
              className="relative flex-1 h-full flex items-end justify-center cursor-default"
              onMouseEnter={() => setActive(i)}
              onMouseLeave={() => setActive(null)}
            >
              {isActive && (
                <span className="absolute -top-1 -translate-y-full left-1/2 -translate-x-1/2 z-10 px-1.5 py-0.5 rounded-[6px] bg-curio-ink text-white text-[10.5px] font-semibold whitespace-nowrap shadow motion-safe:animate-fadeIn">
                  {d.title ?? d.label}: {format(d.value)}
                </span>
              )}
              <span
                className={`${barWidthClassName} rounded-t-[4px] rounded-b-[2px] transition-all duration-500 ease-out ${
                  highlight.includes(i) ? highlightClassName : barClassName
                } ${isActive ? "opacity-80" : ""}`}
                style={{ height: `${pct}%` }}
              />
            </div>
          );
        })}
      </div>
      <div className="mt-1.5 flex justify-between gap-[2px]" aria-hidden="true">
        {data.map((d, i) => (
          <span key={`${d.label}-l-${i}`} className={`flex-1 text-center text-curio-muted ${labelClassName}`}>
            {d.label}
          </span>
        ))}
      </div>

      <table className="sr-only">
        <caption>{caption}</caption>
        <tbody>
          {data.map((d, i) => (
            <tr key={`${d.label}-r-${i}`}>
              <th scope="row">{d.title ?? d.label}</th>
              <td>{format(d.value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
