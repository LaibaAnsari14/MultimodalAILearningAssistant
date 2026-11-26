/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { BookOpenText } from "lucide-react";
import ROUTES from "@/config/routes";

/**
 * AI tutor reply, rendered from typed blocks. Text blocks share one card;
 * each figure gets its own card below. Unknown block types are skipped, so
 * the backend can add new ones safely.
 *
 * @param {import("@/services/tutorService").TutorMessage} message
 */
export default function AssistantMessage({ message }) {
  const textBlocks = message.blocks.filter((b) => b.type !== "figure" && b.type !== "citation");
  const citations = message.blocks.filter((b) => b.type === "citation" && b.materialId);
  const figures = message.blocks.filter((b) => b.type === "figure");

  return (
    <div className="space-y-3 motion-safe:animate-fadeUp">
      {textBlocks.length > 0 && (
        <article className="rounded-[18px] bg-white border border-[#E6E8F2] px-4 py-4 lg:px-6 lg:py-5 shadow-[0_8px_24px_-16px_rgba(27,29,74,0.25)]">
          {textBlocks.map((b, i) => {
            if (b.type === "heading")
              return (
                <h2 key={i} className="text-[18.5px] leading-[24px] lg:text-[21px] lg:leading-[28px] text-curio-ink">
                  {b.text}
                </h2>
              );
            if (b.type === "paragraph")
              return (
                <p key={i} className="mt-1.5 text-[15.5px] leading-[24px] lg:text-[16.5px] lg:leading-[26px] text-curio-ink/90">
                  {b.text}
                </p>
              );
            if (b.type === "formula")
              return (
                <div key={i} className="mt-3 rounded-[12px] bg-[#E4E6F8] px-3.5 py-2.5 lg:px-4 lg:py-3">
                  <p className="font-mono text-[15px] lg:text-[17px] font-bold text-curio-accent">{b.expression}</p>
                  {b.legend && <p className="mt-0.5 text-[11px] lg:text-[12px] text-curio-muted">{b.legend}</p>}
                </div>
              );
            return null;
          })}
          {citations.map((c, i) => (
            <Link
              key={`cite-${i}`}
              href={ROUTES.material(c.materialId)}
              className="mt-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#D9F1F4] text-[#1593A6] text-[11px] lg:text-[12px] font-semibold transition-colors hover:bg-[#C8EBF0] focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent"
            >
              <BookOpenText className="w-[13px] h-[13px]" strokeWidth={2} aria-hidden="true" />
              <span className="font-mono">{c.label}</span>
            </Link>
          ))}
        </article>
      )}

      {figures.map((f, i) => (
        <figure
          key={i}
          className="flex gap-3 lg:gap-5 rounded-[18px] bg-white border border-[#E6E8F2] p-3 lg:p-4 shadow-[0_8px_24px_-16px_rgba(27,29,74,0.25)]"
        >
          <a
            href={f.imageUrl}
            target="_blank"
            rel="noreferrer"
            className="w-[44%] max-w-[260px] flex-shrink-0 rounded-[8px] overflow-hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent"
          >
            <img src={f.imageUrl} alt={f.caption} className="w-full h-auto transition-transform duration-300 hover:scale-[1.03]" />
          </a>
          <figcaption className="flex-1 min-w-0 pt-1">
            {f.tag && (
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#D9F1F4] text-[#1593A6] text-[10px] lg:text-[11px] font-bold uppercase tracking-wide">
                {f.tag}
              </span>
            )}
            <p className="mt-1.5 text-[13px] lg:text-[14.5px] leading-[17px] lg:leading-[20px] text-curio-ink">{f.caption}</p>
            {f.source && (
              <Link
                href={ROUTES.material(f.source.materialId)}
                className="mt-1.5 inline-block font-mono text-[10.5px] lg:text-[12px] text-curio-accent rounded hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent"
              >
                {f.source.label}
              </Link>
            )}
          </figcaption>
        </figure>
      ))}
    </div>
  );
}
