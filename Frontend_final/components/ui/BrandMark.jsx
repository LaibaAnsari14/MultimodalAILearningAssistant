import AppLogo from "./AppLogo";

/** App logo tile + "CurioCortex" wordmark used in screen headers. */
export default function BrandMark() {
  return (
    <div className="group flex items-center gap-3">
      <AppLogo
        priority
        className="w-[38px] h-[38px] lg:w-[44px] lg:h-[44px] rounded-[10px] lg:rounded-[12px] shadow-[0_4px_12px_-6px_rgba(47,49,146,0.45)] transition-transform duration-300 group-hover:rotate-[-8deg] group-hover:scale-105"
      />
      <span className="text-[20px] lg:text-[22px] font-bold tracking-tight text-curio-ink">CurioCortex</span>
    </div>
  );
}
