import Card from "@/components/ui/Card";

/**
 * Small metric card.
 * @param {string} label
 * @param {string} value - already formatted
 * @param {React.ComponentType} icon
 * @param {string} iconClassName - colour classes for the icon
 */
export default function StatCard({ label, value, icon: Icon, iconClassName = "text-curio-accent" }) {
  return (
    <Card className="px-3 py-3.5 lg:px-5 lg:py-5 transition-shadow duration-200 hover:shadow-md">
      <div className="flex items-start justify-between gap-2">
        <p className="text-[10.5px] lg:text-[11px] uppercase tracking-wide text-curio-muted">{label}</p>
        <Icon className={`w-[16px] h-[16px] lg:w-[18px] lg:h-[18px] ${iconClassName}`} strokeWidth={1.8} aria-hidden="true" />
      </div>
      <p className="mt-1.5 text-[21px] lg:text-[26px] font-bold tracking-tight text-curio-ink">{value}</p>
    </Card>
  );
}
