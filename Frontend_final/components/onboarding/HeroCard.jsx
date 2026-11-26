import Image from "next/image";
import FeatureChip from "./FeatureChip";

/**
 * Rounded photo card with a format badge (top) and feature chips (bottom).
 * Keeps the design's 350:381 proportion and scales with its container.
 *
 * @param {{src: string, alt: string}} image
 * @param {string} badge
 * @param {{id: string, icon: string, label: string}[]} features
 */
export default function HeroCard({ image, badge, features = [] }) {
  return (
    <div className="group relative w-full aspect-[350/381] rounded-[40px] lg:rounded-[48px] overflow-hidden bg-curio-lavender shadow-[0_20px_50px_-20px_rgba(27,29,74,0.35)] motion-safe:animate-scaleIn">
      <Image
        src={image.src}
        alt={image.alt}
        fill
        priority
        sizes="(min-width: 1024px) 520px, 90vw"
        className="object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.04]"
      />
      {/* Soft light wash so chips/badge read cleanly over the photo */}
      <div className="absolute inset-0 bg-white/10" aria-hidden="true" />

      {badge && (
        <span
          className="absolute top-[11%] left-[7%] inline-flex items-center h-[20px] lg:h-[26px] px-[10px] lg:px-3 rounded-full bg-curio-badgeBg text-curio-badgeText text-[10px] lg:text-[11px] font-bold uppercase tracking-wider motion-safe:animate-fadeIn"
          style={{ animationDelay: "300ms" }}
        >
          {badge}
        </span>
      )}

      {features.length > 0 && (
        <div className="absolute left-[5%] right-[5.5%] bottom-[6.3%] flex flex-col gap-[9px] lg:gap-3">
          {features.map((f, i) => (
            <FeatureChip
              key={f.id}
              icon={f.icon}
              label={f.label}
              style={{ animationDelay: `${350 + i * 100}ms` }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
