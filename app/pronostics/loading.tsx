import {
  MatchGridSkeleton,
  Skeleton,
  TableSkeleton,
} from "@/components/ui/Skeleton";

export default function PronosticsLoading() {
  return (
    <div className="space-y-6" aria-busy="true">
      {/* Header + Counters */}
      <div className="flex flex-col gap-4 border-b border-outline-subtle pb-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-2">
          <Skeleton className="h-8 w-44 sm:h-9 sm:w-52" />
          <Skeleton className="h-4 w-72 max-w-full" />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Skeleton className="h-7 w-28 rounded-full" />
          <Skeleton className="h-7 w-28 rounded-full" />
          <Skeleton className="h-7 w-28 rounded-full" />
        </div>
      </div>

      {/* Week Anchor Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {Array.from({ length: 6 }, (_, idx) => (
          <Skeleton key={idx} className="h-7 w-16 rounded-full" />
        ))}
      </div>

      {/* Week Matches */}
      <section className="space-y-3">
        <Skeleton className="h-6 w-32" />
        <MatchGridSkeleton count={6} />
      </section>

      {/* Classement pronos */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-4 w-24" />
        </div>
        <TableSkeleton rows={5} columns={4} />
      </section>
    </div>
  );
}
