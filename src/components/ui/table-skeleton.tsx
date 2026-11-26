import { Skeleton } from "@/components/ui/skeleton";

/** Branded skeleton for admin/business data tables. */
export function TableSkeleton({ rows = 6, cols = 4 }: { rows?: number; cols?: number }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-line" aria-busy="true">
      <div className="flex gap-3 border-b border-line bg-cream px-4 py-3">
        {Array.from({ length: cols }).map((_, index) => (
          <Skeleton key={index} className="h-3 flex-1" />
        ))}
      </div>
      {Array.from({ length: rows }).map((_, rowIndex) => (
        <div key={rowIndex} className="flex gap-3 border-b border-line/60 px-4 py-3 last:border-0">
          {Array.from({ length: cols }).map((_, colIndex) => (
            <Skeleton key={colIndex} className={colIndex === 0 ? "h-3 w-1/4" : "h-3 flex-1"} />
          ))}
        </div>
      ))}
    </div>
  );
}

export function ChartSkeleton() {
  return (
    <div className="flex h-32 items-end gap-1" aria-busy="true">
      {Array.from({ length: 16 }).map((_, index) => (
        <Skeleton key={index} className="flex-1" style={{ height: `${20 + ((index * 37) % 70)}%` }} />
      ))}
    </div>
  );
}
