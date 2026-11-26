"use client";

import { useCallback, useMemo, useState } from "react";
import { CalendarDays, Clock, Flame, Trophy } from "lucide-react";

import progressService from "@/services/progressService";
import useAsyncData from "@/hooks/useAsyncData";
import { formatStudyTime, formatWeekRange, toISODate } from "@/lib/format";

import Card from "@/components/ui/Card";
import ErrorState from "@/components/ui/ErrorState";
import SelectMenu from "@/components/ui/SelectMenu";
import ProgressRing from "@/components/charts/ProgressRing";
import MiniBarChart from "@/components/charts/MiniBarChart";
import SubjectPerformance from "@/components/progress/SubjectPerformance";
import TopicHistory from "@/components/progress/TopicHistory";

/** How many past weeks the calendar menu offers. */
const WEEK_OPTIONS = 8;

const FULL_DAY = { 0: "Monday", 1: "Tuesday", 2: "Wednesday", 3: "Thursday", 4: "Friday", 5: "Saturday", 6: "Sunday" };

function StatTile({ label, value, icon: Icon, iconClass }) {
  return (
    <Card className="px-3 py-2.5 lg:px-4 lg:py-3.5 transition-shadow hover:shadow-md">
      <div className="flex items-start justify-between gap-2">
        <p className="text-[10.5px] lg:text-[11.5px] uppercase tracking-wide text-curio-muted">{label}</p>
        <Icon className={`w-[16px] h-[16px] ${iconClass}`} strokeWidth={1.8} aria-hidden="true" />
      </div>
      <p className="mt-0.5 text-[22px] lg:text-[26px] font-bold tracking-tight text-curio-ink">{value}</p>
    </Card>
  );
}

/**
 * Screen: Your progress (web view)
 * Weekly analytics from progressService; the calendar button switches week.
 */
