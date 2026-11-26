import Link from "next/link";
import { AudioLines, ChevronRight, FileText, Image as ImageIcon, Presentation, Video } from "lucide-react";
import ROUTES from "@/config/routes";
import Card from "@/components/ui/Card";

/** Icon, tint and tag label per result type (keys match the API `type`). */
const TYPES = {
  pdf: { icon: FileText, tile: "bg-[#E4E6F8] text-curio-accent", tag: "PDF", tagClass: "text-curio-accent" },
  slides: { icon: Presentation, tile: "bg-[#E4E6F8] text-curio-accent", tag: "SLIDES", tagClass: "text-curio-accent" },
  note: { icon: ImageIcon, tile: "bg-[#DDF0F4] text-[#1593A6]", tag: "NOTE", tagClass: "text-[#1593A6]" },
  audio: { icon: AudioLines, tile: "bg-[#DDF0F4] text-[#1593A6]", tag: "AUDIO", tagClass: "text-[#1593A6]" },
  video: { icon: Video, tile: "bg-[#F6E2E6] text-[#D04A5A]", tag: "VIDEO", tagClass: "text-[#D04A5A]" },
};

/**
 * One result section, e.g. "Lecture materials · 7".
 * @param {import("@/services/searchService").SearchResultGroup} group
 * @param {string} query
 * @param {() => void} onOpen - called before navigating to a result
 */
export default function SearchResultGroup({ group, query, onOpen }) {
  return (
    <Card className="px-3 pt-3.5 pb-2 lg:px-4 shadow-[0_8px_24px_-12px_rgba(27,29,74,0.18)] motion-safe:animate-fadeUp">
      <div className="flex items-center justify-between px-1">
        <h2 className="text-[15px] lg:text-[16px] font-bold text-curio-ink">
          {group.label} · {group.total}
        </h2>
        {group.total > group.items.length && (
          <Link
            href={ROUTES.materialsSearch(query)}
            onClick={onOpen}
            className="text-[11.5px] lg:text-[12.5px] font-bold text-curio-accent rounded hover:text-curio-primary hover:underline underline-offset-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent"
          >
            See all
          </Link>
        )}
      </div>

      <ul className="mt-1.5">
        {group.items.map((item) => {
          const t = TYPES[item.type] ?? TYPES.pdf;
          const Icon = t.icon;
          return (
            <li key={item.id}>
              <Link
                href={ROUTES.material(item.id)}
                onClick={onOpen}
                className="group flex items-center gap-3 py-1.5 px-1 rounded-[12px] transition-colors hover:bg-curio-canvas focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent"
              >
                <span className={`w-[36px] h-[36px] rounded-[10px] flex items-center justify-center flex-shrink-0 ${t.tile}`}>
                  <Icon className="w-[18px] h-[18px]" strokeWidth={1.8} aria-hidden="true" />
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block text-[14.5px] lg:text-[15px] font-bold text-curio-ink truncate">{item.title}</span>
                  <span className="block text-[11px] lg:text-[12px] text-curio-muted truncate">{item.subtitle}</span>
                </span>
                <span className={`text-[11px] lg:text-[12px] font-bold ${t.tagClass}`}>{t.tag}</span>
                <ChevronRight
                  className={`w-[16px] h-[16px] flex-shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 ${t.tagClass}`}
                  strokeWidth={2.2}
                  aria-hidden="true"
                />
              </Link>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
