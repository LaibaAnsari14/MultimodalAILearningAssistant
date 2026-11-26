import Image from "next/image";

export const LOGO_SRC = "/images/brand/curio-logo.jpg";

/**
 * CurioCortex brand logo tile — the single logo used across all screens.
 * Size and corner radius are set by the caller via className
 * (e.g. "w-[84px] h-[84px] rounded-[18px]").
 *
 * The source image has an off-white backdrop; `mix-blend-multiply` on a
 * white tile makes it blend into a clean white square.
 */
export default function AppLogo({ className = "", priority = false }) {
  return (
    <div className={`relative overflow-hidden bg-white flex-shrink-0 ${className}`}>
      <Image
        src={LOGO_SRC}
        alt="CurioCortex logo"
        fill
        priority={priority}
        sizes="128px"
        className="object-cover scale-[1.3] brightness-[1.05] contrast-[1.08] mix-blend-multiply"
      />
    </div>
  );
}
