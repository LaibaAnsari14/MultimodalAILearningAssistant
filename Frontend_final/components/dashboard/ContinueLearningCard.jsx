import Link from "next/link";
import ROUTES from "@/config/routes";

/**
 * Navy "Continue learning" card — links to the in-progress material.
 * @param {{materialId: string, title: string, topic: string, progressPercent: number}} item
 */
export default function ContinueLearningCard({ item }) {
  return (
    <Link
      href={ROUTES.material(item.materialId)}
      className="group h-full flex flex-col justify-between rounded-[18px] bg-[#24287A] px-[15px] py-4 lg:p-7 text-white
        shadow-[0_14px_30px_-18px_rgba(36,40,122,0.8)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_20px_40px_-18px_rgba(36,40,122,0.9)]
        focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent focus-visible:ring-offset-2"
    >
      <div>
        <div className="flex items-start justify-between gap-3">
          <span className="inline-flex items-center h-[22px] lg:h-[26px] px-2.5 lg:px-3 rounded-full bg-curio-badgeBg text-curio-badgeText text-[10px] lg:text-[11px] font-bold uppercase tracking-wide">
            Continue learning
          </span>
          <span className="text-[11px] lg:text-[13px] text-[#CAD0EE]">{item.progressPercent}%</span>
        </div>

        <h2 className="mt-3.5 lg:mt-6 text-[17.5px] leading-[23px] lg:text-[26px] lg:leading-[34px] font-medium">
          {item.title}
        </h2>
        {item.topic && (
          <p className="mt-2 lg:mt-3 text-[12.5px] lg:text-[14.5px] text-[#CAD0EE]">{item.topic}</p>
        )}
      </div>

      <div
        className="mt-3 lg:mt-8 h-[6px] lg:h-[8px] rounded-full bg-[#E5E7F0] overflow-hidden"
        role="progressbar"
        aria-label="Module progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={item.progressPercent}
      >
        <div
          className="h-full rounded-full bg-[#1593A6] transition-[width] duration-700 ease-out"
          style={{ width: `${item.progressPercent}%` }}
        />
      </div>
    </Link>
  );
}
