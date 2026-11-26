import Link from "next/link";
import { ArrowLeft } from "lucide-react";

/** Square white back button linking to `href`. */
export default function BackButton({ href, label = "Go back" }) {
  return (
    <Link
      href={href}
      aria-label={label}
      className="group w-[36px] h-[36px] lg:w-[40px] lg:h-[40px] rounded-[10px] bg-white flex items-center justify-center text-curio-ink shadow-[0_1px_2px_rgba(27,29,74,0.06)]
        transition-all duration-200 hover:shadow-md active:scale-95
        focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent"
    >
      <ArrowLeft
        className="w-[18px] h-[18px] transition-transform duration-200 group-hover:-translate-x-0.5"
        strokeWidth={2}
        aria-hidden="true"
      />
    </Link>
  );
}
