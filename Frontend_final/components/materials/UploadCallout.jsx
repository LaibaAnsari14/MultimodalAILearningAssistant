import Link from "next/link";
import { CloudUpload } from "lucide-react";
import Card from "@/components/ui/Card";

/**
 * Card with the "Upload material" button.
 * @param {string} href - upload route (pre-selects the course)
 * @param {string} [title] - optional heading ("Upload your material")
 * @param {string} [note]  - optional right-hand note ("Your uploads")
 */
export default function UploadCallout({ href, title, note, style }) {
  return (
    <Card style={style} className="px-3 py-3 lg:px-4 lg:py-4 shadow-[0_8px_24px_-14px_rgba(27,29,74,0.18)] motion-safe:animate-fadeUp">
      {(title || note) && (
        <div className="mb-2 flex items-baseline justify-between gap-3 px-0.5">
          {title && <h2 className="text-[15px] lg:text-[16px] font-bold text-curio-ink">{title}</h2>}
          {note && <span className="text-[11px] lg:text-[12px] text-curio-muted">{note}</span>}
        </div>
      )}
      <Link
        href={href}
        className="group h-[34px] lg:h-[42px] flex items-center justify-center gap-2 rounded-[10px] bg-curio-primary text-white text-[14px] lg:text-[15px] font-semibold
          transition-all duration-200 hover:bg-curio-accent hover:shadow-[0_10px_24px_-10px_rgba(47,49,146,0.7)] active:scale-[0.99]
          focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent focus-visible:ring-offset-2"
      >
        <CloudUpload
          className="w-[18px] h-[18px] transition-transform duration-200 group-hover:-translate-y-0.5"
          strokeWidth={2}
          aria-hidden="true"
        />
        Upload material
      </Link>
    </Card>
  );
}
