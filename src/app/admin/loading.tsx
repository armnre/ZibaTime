import { ChartSkeleton, TableSkeleton } from "@/components/ui/table-skeleton";

export default function AdminLoading() {
  return (
    <div className="space-y-5" aria-busy="true">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="h-24 rounded-2xl border border-line bg-white p-4">
            <ChartSkeleton />
          </div>
        ))}
      </div>
      <TableSkeleton rows={7} cols={5} />
    </div>
  );
}
