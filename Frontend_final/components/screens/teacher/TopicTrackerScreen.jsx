"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Bell, BookOpen, Sparkles } from "lucide-react";

import ROUTES from "@/config/routes";
import teacherService from "@/services/teacherService";
import useAsyncData from "@/hooks/useAsyncData";

import Card from "@/components/ui/Card";
import IconButton from "@/components/ui/IconButton";
import PageHeader from "@/components/ui/PageHeader";
import Switch from "@/components/ui/Switch";
import ErrorState from "@/components/ui/ErrorState";
import SelectField from "@/components/form/SelectField";

/**
 * Teacher screen 02: Topic tracker — mark weeks / sub-topics as taught per section.
 * A week toggle applies to all its sub-topics. Updates are optimistic.
 */
export default function TopicTrackerScreen() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const allocationParam = params.get("allocation") ?? undefined;

  const fetchTracker = useCallback(() => teacherService.getTracker(allocationParam), [allocationParam]);
  const { data, loading, error, reload } = useAsyncData(fetchTracker);
  const [weeks, setWeeks] = useState([]);
  const [saveError, setSaveError] = useState("");

  useEffect(() => {
    if (data) setWeeks(data.weeks);
  }, [data]);

  const changeAllocation = (id) => router.replace(`${pathname}?allocation=${id}`, { scroll: false });

  const toggle = async (weekIndex, topicId, taught) => {
    const previous = weeks;
    setSaveError("");
    setWeeks((ws) =>
      ws.map((w, i) => {
        if (i !== weekIndex) return w;
        if (w.topicId === topicId) {
          return { ...w, taught, topics: w.topics.map((t) => ({ ...t, taught })) };
        }
        const topics = w.topics.map((t) => (t.topicId === topicId ? { ...t, taught } : t));
        return { ...w, topics, taught: topics.length > 0 && topics.every((t) => t.taught) };
      })
    );
    try {
      await teacherService.setTaught(data.allocation.id, topicId, taught);
    } catch (err) {
      setWeeks(previous);
      setSaveError(err.message || "Couldn’t save. Please try again.");
    }
  };

  const bell = <IconButton icon={Bell} href={ROUTES.teacher.notifications} label="Notifications" className="!border-0 !bg-transparent hover:!bg-white" />;

  return (
    <div className="max-w-[860px] mx-auto px-5 md:px-8 pt-5 lg:pt-9 pb-10">
      <PageHeader title="Topic Tracker" fallbackHref={ROUTES.teacher.home} action={bell} />

      {loading && !data ? (
        <div className="mt-5 space-y-3" aria-busy="true">
          {[80, 60, 72, 72].map((h, i) => (
            <div key={i} className="rounded-[16px] bg-[#E1E4F0] animate-pulse" style={{ height: h }} />
          ))}
        </div>
      ) : error && !data ? (
        <ErrorState title="Couldn’t load the tracker" message={error.message} onRetry={reload} />
      ) : !data.allocation ? (
        <p className="mt-10 text-center text-[14px] text-curio-muted">No courses are allocated to you yet.</p>
      ) : (
        <>
          <Card className="mt-5 flex items-center gap-3 px-3 py-3">
            <span className="w-[44px] h-[44px] rounded-[12px] bg-[#E4E6F5] text-curio-accent flex items-center justify-center flex-shrink-0">
              <BookOpen className="w-[20px] h-[20px]" strokeWidth={1.7} aria-hidden="true" />
            </span>
            <div className="flex-1 -mt-1.5">
              <SelectField
                id="tracker-allocation"
                options={data.allocations.map((a) => ({ value: a.id, label: a.label }))}
                value={data.allocation.id}
                onChange={changeAllocation}
              />
            </div>
          </Card>

          {saveError && (
            <p role="alert" className="mt-3 text-[13px] text-red-500">
              {saveError}
            </p>
          )}

          {weeks.length === 0 ? (
            <div className="mt-8 text-center">
              <p className="text-[14px] text-curio-muted">
                No topics yet for {data.allocation.code}. Upload a week’s lecture material and its topics are detected automatically.
              </p>
            </div>
          ) : (
            <div className="mt-5 space-y-6">
              {weeks.map((w, wi) => (
                <section key={w.topicId} aria-labelledby={`week-${w.topicId}`} className="motion-safe:animate-fadeUp">
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <h2 id={`week-${w.topicId}`} className="text-[16.5px] lg:text-[18px] font-bold text-curio-ink">
                        Week {String(w.weekNo).padStart(2, "0")}: {w.name}
                      </h2>
                      {w.materialTitle && w.materialTitle !== w.name && (
                        <p className="text-[11.5px] text-curio-muted truncate">{w.materialTitle}</p>
                      )}
                    </div>
                    <Switch label={`Week ${w.weekNo} taught`} checked={w.taught} onChange={(v) => toggle(wi, w.topicId, v)} />
                  </div>

                  <div className="mt-2.5 space-y-2.5">
                    {w.topics.map((t) => (
                      <Card key={t.topicId} className="flex items-center gap-3 px-3.5 py-3.5 lg:px-4">
                        <div className="flex-1 min-w-0">
                          <p className="text-[14.5px] lg:text-[15px] text-curio-ink">{t.name}</p>
                          {t.taught ? (
                            <span className="mt-1 inline-block px-2 py-[1px] rounded-[5px] bg-[#D2F5E5] text-[#13866A] text-[11px] font-semibold">Taught</span>
                          ) : (
                            <span className="mt-0.5 block text-[12px] text-curio-muted">Not taught yet</span>
                          )}
                        </div>
                        <Switch label={`${t.name} taught`} checked={t.taught} onChange={(v) => toggle(wi, t.topicId, v)} />
                      </Card>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}

          <Link
            href={ROUTES.teacher.upload(data.allocation.offeredId)}
            className="mt-6 h-[50px] lg:h-[52px] flex items-center justify-center gap-2.5 rounded-[14px] bg-curio-primary text-white text-[15.5px] font-bold transition-all hover:bg-curio-accent active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent focus-visible:ring-offset-2"
          >
            <Sparkles className="w-[18px] h-[18px] text-[#7FE3DA]" strokeWidth={1.8} aria-hidden="true" />
            Add New Material +
          </Link>
        </>
      )}
    </div>
  );
}
