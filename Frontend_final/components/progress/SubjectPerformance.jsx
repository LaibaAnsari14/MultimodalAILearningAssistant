"use client";

import { useState } from "react";
import Card from "@/components/ui/Card";

/**
 * Fixed-order colours for subject rows (identity follows position in the
 * subject list from the API, never rank changes on re-sort). Each row is also
 * labelled with its name and value, so colour is never the only cue.
 */
const SUBJECT_COLORS = [
  { bar: "bg-[#13866A]", text: "text-[#13866A]" },
  { bar: "bg-curio-primary", text: "text-curio-primary" },
  { bar: "bg-[#B7791F]", text: "text-[#B7791F]" },
  { bar: "bg-[#1593A6]", text: "text-[#1593A6]" },
  { bar: "bg-[#D04A5A]", text: "text-[#D04A5A]" },
];

const PREVIEW = 3;

/** @param {{id: string, name: string, percent: number}[]} subjects */
export default function SubjectPerformance({ subjects, style }) {
  const [showAll, setShowAll] = useState(false);
  const visible = showAll ? subjects : subjects.slice(0, PREVIEW);

  return (
    <Card className="px-3.5 pt-3.5 pb-3 lg:px-5 lg:pt-4 lg:pb-4 motion-safe:animate-fadeUp" style={style}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-[17px] lg:text-[19px] text-curio-ink">Subject performance</h2>
        {subjects.length > PREVIEW && (
          <button
            type="button"
            onClick={() => setShowAll((v) => !v)}
            aria-expanded={showAll}
            className="text-[12px] lg:text-[13px] font-bold text-curio-accent rounded hover:underline underline-offset-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent"
          >
            {showAll ? "Show less" : "See all"}
          </button>
        )}
      </div>
      <ul className="mt-2.5 space-y-2.5">
        {visible.map((s, i) => {
          const c = SUBJECT_COLORS[subjects.indexOf(s) % SUBJECT_COLORS.length];
          return (
            <li key={s.id} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)_36px] items-center gap-2.5" title={`${s.name}: ${s.percent}%`}>
              <span className="text-[11.5px] lg:text-[13px] leading-[14px] lg:leading-[16px] text-curio-ink">{s.name}</span>
              <span
                className="h-[6px] rounded-full bg-[#E1E4EF] overflow-hidden"
                role="progressbar"
                aria-label={s.name}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={s.percent}
              >
                <span className={`block h-full rounded-full transition-[width] duration-700 ease-out ${c.bar}`} style={{ width: `${s.percent}%`, transitionDelay: `${i * 80}ms` }} />
              </span>
              <span className={`text-right text-[11.5px] lg:text-[12.5px] font-bold ${c.text}`}>{s.percent}%</span>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
