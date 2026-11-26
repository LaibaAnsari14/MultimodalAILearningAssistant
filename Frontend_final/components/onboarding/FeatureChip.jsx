import {
  AlignLeft,
  AudioLines,
  CalendarCheck,
  ChartLine,
  FileText,
  Layers,
  MessageCircle,
  ScanLine,
  Target,
} from "lucide-react";

/** Maps data-level icon keys (from content / API) to icon components. */
const ICONS = {
  document: FileText,
  scan: ScanLine,
  audio: AudioLines,
  chat: MessageCircle,
  summary: AlignLeft,
  cards: Layers,
  progress: ChartLine,
  target: Target,
  calendar: CalendarCheck,
};

/** Frosted white chip listing one supported input format. */
export default function FeatureChip({ icon, label, style }) {
  const Icon = ICONS[icon] ?? FileText;

  return (
    <div
      style={style}
      className="group h-[34px] lg:h-[44px] flex items-center gap-[10px] lg:gap-3 pl-[15px] lg:pl-5 pr-3 rounded-[12px] lg:rounded-[14px]
        bg-white/90 backdrop-blur-sm shadow-[0_1px_2px_rgba(27,29,74,0.06)]
        transition-all duration-300 hover:bg-white hover:translate-x-1 hover:shadow-md
        motion-safe:animate-fadeUp"
    >
      <Icon
        className="w-[15px] h-[15px] lg:w-[18px] lg:h-[18px] text-curio-accent flex-shrink-0 transition-transform duration-300 group-hover:scale-110"
        strokeWidth={2}
        aria-hidden="true"
      />
      <span className="text-[12px] lg:text-[14px] font-semibold text-curio-ink truncate">{label}</span>
    </div>
  );
}
