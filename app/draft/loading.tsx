import {
  PageHeaderSkeleton,
  Skeleton,
  TableSkeleton,
} from "@/components/ui/Skeleton";

export default function DraftLoading() {
  return (
    <div className="space-y-6" aria-busy="true">
      <PageHeaderSkeleton />

      {/* Draft Status Banner */}
      <section className="flex flex-col gap-3 rounded-2xl border border-outline-subtle bg-surface-card p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <Skeleton className="h-6 w-20 rounded-full" />
          <Skeleton className="h-4 w-56 max-w-full" />
        </div>
        <Skeleton className="h-4 w-36" />
      </section>

      {/* Tableau de draft par tour (Serpentin) */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <Skeleton className="h-7 w-64 max-w-full" />
          <Skeleton className="h-3.5 w-40" />
        </div>
        <TableSkeleton rows={11} columns={8} />
      </section>

      {/* Per-coach draft cards */}
      <div className="grid gap-4 md:grid-cols-2">
        {Array.from({ length: 4 }, (_, idx) => (
          <section
            key={idx}
            className="space-y-3 rounded-2xl border border-outline-subtle bg-surface-card p-4"
          >
            <div className="flex items-center justify-between border-b border-outline-subtle/70 pb-3">
              <div className="flex items-center gap-2.5">
                <Skeleton className="h-8 w-8 rounded-full" />
                <div className="space-y-1">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-3 w-20" />
                </div>
              </div>
              <Skeleton className="h-6 w-20 rounded-lg" />
            </div>
            <div className="space-y-1.5">
              {Array.from({ length: 6 }, (_, rowIdx) => (
                <Skeleton key={rowIdx} className="h-8 w-full rounded-xl" />
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
