import Card from "@/components/ui/Card";

/** @param {{current: number, total: number, term: string}} week */
export default function AcademicWeekCard({ week }) {
  return (
    <Card className="px-3 py-3.5 lg:px-5 lg:py-5 flex items-center justify-between gap-3">
      <div>
        <p className="text-[10.5px] lg:text-[11px] font-bold uppercase tracking-wide text-curio-muted">Academic week</p>
        <p className="mt-0.5 text-[21px] lg:text-[24px] font-bold tracking-tight text-curio-ink">
          Week {week.current} of {week.total}
        </p>
      </div>
      {week.term && (
        <span className="px-2.5 py-1 rounded-full bg-[#E2E4F7] text-curio-accent text-[11px] font-semibold whitespace-nowrap">
          {week.term}
        </span>
      )}
    </Card>
  );
}
