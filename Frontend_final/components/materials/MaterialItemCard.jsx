import Link from "next/link";
import { Bookmark, Eye } from "lucide-react";
import ROUTES from "@/config/routes";
import { formatUploadMeta, formatUploader } from "@/lib/format";
import MaterialTypeIcon from "./MaterialTypeIcon";

/** Status shown on your own uploads (sharing review / AI processing). */
function statusBadge(item) {
  if (item.processingStatus === "failed") return { text: "Processing failed", cls: "bg-[#FCE4E6] text-[#D63A4A]" };
  if (item.processingStatus && item.processingStatus !== "indexed") return { text: "Processing…", cls: "bg-[#E4E6F8] text-curio-accent" };
  if (item.uploader.role === "me" && item.visibility === "pending_approval") return { text: "Pending review", cls: "bg-[#FCEFD8] text-[#B7791F]" };
  if (item.uploader.role === "me" && item.visibility === "private") return { text: "Private", cls: "bg-curio-canvas text-curio-muted" };
  return null;
}

const ACTION =
  "inline-flex items-center gap-1.5 text-[11px] lg:text-[12px] rounded transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent";

/**
 * One uploaded material: type tile, title, uploader, meta, and optional
 * View / Bookmark actions.
 *
 * @param {import("@/services/materialsService").MaterialItem} item
 * @param {boolean} [showActions=true]
 * @param {(id: string) => void} [onToggleBookmark]
 */
export default function MaterialItemCard({ item, showActions = true, onToggleBookmark }) {
  const href = ROUTES.material(item.id);
  const badge = statusBadge(item);

  return (
    <article className="group relative flex items-center gap-3 px-2.5 py-2.5 lg:px-3.5 lg:py-3 rounded-[14px] bg-white border border-[#E6E8F2] shadow-[0_1px_2px_rgba(27,29,74,0.04)] transition-shadow duration-200 hover:shadow-md motion-safe:animate-fadeIn">
      <MaterialTypeIcon type={item.type} className="w-[42px] h-[48px] lg:w-[46px] lg:h-[52px]" />

      <div className="flex-1 min-w-0">
        <Link
          href={href}
          className="block text-[14px] lg:text-[15px] font-bold text-curio-ink truncate rounded hover:text-curio-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent"
        >
          {item.title}
        </Link>
        <p className="mt-0.5 text-[11px] lg:text-[12px] text-curio-accent truncate">{formatUploader(item.uploader)}</p>
        <p className="mt-0.5 text-[10.5px] lg:text-[11.5px] text-curio-muted truncate">
          {formatUploadMeta(item)}
          {badge && <span className={`ml-2 px-1.5 py-[1px] rounded-full text-[10px] font-semibold ${badge.cls}`}>{badge.text}</span>}
        </p>
      </div>

      {showActions && (
        <div className="flex flex-col items-start gap-2.5 pl-1 flex-shrink-0">
          <Link href={href} className={`${ACTION} text-curio-muted hover:text-curio-ink`}>
            <Eye className="w-[14px] h-[14px]" strokeWidth={1.9} aria-hidden="true" />
            View
          </Link>
          <button
            type="button"
            onClick={() => onToggleBookmark?.(item.id)}
            aria-pressed={item.bookmarked}
            aria-label={item.bookmarked ? `Remove bookmark: ${item.title}` : `Bookmark: ${item.title}`}
            className={`${ACTION} text-curio-accent hover:text-curio-primary`}
          >
            <Bookmark
              className={`w-[14px] h-[14px] transition-transform duration-200 ${item.bookmarked ? "fill-current scale-110" : ""}`}
              strokeWidth={1.9}
              aria-hidden="true"
            />
            {item.bookmarked ? "Saved" : "Bookmark"}
          </button>
        </div>
      )}
    </article>
  );
}
