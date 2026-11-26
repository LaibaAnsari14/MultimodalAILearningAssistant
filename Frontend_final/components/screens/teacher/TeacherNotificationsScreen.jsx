"use client";

import { useMemo, useState } from "react";
import { Bell, CalendarCheck, CircleAlert, FileCheck, ShieldCheck } from "lucide-react";

import { teacherNotificationsService } from "@/services/notificationsService";
import useAsyncData from "@/hooks/useAsyncData";
import { formatClockTime, formatDayLabel } from "@/lib/format";
import { tone } from "@/lib/tones";

import Card from "@/components/ui/Card";
import PageHeader from "@/components/ui/PageHeader";
import SegmentedTabs from "@/components/ui/SegmentedTabs";
import ErrorState from "@/components/ui/ErrorState";
import NotificationAction from "@/components/notifications/NotificationAction";

const fetchNotifications = () => teacherNotificationsService.list();

const KIND = {
  processed: { icon: FileCheck, tone: "green" },
  review_request: { icon: ShieldCheck, tone: "amber" },
  failed: { icon: CircleAlert, tone: "danger" },
  reminder: { icon: CalendarCheck, tone: "indigo" },
};

function isToday(date) {
  return formatDayLabel(date) === "Today";
}

/**
 * Teacher screen 06: Notifications — upload status and student review requests,
 * grouped Today / Earlier, with All / Unread filter.
 */
export default function TeacherNotificationsScreen() {
  const { data, loading, error, reload } = useAsyncData(fetchNotifications);
  const [tab, setTab] = useState("all");
  const [read, setRead] = useState(() => new Set());
  const [allRead, setAllRead] = useState(false);

  const items = useMemo(() => (data ?? []).map((n) => ({ ...n, read: n.read || allRead || read.has(n.id) })), [data, allRead, read]);
  const unread = items.filter((n) => !n.read).length;
  const visible = tab === "unread" ? items.filter((n) => !n.read) : items;
  const groups = [
    { id: "today", label: "Today", items: visible.filter((n) => isToday(n.createdAt)) },
    { id: "earlier", label: "Earlier", items: visible.filter((n) => !isToday(n.createdAt)) },
  ].filter((g) => g.items.length);

  const markRead = (id) => {
    setRead((prev) => new Set(prev).add(id));
    teacherNotificationsService.markRead(id).catch(() => {});
  };
  const markAll = () => {
    setAllRead(true);
    teacherNotificationsService.markAllRead().catch(() => setAllRead(false));
  };

  return (
    <div className="max-w-[760px] mx-auto px-5 md:px-8 pt-5 lg:pt-9 pb-10">
      <PageHeader title="Notifications" />

      <div className="mt-5 flex items-center justify-between gap-3">
        <SegmentedTabs
          label="Filter notifications"
          value={tab}
          onChange={setTab}
          tabs={[
            { id: "all", label: "All" },
            { id: "unread", label: `Unread (${unread})` },
          ]}
        />
        <button
          type="button"
          onClick={markAll}
          disabled={unread === 0}
          className="text-[13px] lg:text-[14px] font-semibold text-curio-accent hover:underline underline-offset-2 disabled:text-curio-muted disabled:no-underline"
        >
          Mark all read
        </button>
      </div>

      {loading && !data ? (
        <div className="mt-6 space-y-3" aria-busy="true">
          {[150, 150].map((h, i) => (
            <div key={i} className="rounded-[16px] bg-[#E1E4F0] animate-pulse" style={{ height: h }} />
          ))}
        </div>
      ) : error && !data ? (
        <ErrorState title="Couldn’t load notifications" message={error.message} onRetry={reload} />
      ) : groups.length === 0 ? (
        <p className="mt-12 text-center text-[14px] text-curio-muted">{tab === "unread" ? "You’re all caught up." : "No notifications yet."}</p>
      ) : (
        groups.map((g) => (
          <section key={g.id} className="mt-6 motion-safe:animate-fadeUp" aria-label={g.label}>
            <h2 className="text-[16px] lg:text-[17px] font-bold text-curio-ink">{g.label}</h2>
            <div className="mt-2.5 space-y-3">
              {g.items.map((n) => {
                const k = KIND[n.kind] ?? { icon: Bell, tone: "indigo" };
                const Icon = k.icon;
                return (
                  <Card key={n.id} as="article" className="px-4 py-4 lg:px-5">
                    <div className="flex items-start gap-3">
                      <span className={`w-[38px] h-[38px] rounded-[10px] flex items-center justify-center flex-shrink-0 ${tone(k.tone).tile}`}>
                        <Icon className="w-[19px] h-[19px]" strokeWidth={1.7} aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <h3 className="text-[16px] font-bold text-curio-ink">{n.title}</h3>
                        <p className="mt-0.5 flex items-center gap-1.5 text-[11.5px] text-curio-muted">
                          {!n.read && <span className="w-[5px] h-[5px] rounded-full bg-curio-accent" aria-hidden="true" />}
                          {formatDayLabel(n.createdAt)}, {formatClockTime(n.createdAt)} · {n.read ? "Read" : "New"}
                        </p>
                      </div>
                    </div>
                    <p className="mt-3 text-[13.5px] leading-[20px] text-curio-muted">{n.message}</p>
                    {n.course && (
                      <p className="mt-2 text-[11.5px] text-curio-muted">
                        {n.course.code} · Section {n.course.section}
                      </p>
                    )}
                    {n.action && (
                      <NotificationAction action={n.action} onActivate={() => markRead(n.id)} className="mt-3 text-[14px]" />
                    )}
                  </Card>
                );
              })}
            </div>
          </section>
        ))
      )}

      <div className="mt-6 flex items-start gap-3 rounded-[14px] bg-[#E1E4EF] px-4 py-3">
        <Bell className="w-[17px] h-[17px] mt-0.5 text-curio-muted" strokeWidth={1.8} aria-hidden="true" />
        <div>
          <p className="text-[12.5px] font-semibold text-curio-ink">Keeping notifications quiet</p>
          <p className="text-[12px] text-curio-muted">Only upload status & student review requests are enabled.</p>
        </div>
      </div>
    </div>
  );
}
