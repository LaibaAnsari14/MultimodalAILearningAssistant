import { Layers, RefreshCw, Sparkles } from "lucide-react";
import Card from "@/components/ui/Card";
import NotificationAction from "./NotificationAction";
import NotificationMeta from "./NotificationMeta";

const KIND_ICONS = { revise: Sparkles, refresh: RefreshCw, flashcards: Layers };

/**
 * Personal revision suggestion.
 * @param {import("@/services/notificationsService").AppNotification} notification
 * @param {(id: string) => void} onRead
 */
export default function SuggestionCard({ notification, onRead }) {
  const { id, kind, title, action, createdAt, read } = notification;
  const Icon = KIND_ICONS[kind] ?? Sparkles;

  return (
    <Card as="article" className="flex gap-3 px-3 py-3 lg:px-4 lg:py-3.5 transition-shadow duration-200 hover:shadow-md">
      <span className="mt-0.5 w-[26px] h-[26px] lg:w-[30px] lg:h-[30px] rounded-[7px] bg-[#DDF0F4] text-[#1593A6] flex items-center justify-center flex-shrink-0">
        <Icon className="w-[16px] h-[16px]" strokeWidth={1.9} aria-hidden="true" />
      </span>
      <div className="flex-1 min-w-0">
        <h3 className="text-[14px] lg:text-[15px] font-semibold text-curio-ink">{title}</h3>
        <div className="mt-1.5 flex items-center justify-between gap-3">
          {action ? <NotificationAction action={action} onActivate={() => onRead(id)} className="text-[12.5px] lg:text-[13.5px]" /> : <span />}
          <NotificationMeta createdAt={createdAt} read={read} />
        </div>
      </div>
    </Card>
  );
}
