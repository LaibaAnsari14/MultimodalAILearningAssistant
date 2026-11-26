import { CircleAlert, FileCheck, FileText, Headphones, Image as ImageIcon, ShieldCheck, Video } from "lucide-react";
import Card from "@/components/ui/Card";
import NotificationAction from "./NotificationAction";
import NotificationMeta from "./NotificationMeta";

const KIND_ICONS = {
  pdf: FileText,
  audio: Headphones,
  image: ImageIcon,
  video: Video,
  processed: FileCheck,
  review_request: ShieldCheck,
  review_result: ShieldCheck,
  failed: CircleAlert,
};

/**
 * Teacher announcement (new material/audio...) or a system update (processed, review...).
 * @param {import("@/services/notificationsService").AppNotification} notification
 * @param {(id: string) => void} onRead
 */
export default function TeacherNotificationCard({ notification, onRead }) {
  const { id, kind, title, message, teacher, course, action, createdAt, read } = notification;
  const Icon = KIND_ICONS[kind] ?? FileText;

  return (
    <Card as="article" className="px-3.5 py-3.5 lg:px-5 lg:py-4 transition-shadow duration-200 hover:shadow-md">
      <div className="flex items-center gap-2">
        <Icon className="w-[18px] h-[18px] text-curio-accent flex-shrink-0" strokeWidth={1.9} aria-hidden="true" />
        <h3 className="text-[14.5px] lg:text-[15.5px] font-bold text-curio-ink">{title}</h3>
      </div>

      {teacher && (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <span className="text-[12px] lg:text-[13px] font-semibold text-curio-ink">{teacher.name}</span>
          {teacher.isAllocated && (
            <span className="px-1.5 py-0.5 rounded-[5px] bg-[#E6E7FA] text-curio-accent text-[9.5px] lg:text-[10.5px] font-semibold">
              Your allocated teacher
            </span>
          )}
        </div>
      )}

      {course && (
        <p className="mt-1.5 text-[11.5px] lg:text-[12.5px] text-curio-muted">
          {course.code} {course.name} · Sem {course.semester} · Section {course.section}
        </p>
      )}

      {!teacher && message && <p className="mt-1.5 text-[12.5px] lg:text-[13.5px] leading-[19px] text-curio-muted">{message}</p>}

      <div className="mt-3 flex items-center justify-between gap-3">
        {action ? (
          <NotificationAction action={action} onActivate={() => onRead(id)} className="text-[13px] lg:text-[14px]" />
        ) : (
          <span />
        )}
        <NotificationMeta createdAt={createdAt} read={read} />
      </div>
    </Card>
  );
}
