/* eslint-disable @next/next/no-img-element */
import { getInitials } from "@/lib/format";

/** Circular avatar: photo when `src` is set, otherwise initials. */
export default function Avatar({ name, src, className = "w-[44px] h-[44px] text-[15px]" }) {
  return (
    <div
      className={`rounded-full bg-[#E2E4F7] text-curio-accent font-bold flex items-center justify-center overflow-hidden flex-shrink-0 ${className}`}
      aria-label={name}
      title={name}
    >
      {src ? <img src={src} alt="" className="w-full h-full object-cover" /> : getInitials(name)}
    </div>
  );
}