export default function ProgressScreen() {
  const [weekStart, setWeekStart] = useState(undefined);
  const fetchProgress = useCallback(() => progressService.getProgress(weekStart), [weekStart]);
  const { data: p, loading, error, reload } = useAsyncData(fetchProgress);

  // Week choices: the latest week returned first load, then previous weeks.
  const [anchor, setAnchor] = useState(null);
  if (p && !anchor) setAnchor(p.week.start);
  const weekOptions = useMemo(() => {
    if (!anchor) return [];
    return Array.from({ length: WEEK_OPTIONS }, (_, i) => {
      const start = new Date(anchor);
      start.setDate(anchor.getDate() - i * 7);
      const end = new Date(start);
      end.setDate(start.getDate() + 6);
      return { value: toISODate(start), label: i === 0 ? `This week · ${formatWeekRange(start, end)}` : formatWeekRange(start, end) };
    });
  }, [anchor]);

  const selectedWeek = weekStart ?? (anchor ? toISODate(anchor) : undefined);

  const weekMenu = (
    <SelectMenu
      label="Choose week"
      options={weekOptions}
      value={selectedWeek}
      onChange={setWeekStart}
      renderTrigger={({ toggle, open }) => (
        <button
          type="button"
          onClick={toggle}
          aria-label="Choose week"
          aria-expanded={open}
          aria-haspopup="listbox"
          disabled={!weekOptions.length}
          className="w-[38px] h-[38px] lg:w-[42px] lg:h-[42px] rounded-[12px] bg-white border border-[#E6E8F2] flex items-center justify-center text-curio-primary transition-all hover:shadow-md hover:-translate-y-px focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent"
        >
          <CalendarDays className="w-[20px] h-[20px]" strokeWidth={1.8} aria-hidden="true" />
        </button>
      )}
    />
  );

  return (
    <div className="max-w-[1100px] mx-auto px-5 md:px-8 pt-5 lg:pt-9 pb-10">
      <header className="flex items-start gap-3 motion-safe:animate-fadeIn">
        <div className="flex-1 min-w-0">
          <h1 className="text-[24px] lg:text-[28px] tracking-tight text-curio-ink">Your progress</h1>
          <p className="text-[11.5px] lg:text-[13px] text-curio-muted">
            {p ? `${formatWeekRange(p.week.start, p.week.end)}${p.semester ? ` · Semester ${p.semester}` : ""}` : " "}
          </p>
        </div>
        {weekMenu}
      </header>

      {loading && !p ? (
        <div className="mt-5 grid gap-3 lg:grid-cols-2" aria-busy="true">
          {[150, 150, 140, 140].map((h, i) => (
            <div key={i} className="rounded-[16px] bg-[#E1E4F0] animate-pulse" style={{ height: h }} />
          ))}
        </div>
      ) : error && !p ? (
        <ErrorState title="Couldn’t load your progress" message={error.message} onRetry={reload} />
      ) : (
        <div className={`mt-4 space-y-3 lg:space-y-4 transition-opacity ${loading ? "opacity-60" : ""}`}>
          {/* Overall + stats */}
          <div className="grid grid-cols-[minmax(0,0.9fr)_minmax(0,1fr)_minmax(0,1fr)] lg:grid-cols-4 gap-2.5 lg:gap-4 motion-safe:animate-fadeUp">
            <section className="row-span-2 lg:row-span-1 rounded-[18px] bg-[#24287A] flex items-center justify-center p-3 lg:py-5 shadow-[0_14px_30px_-18px_rgba(36,40,122,0.8)]">
              <ProgressRing percent={p.overallPercent} size={88} stroke={8} label="Overall progress">
                <span className="text-[19px] font-bold leading-none text-white">{p.overallPercent}%</span>
                <span className="mt-0.5 text-[8.5px] uppercase tracking-wide text-[#8F99CF]">Overall</span>
              </ProgressRing>
            </section>
            <StatTile label="Quiz avg" value={`${p.quizAveragePercent}%`} icon={Trophy} iconClass="text-[#13866A]" />
            <StatTile label="Study" value={formatStudyTime(p.studyMinutes).replace(/h (\d+)m$/, "h$1") /* "6h 40m" -> "6h40" */} icon={Clock} iconClass="text-[#1593A6]" />
            <StatTile label="Streak" value={`${p.streakDays}d`} icon={Flame} iconClass="text-[#B7791F]" />
          </div>

          {/* Weekly charts */}
          <div className="grid grid-cols-2 gap-2.5 lg:gap-4 motion-safe:animate-fadeUp" style={{ animationDelay: "80ms" }}>
            <Card className="px-3 pt-3 pb-2.5 lg:px-5 lg:pt-4 lg:pb-3.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[13.5px] lg:text-[16px] text-curio-ink">Weekly study time</h2>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10.5px] lg:text-[11.5px] font-bold ${
                    p.studyChangePercent >= 0 ? "bg-[#DDF3EC] text-[#13866A]" : "bg-[#FCE4E6] text-[#D63A4A]"
                  }`}
                >
                  {p.studyChangePercent >= 0 ? "+" : ""}
                  {p.studyChangePercent}%
                </span>
              </div>
              <div className="mt-3">
                <MiniBarChart
                  data={p.studyByDay.map((d, i) => ({ label: d.day, title: FULL_DAY[i], value: d.minutes }))}
                  format={(v) => formatStudyTime(v)}
                  barClassName="bg-[#BFE5EC]"
                  highlightClassName="bg-[#1593A6]"
                  highlight={[p.studyByDay.length - 1]}
                  caption="Study time per day this week"
                  height={76}
                  barWidthClassName="w-[11px] lg:w-[16px]"
                />
              </div>
            </Card>

            <Card className="px-3 pt-3 pb-2.5 lg:px-5 lg:pt-4 lg:pb-3.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[13.5px] lg:text-[16px] text-curio-ink">Quiz score trend</h2>
                <span className="px-2 py-0.5 rounded-full bg-[#E1E3FA] text-curio-accent text-[10.5px] lg:text-[11.5px] font-bold">
                  {p.quizAveragePercent}%
                </span>
              </div>
              <div className="mt-3">
                <MiniBarChart
                  data={p.quizByDay.map((d, i) => ({ label: d.day, title: FULL_DAY[i], value: d.percent }))}
                  max={100}
                  format={(v) => `${v}%`}
                  barClassName="bg-[#CDD0EE]"
                  caption="Average quiz score per day this week"
                  height={76}
                  barWidthClassName="w-[11px] lg:w-[16px]"
                />
              </div>
            </Card>
          </div>

          <div className="grid gap-3 lg:gap-4 lg:grid-cols-2 lg:items-start">
            <SubjectPerformance subjects={p.subjects} style={{ animationDelay: "160ms" }} />
            <TopicHistory topics={p.topics} sessionsCount={p.sessionsCount} style={{ animationDelay: "220ms" }} />
          </div>
        </div>
      )}
    </div>
  );
}
