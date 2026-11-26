import { SalonCardSkeleton, Skeleton, StoryRailSkeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div aria-busy="true" aria-label="در حال بارگذاری زیبا تایم">
      <section className="bg-cream">
        <div className="container-bt grid min-h-[520px] items-center gap-6 py-12 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-6 lg:col-start-7">
            <Skeleton className="h-9 w-3/4" />
            <Skeleton className="h-9 w-1/2" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-14 w-full rounded-full" />
            <div className="flex gap-3">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-4 w-32" />
            </div>
          </div>
        </div>
      </section>

      <section className="bg-cream py-8">
        <div className="container-bt">
          <StoryRailSkeleton />
        </div>
      </section>

      <section className="py-10">
        <div className="container-bt space-y-5">
          <Skeleton className="h-5 w-40" />
          <div className="flex gap-4 overflow-hidden">
            {Array.from({ length: 7 }).map((_, index) => (
              <Skeleton key={index} className="h-40 w-[150px] shrink-0 rounded-2xl" />
            ))}
          </div>
        </div>
      </section>

      <section className="py-6">
        <div className="container-bt grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <SalonCardSkeleton key={index} />
          ))}
        </div>
      </section>
    </div>
  );
}
