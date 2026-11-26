import Card from "@/components/ui/Card";

/** Compact label/value tile (Courses, Study time, Streak). */
export default function ProfileStat({ label, value }) {
  return (
    <Card className="px-3 py-3 lg:px-5 lg:py-4 transition-shadow duration-200 hover:shadow-md">
      <p className="text-[9.5px] lg:text-[11px] uppercase tracking-wide text-curio-muted">{label}</p>
      <p className="mt-1 text-[18px] lg:text-[24px] font-bold tracking-tight text-curio-ink">{value}</p>
    </Card>
  );
}
