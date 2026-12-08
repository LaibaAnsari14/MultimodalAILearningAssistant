"use client";

import { useEffect, useRef, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { formatWeekRange } from "@/lib/format";

const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
/** Monday of the week containing `d`. */
export const mondayOf = (d) => addDays(startOfDay(d), -((d.getDay() + 6) % 7));
const sameDay = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

/** 6x7 grid of dates (Monday-first) covering the month of `month`. */
function monthGrid(month) {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const start = mondayOf(first);
  return Array.from({ length: 6 }, (_, w) => Array.from({ length: 7 }, (_, d) => addDays(start, w * 7 + d)));
}

/**
 * Calendar button that opens a month view; clicking any day selects its week
 * (Monday–Sunday). Future weeks can't be chosen.
 *
 * @param {Date} value - Monday of the selected week
 * @param {(monday: Date) => void} onChange
 */
export default function WeekPicker({ value, onChange, disabled = false }) {
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(() => new Date(value.getFullYear(), value.getMonth(), 1));
  const [hovered, setHovered] = useState(null);
  const ref = useRef(null);

  const today = startOfDay(new Date());
  const thisMonday = mondayOf(today);

  useEffect(() => {
    if (open) setMonth(new Date(value.getFullYear(), value.getMonth(), 1));
  }, [open, value]);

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

  const pick = (monday) => {
    onChange(monday);
    setOpen(false);
  };

  const nextMonth = new Date(month.getFullYear(), month.getMonth() + 1, 1);
  const canGoNext = nextMonth <= today;
  const weeks = monthGrid(month);

  return (
    <div ref={ref} className="relative z-30">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={`Choose week (showing ${formatWeekRange(value, addDays(value, 6))})`}
        aria-expanded={open}
        aria-haspopup="dialog"
        disabled={disabled}
        className="w-[38px] h-[38px] lg:w-[42px] lg:h-[42px] rounded-[12px] bg-white border border-[#E6E8F2] flex items-center justify-center text-curio-primary transition-all hover:shadow-md hover:-translate-y-px disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent"
      >
        <CalendarDays className="w-[20px] h-[20px]" strokeWidth={1.8} aria-hidden="true" />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Choose a week"
          className="absolute right-0 top-full mt-2 w-[296px] rounded-[16px] bg-white border border-[#E6E8F2] shadow-xl p-3 motion-safe:animate-fadeIn"
        >
          <div className="flex items-center justify-between px-1 pb-2">
            <button
              type="button"
              onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}
              aria-label="Previous month"
              className="w-8 h-8 rounded-[8px] flex items-center justify-center text-curio-ink hover:bg-curio-canvas focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <p className="text-[14px] font-semibold text-curio-ink" aria-live="polite">
              {month.toLocaleDateString("en-GB", { month: "long", year: "numeric" })}
            </p>
            <button
              type="button"
              onClick={() => canGoNext && setMonth(nextMonth)}
              disabled={!canGoNext}
              aria-label="Next month"
              className="w-8 h-8 rounded-[8px] flex items-center justify-center text-curio-ink hover:bg-curio-canvas disabled:opacity-30 disabled:hover:bg-transparent focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-7 text-center text-[10.5px] font-semibold uppercase text-curio-muted pb-1">
            {WEEKDAYS.map((d) => (
              <span key={d}>{d}</span>
            ))}
          </div>

          <div role="grid" className="space-y-0.5" onMouseLeave={() => setHovered(null)}>
            {weeks.map((week) => {
              const monday = week[0];
              const future = monday > thisMonday;
              const selected = sameDay(monday, value);
              const isHovered = hovered && sameDay(monday, hovered) && !future;
              return (
                <div
                  key={monday.toISOString()}
                  role="row"
                  className={`grid grid-cols-7 rounded-[10px] transition-colors ${
                    selected ? "bg-curio-primary text-white" : isHovered ? "bg-[#E1E3FA]" : ""
                  }`}
                >
                  {week.map((day) => {
                    const inMonth = day.getMonth() === month.getMonth();
                    const isToday = sameDay(day, today);
                    const dayFuture = day > today;
                    return (
                      <button
                        key={day.toISOString()}
                        type="button"
                        role="gridcell"
                        disabled={future}
                        aria-selected={selected}
                        aria-label={`Week of ${formatWeekRange(monday, addDays(monday, 6))}`}
                        onMouseEnter={() => setHovered(monday)}
                        onFocus={() => setHovered(monday)}
                        onClick={() => pick(monday)}
                        className={`h-[34px] text-[13px] rounded-[10px] focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent disabled:cursor-not-allowed ${
                          selected ? "text-white" : !inMonth || dayFuture ? "text-curio-muted/60" : "text-curio-ink"
                        } ${isToday ? "font-bold underline underline-offset-4" : ""}`}
                      >
                        {day.getDate()}
                      </button>
                    );
                  })}
                </div>
              );
            })}
          </div>

          <div className="mt-2 pt-2 border-t border-[#E6E8F2] flex items-center justify-between">
            <span className="text-[11.5px] text-curio-muted">Click a day to view its week</span>
            <button
              type="button"
              onClick={() => pick(thisMonday)}
              className="h-[30px] px-3 rounded-full bg-curio-canvas text-[12px] font-semibold text-curio-primary hover:bg-[#E1E3FA] focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent"
            >
              This week
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
