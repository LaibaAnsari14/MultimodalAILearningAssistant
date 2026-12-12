import { CalendarDays } from "lucide-react";
import SelectField from "@/components/form/SelectField";

/**
 * Week dropdown for uploads: the semester's teaching weeks with their dates
 * (Fall 2026: weeks 1–17, 31 Aug – 25 Dec; final exams 26–31 Dec).
 *
 * @param {{weekNo: number, label: string}[]} weeks
 * @param {string} value - week number as a string ("" = none chosen)
 * @param {{start: string, end: string}|null} [finals] - shown as a hint under the field
 */
export default function WeekSelect({ id = "week", label = "Week", weeks, value, onChange, error, disabled = false, finals = null, compact = false }) {
  const finalsHint =
    finals && !error
      ? `Final exams: ${new Date(`${finals.start}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short" })} – ${new Date(
          `${finals.end}T00:00:00`
        ).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}`
      : "";
  return (
    <div>
      <SelectField
        id={id}
        label={label}
        icon={compact ? undefined : CalendarDays}
        options={weeks.map((w) => ({ value: String(w.weekNo), label: compact ? `Week ${w.weekNo}` : w.label }))}
        placeholder={weeks.length ? "Choose a week" : "Loading weeks…"}
        value={value}
        onChange={onChange}
        error={error}
        disabled={disabled || !weeks.length}
      />
      {finalsHint && !compact && <p className="mt-1.5 text-[11.5px] text-curio-muted">{finalsHint}</p>}
    </div>
  );
}
