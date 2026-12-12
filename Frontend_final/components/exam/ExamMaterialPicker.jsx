"use client";

import { Check, Lock, Minus } from "lucide-react";

import MaterialTypeIcon from "@/components/materials/MaterialTypeIcon";

/**
 * Clickable list of the exam's week materials, grouped by week. The exam summary,
 * quiz and flashcards are generated from every ticked material.
 *
 * @param {{id: string, title: string, type: string, weekNo: number|null, uploader: {name: string, role: string},
 *          processingStatus: string, visibility?: string, studentUpload?: boolean}[]} materials
 * @param {string[]} value - ticked material ids
 * @param {(ids: string[]) => void} onChange
 */
export default function ExamMaterialPicker({ materials, value, onChange, disabled = false }) {
  const selectable = materials.filter((m) => m.processingStatus === "indexed");
  const selected = new Set(value);

  const weeks = [];
  for (const m of materials) {
    const key = m.weekNo ?? 0;
    let group = weeks.find((w) => w.weekNo === key);
    if (!group) weeks.push((group = { weekNo: key, items: [] }));
    group.items.push(m);
  }
  weeks.sort((a, b) => (a.weekNo || 99) - (b.weekNo || 99));

  const setMany = (ids, on) => {
    const next = new Set(value);
    ids.forEach((id) => (on ? next.add(id) : next.delete(id)));
    onChange([...next]);
  };

  if (!materials.length) {
    return <p className="mt-2 text-[13.5px] text-curio-muted">No materials for these weeks yet.</p>;
  }

  return (
    <div className="mt-2">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px]">
        <span className="text-curio-muted">
          {value.length} of {selectable.length} selected
        </span>
        <button
          type="button"
          disabled={disabled}
          onClick={() => setMany(selectable.filter((m) => !m.studentUpload).map((m) => m.id), true)}
          className="font-semibold text-curio-accent hover:underline disabled:opacity-50"
        >
          All lectures
        </button>
        <button type="button" disabled={disabled || !value.length} onClick={() => onChange([])} className="font-semibold text-curio-accent hover:underline disabled:opacity-50">
          Clear
        </button>
      </div>

      <div className="mt-2 space-y-2.5">
        {weeks.map((w) => {
          const ids = w.items.filter((m) => m.processingStatus === "indexed").map((m) => m.id);
          const ticked = ids.filter((id) => selected.has(id)).length;
          const state = ticked === 0 ? "none" : ticked === ids.length ? "all" : "some";
          return (
            <fieldset key={w.weekNo} className="rounded-[14px] bg-white border border-[#E6E8F2] overflow-hidden">
              <legend className="sr-only">{w.weekNo ? `Week ${w.weekNo}` : "No week"}</legend>
              <button
                type="button"
                disabled={disabled || !ids.length}
                onClick={() => setMany(ids, state !== "all")}
                aria-pressed={state === "all"}
                className="w-full flex items-center gap-2.5 px-3.5 py-2 bg-[#F4F5FB] text-left text-[13px] font-bold text-curio-ink hover:bg-[#ECEEF8] disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-curio-accent"
              >
                <Box state={state} />
                {w.weekNo ? `Week ${w.weekNo}` : "No week"}
                <span className="ml-auto text-[11.5px] font-normal text-curio-muted">
                  {ticked}/{ids.length}
                </span>
              </button>
              <ul>
                {w.items.map((m) => {
                  const ready = m.processingStatus === "indexed";
                  const on = selected.has(m.id);
                  return (
                    <li key={m.id} className="border-t border-[#EEF0F6]">
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={on}
                        disabled={disabled || !ready}
                        onClick={() => setMany([m.id], !on)}
                        className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-left hover:bg-curio-canvas disabled:opacity-60 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-curio-accent"
                      >
                        <Box state={on ? "all" : "none"} />
                        <MaterialTypeIcon type={m.type} />
                        <span className="flex-1 min-w-0">
                          <span className={`block text-[13.5px] text-curio-ink truncate ${on ? "font-semibold" : ""}`}>{m.title}</span>
                          <span className="flex items-center gap-1 text-[11.5px] text-curio-muted">
                            {m.studentUpload && m.visibility === "private" && <Lock className="w-3 h-3" aria-hidden="true" />}
                            {m.studentUpload
                              ? `Student upload · ${m.uploader?.role === "me" ? (m.visibility === "private" ? "Yours, private" : "Yours") : m.uploader?.name}`
                              : m.uploader?.role === "me"
                                ? "You"
                                : m.uploader?.name}
                            {!ready && " · Still processing"}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </fieldset>
          );
        })}
      </div>
    </div>
  );
}

function Box({ state }) {
  return (
    <span
      aria-hidden="true"
      className={`w-[18px] h-[18px] flex-shrink-0 rounded-[5px] border flex items-center justify-center ${
        state === "none" ? "border-[#C9CDE3] bg-white" : "bg-curio-primary border-curio-primary text-white"
      }`}
    >
      {state === "all" && <Check className="w-3 h-3" strokeWidth={3} />}
      {state === "some" && <Minus className="w-3 h-3" strokeWidth={3} />}
    </span>
  );
}
