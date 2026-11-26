import { formatNotificationTime } from "@/lib/format";

/** "• 9:20 AM · New" (unread) or "Yesterday · Read". */
export default function NotificationMeta({ createdAt, read }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[10.5px] lg:text-[11.5px] text-curio-muted whitespace-nowrap">
      {!read && <span className="w-[5px] h-[5px] rounded-full bg-curio-accent" aria-hidden="true" />}
      <time dateTime={createdAt.toISOString()}>{formatNotificationTime(createdAt)}</time>
      <span aria-hidden="true">·</span>
      <span>{read ? "Read" : "New"}</span>
    </span>
  );
}
