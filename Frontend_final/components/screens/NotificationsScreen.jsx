"use client";

import { useMemo, useState } from "react";
import { RefreshCw } from "lucide-react";

import notificationsService from "@/services/notificationsService";
import useAsyncData from "@/hooks/useAsyncData";
import { formatDayLabel } from "@/lib/format";

import Card from "@/components/ui/Card";
import PageHeader from "@/components/ui/PageHeader";
import SegmentedTabs from "@/components/ui/SegmentedTabs";
import TeacherNotificationCard from "@/components/notifications/TeacherNotificationCard";
import SuggestionCard from "@/components/notifications/SuggestionCard";

const fetchNotifications = () => notificationsService.list();

/**
 * Screen: Notifications (web view)
 * Teacher announcements + personal revision suggestions, All / Unread filter.
 * Read state updates optimistically, then syncs via notificationsService.
 */
export default function NotificationsScreen() {
  const { data, loading, error, reload } = useAsyncData(fetchNotifications);
  const [tab, setTab] = useState("all");
  const [locallyRead, setLocallyRead] = useState(() => new Set());
  const [allRead, setAllRead] = useState(false);

  const items = useMemo(
    () => (data ?? []).map((n) => ({ ...n, read: n.read || allRead || locallyRead.has(n.id) })),
    [data, allRead, locallyRead]
  );
  const unreadCount = items.filter((n) => !n.read).length;
  const visible = tab === "unread" ? items.filter((n) => !n.read) : items;
  const teacherItems = visible.filter((n) => n.audience === "teacher");
  const suggestionItems = visible.filter((n) => n.audience === "suggestion");
  const updateItems = visible.filter((n) => n.audience !== "teacher" && n.audience !== "suggestion");

  const markRead = (id) => {
    setLocallyRead((prev) => new Set(prev).add(id));
    notificationsService.markRead(id).catch(() => {});
  };

  const markAllRead = () => {
    setAllRead(true);
    notificationsService.markAllRead().catch(() => setAllRead(false));
  };

  return (
    <div className="max-w-[760px] mx-auto px-5 md:px-8 pt-5 lg:pt-9 pb-10">
      <PageHeader title="Notifications" />

      <div className="mt-5 flex items-center justify-between gap-3 motion-safe:animate-fadeIn">
        <SegmentedTabs
          label="Filter notifications"
          value={tab}
          onChange={setTab}
          tabs={[
            { id: "all", label: "All" },
            { id: "unread", label: `Unread (${unreadCount})` },
          ]}
        />
        <button
          type="button"
          onClick={markAllRead}
          disabled={unreadCount === 0}
          className="text-[13px] lg:text-[14px] font-semibold text-curio-accent rounded transition-colors hover:text-curio-primary hover:underline underline-offset-2 disabled:text-curio-muted disabled:no-underline disabled:cursor-default focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent"
        >
          Mark all read
        </button>
      </div>

      {loading && !data ? (
        <ListSkeleton />
      ) : error && !data ? (
        <Card className="mt-8 p-6 text-center">
          <p className="text-[15px] font-semibold">Couldn’t load notifications</p>
          <p className="mt-1 text-[13px] text-curio-muted">{error.message}</p>
          <button
            type="button"
            onClick={reload}
            className="mt-4 inline-flex items-center gap-2 h-[38px] px-4 rounded-[12px] bg-curio-primary text-white text-[14px] font-semibold hover:bg-curio-accent transition-colors"
          >
            <RefreshCw className="w-4 h-4" aria-hidden="true" /> Try again
          </button>
        </Card>
      ) : visible.length === 0 ? (
        <p className="mt-12 text-center text-[14px] text-curio-muted motion-safe:animate-fadeIn">
          {tab === "unread" ? "You’re all caught up." : "No notifications yet."}
        </p>
      ) : (
        <>
          {teacherItems.length > 0 && (
            <section className="mt-6 motion-safe:animate-fadeUp" aria-labelledby="teacher-heading">
              <div className="flex items-baseline justify-between">
                <h2 id="teacher-heading" className="text-[15px] lg:text-[16px] font-semibold text-curio-ink">
                  From your teacher
                </h2>
                <span className="text-[11.5px] lg:text-[12.5px] text-curio-muted">
                  {formatDayLabel(teacherItems[0].createdAt)}
                </span>
              </div>
              <div className="mt-2.5 space-y-3">
                {teacherItems.map((n) => (
                  <TeacherNotificationCard key={n.id} notification={n} onRead={markRead} />
                ))}
              </div>
            </section>
          )}

          {updateItems.length > 0 && (
            <section className="mt-6 motion-safe:animate-fadeUp" aria-labelledby="updates-heading">
              <h2 id="updates-heading" className="text-[15px] lg:text-[16px] font-semibold text-curio-ink">
                Updates
              </h2>
              <div className="mt-2.5 space-y-3">
                {updateItems.map((n) => (
                  <TeacherNotificationCard key={n.id} notification={n} onRead={markRead} />
                ))}
              </div>
            </section>
          )}

          {suggestionItems.length > 0 && (
            <section
              className="mt-6 motion-safe:animate-fadeUp"
              style={{ animationDelay: "100ms" }}
              aria-labelledby="suggestions-heading"
            >
              <h2 id="suggestions-heading" className="text-[15px] lg:text-[16px] font-semibold text-curio-ink">
                A little revision, for you
              </h2>
              <p className="mt-0.5 text-[11.5px] lg:text-[12.5px] text-curio-muted">
                Personal suggestions, not teacher announcements.
              </p>
              <div className="mt-2.5 space-y-2.5">
                {suggestionItems.map((n) => (
                  <SuggestionCard key={n.id} notification={n} onRead={markRead} />
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}

function ListSkeleton() {
  return (
    <div className="mt-6 space-y-3" aria-busy="true" aria-label="Loading notifications">
      {[120, 120, 64, 64].map((h, i) => (
        <div key={i} className="rounded-[16px] bg-[#E1E4F0] animate-pulse" style={{ height: h }} />
      ))}
    </div>
  );
}
