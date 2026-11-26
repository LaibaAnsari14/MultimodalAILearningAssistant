/* eslint-disable @next/next/no-img-element */
import { AudioLines, FileText } from "lucide-react";

/**
 * Student message: attachments (image / audio / file) and/or text, right-aligned.
 * @param {import("@/services/tutorService").TutorMessage} message
 */
export default function UserMessage({ message }) {
  return (
    <div className="flex flex-col items-end gap-2 motion-safe:animate-fadeUp">
      {message.attachments.map((a) =>
        a.kind === "image" ? (
          <a
            key={a.id}
            href={a.url}
            target="_blank"
            rel="noreferrer"
            className="block rounded-[6px] overflow-hidden shadow-sm transition-transform hover:scale-[1.02] focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent"
          >
            <img src={a.url} alt={a.name || "Attached image"} className="w-[122px] lg:w-[150px] h-auto object-cover" />
          </a>
        ) : a.kind === "audio" ? (
          <audio key={a.id} controls src={a.url} className="h-10 max-w-[260px]" aria-label={a.name} />
        ) : (
          <span
            key={a.id}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-[12px] bg-white border border-[#E2E5F0] text-[13px] text-curio-ink max-w-[80%]"
          >
            {a.kind === "audio" ? <AudioLines className="w-4 h-4" /> : <FileText className="w-4 h-4 text-curio-accent" />}
            <span className="truncate">{a.name}</span>
          </span>
        )
      )}
      {message.text && (
        <p className="max-w-[85%] lg:max-w-[70%] px-4 py-3 rounded-[16px] rounded-br-[6px] bg-curio-primary text-white text-[14px] lg:text-[15px] leading-[20px] lg:leading-[22px] whitespace-pre-wrap">
          {message.text}
        </p>
      )}
    </div>
  );
}
