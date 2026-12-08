import SegmentedTabs from "@/components/ui/SegmentedTabs";

const TABS = [
  { id: "mids", label: "Mid-term" },
  { id: "finals", label: "Final" },
];

/**
 * Mid-term / final switch. The weeks each exam covers are shown next to it by
 * the screen (they can be changed by the course's teachers).
 *
 * @param {"mids"|"finals"} value
 * @param {(exam: "mids"|"finals") => void} onChange
 */
export default function ExamToggle({ value, onChange }) {
  return <SegmentedTabs tabs={TABS} value={value} onChange={onChange} label="Exam" />;
}
