/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { BookOpenText, GraduationCap, Info, Languages, Quote } from "lucide-react";
import ROUTES from "@/config/routes";

/**
 * AI tutor reply, rendered from typed blocks. Text blocks share one card;
 * each figure gets its own card below. Unknown block types are skipped, so
 * the backend can add new ones safely.
 *
 * Urdu / Roman Urdu questions get extra blocks: "translation" (the English
 * question used to search the notes), Urdu heading/paragraph (lang/dir set),
 * "definition" (English definition from the notes) and "exam_answer" (how to
 * write the answer in a quiz or exam).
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
            const rtl = b.dir === "rtl";
            if (b.type === "translation")
              return (
                <p key={i} className="mb-2.5 flex items-start gap-1.5 text-[11.5px] lg:text-[12.5px] leading-[17px] text-curio-muted">
                  <Languages className="w-[14px] h-[14px] mt-[1px] flex-shrink-0 text-curio-accent" strokeWidth={2} aria-hidden="true" />
                  <span>
                    Asked in <span className="font-semibold text-curio-ink">{b.language}</span> · searched your notes as: “{b.text}”
                  </span>
                </p>
              );
            if (b.type === "heading")
              return (
                <h2
                  key={i}
                  lang={b.lang}
                  dir={b.dir}
                  className={`text-[18.5px] leading-[24px] lg:text-[21px] lg:leading-[28px] text-curio-ink ${rtl ? "text-right leading-[34px] lg:leading-[38px]" : ""}`}
                >
                  {b.text}
                </h2>
              );
            if (b.type === "paragraph")
              return (
                <p
                  key={i}
                  lang={b.lang}
                  dir={b.dir}
                  className={`mt-1.5 text-[15.5px] leading-[24px] lg:text-[16.5px] lg:leading-[26px] text-curio-ink/90 ${rtl ? "text-right text-[17px] leading-[32px] lg:text-[18px] lg:leading-[34px]" : ""}`}
                >
                  {b.text}
                </p>
              );
            if (b.type === "definition" || b.type === "exam_answer") {
              const exam = b.type === "exam_answer";
              const Icon = exam ? GraduationCap : Quote;
              return (
                <div
                  key={i}
                  lang="en"
                  className={`mt-3 rounded-[12px] px-3.5 py-2.5 lg:px-4 lg:py-3 border ${exam ? "bg-[#EEF7EE] border-[#CFE8CF]" : "bg-[#F1F2FC] border-[#DCDFF5]"}`}
                >
                  <p className={`flex items-center gap-1.5 text-[11px] lg:text-[12px] font-bold uppercase tracking-wide ${exam ? "text-[#2D7A3A]" : "text-curio-accent"}`}>
                    <Icon className="w-[13px] h-[13px]" strokeWidth={2.2} aria-hidden="true" />
                    {b.label}
                  </p>
                  <p className="mt-1 text-[14px] lg:text-[15px] leading-[21px] lg:leading-[23px] text-curio-ink">{b.text}</p>
                </div>
              );
            }
            if (b.type === "formula")
              return (
                <div key={i} className="mt-3 rounded-[12px] bg-[#E4E6F8] px-3.5 py-2.5 lg:px-4 lg:py-3">
                  <p className="font-mono text-[15px] lg:text-[17px] font-bold text-curio-accent">{b.expression}</p>
                  {b.legend && <p className="mt-0.5 text-[11px] lg:text-[12px] text-curio-muted">{b.legend}</p>}
                </div>
              );
            if (b.type === "notice")
              return (
                <p key={i} role="note" lang={b.lang} dir={b.dir} className="mt-3 flex gap-2 rounded-[12px] bg-[#FFF6E5] border border-[#F5DFB3] px-3.5 py-2.5 text-[12.5px] lg:text-[13.5px] leading-[19px] text-[#8A5A00]">
                  <Info className="w-[15px] h-[15px] mt-[2px] flex-shrink-0" strokeWidth={2} aria-hidden="true" />
                  <span>{b.text}</span>
                </p>
              );
            return null;
          })}
          {citations.map((c, i) => (
            <Link
              key={`cite-${i}`}
              href={ROUTES.material(c.materialId, c.page)}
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
