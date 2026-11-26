import { CircleCheck } from "lucide-react";
import { formatFileSize } from "@/lib/format";

/**
 * Progress card shown while (and right after) uploading.
 * @param {"uploading"|"done"} status
 * @param {number} progress - 0..1
 * @param {number} totalBytes
 */
export default function UploadProgress({ status, progress, totalBytes }) {
  const percent = Math.round(progress * 100);
  const done = status === "done";

  return (
    <div
      role="status"
      aria-live="polite"
      className="rounded-[14px] bg-[#E1E4EF] px-3.5 py-3 lg:px-4 lg:py-4 shadow-[0_10px_24px_-16px_rgba(27,29,74,0.4)] motion-safe:animate-fadeUp"
    >
      <div className="flex items-center justify-between text-[11.5px] lg:text-[12.5px]">
        <span className={`inline-flex items-center gap-1.5 ${done ? "text-[#13866A] font-semibold" : "text-curio-ink"}`}>
          {done && <CircleCheck className="w-[15px] h-[15px]" strokeWidth={2} aria-hidden="true" />}
          {done ? "Uploaded" : "Uploading"} · {formatFileSize(totalBytes)}
        </span>
        <span className="text-curio-accent font-medium">{percent}%</span>
      </div>
      <div
        className="mt-2 h-[7px] rounded-full bg-white/70 overflow-hidden"
        role="progressbar"
        aria-label="Upload progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
      >
        <div
          className={`h-full rounded-full transition-[width] duration-300 ease-out ${done ? "bg-[#13866A]" : "bg-curio-primary"}`}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
