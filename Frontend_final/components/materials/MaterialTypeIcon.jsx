import {
  AlignLeft,
  AudioLines,
  File,
  FileText,
  Image as ImageIcon,
  Images,
  NotebookPen,
  Presentation,
  Video,
} from "lucide-react";
import { tone } from "@/lib/tones";

/** Icon + tone per material type (keys match the API `type` field). */
const TYPES = {
  pdf: { icon: FileText, tone: "indigo" },
  slides: { icon: Presentation, tone: "indigo" },
  audio: { icon: AudioLines, tone: "cyan" },
  video: { icon: Video, tone: "rose" },
  image: { icon: ImageIcon, tone: "amber" },
  images: { icon: Images, tone: "cyan" },
  handwritten: { icon: NotebookPen, tone: "amber" },
  text: { icon: AlignLeft, tone: "teal" },
};
const FALLBACK = { icon: File, tone: "indigo" };

/** Rounded icon tile for a material type. Size via className. */
export default function MaterialTypeIcon({ type, className = "w-[40px] h-[40px] lg:w-[44px] lg:h-[44px]" }) {
  const { icon: Icon, tone: toneName } = TYPES[type] ?? FALLBACK;
  return (
    <span className={`rounded-[10px] flex items-center justify-center flex-shrink-0 ${tone(toneName).tile} ${className}`}>
      <Icon className="w-[18px] h-[18px]" strokeWidth={1.7} aria-hidden="true" />
    </span>
  );
}
