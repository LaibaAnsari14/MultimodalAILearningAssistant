/** Placeholder layout shown while the dashboard loads. Mirrors HomeScreen's grid. */
const Block = ({ className }) => <div className={`rounded-[16px] bg-[#E1E4F0] animate-pulse ${className}`} />;

export default function DashboardSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading dashboard">
      <div className="flex items-center gap-3">
        <Block className="w-[44px] h-[44px] lg:w-[52px] lg:h-[52px] !rounded-full" />
        <div className="flex-1 space-y-2">
          <Block className="h-3 w-24" />
          <Block className="h-5 w-56" />
        </div>
      </div>
      <Block className="mt-4 h-[46px] lg:hidden" />
      <div className="mt-4 lg:mt-8 grid gap-4 lg:gap-5 lg:grid-cols-12">
        <Block className="h-[64px] lg:h-[96px] lg:col-start-9 lg:col-span-4 lg:row-start-1" />
        <Block className="h-[150px] lg:h-auto lg:col-start-1 lg:col-span-8 lg:row-start-1 lg:row-span-2" />
        <Block className="h-[110px] lg:col-start-9 lg:col-span-4 lg:row-start-2" />
        <Block className="h-[150px] lg:h-[200px] lg:col-start-1 lg:col-span-8 lg:row-start-3" />
        <Block className="h-[90px] lg:col-start-9 lg:col-span-4 lg:row-start-3" />
      </div>
    </div>
  );
}
