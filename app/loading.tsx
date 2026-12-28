import {
  MatchGridSkeleton,
  Skeleton,
  TableSkeleton,
} from "@/components/ui/Skeleton";

export default function HomeLoading() {
  return (
    <div className="space-y-8" aria-busy="true">
      {/* Scoreboard */}
      <div className="scoreboard flex flex-col gap-4 border-y-2 border-primary bg-surface-card p-4 md:flex-row md:items-center md:justify-between md:px-6">
        <Skeleton className="h-9 w-40" />
        <Skeleton className="h-6 w-72 max-w-full" />
        <div className="flex items-center justify-between gap-4">
          <Skeleton className="h-7 w-24" />
          <Skeleton className="h-11 w-40 rounded-lg" />
        </div>
      </div>

      {/* Statut du Draft & Pronostics */}
      <div className="grid gap-3 sm:grid-cols-2">
        {Array.from({ length: 2 }, (_, idx) => (
          <div
            key={idx}
            className="flex items-center justify-between gap-4 rounded-2xl border border-outline-subtle bg-surface-card p-4"
          >
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex items-center gap-2">
                <Skeleton className="h-4 w-36" />
                <Skeleton className="h-5 w-16 rounded-full" />
              </div>
              <Skeleton className="h-3.5 w-48 max-w-full" />
            </div>
            <Skeleton className="h-4 w-4 shrink-0" />
          </div>
        ))}
      </div>

      {/* Current Week Matches */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="space-y-1.5">
            <Skeleton className="h-7 w-48" />
            <Skeleton className="h-3.5 w-32" />
          </div>
          <Skeleton className="h-4 w-20" />
        </div>
        <MatchGridSkeleton count={6} />
      </section>

      {/* Top 5 Standings + Latest Transactions */}
      <div className="grid gap-6 lg:grid-cols-5">
        <section className="space-y-3 lg:col-span-3">
          <div className="flex items-center justify-between">
            <Skeleton className="h-7 w-44" />
            <Skeleton className="h-4 w-20" />
          </div>
          <TableSkeleton rows={5} columns={5} />
        </section>

        <section className="space-y-3 lg:col-span-2">
          <div className="flex items-center justify-between">
            <Skeleton className="h-7 w-44" />
            <Skeleton className="h-4 w-20" />
          </div>
          <div className="divide-y divide-outline-subtle/70 rounded-2xl border border-outline-subtle bg-surface-card">
            {Array.from({ length: 5 }, (_, idx) => (
              <div key={idx} className="flex items-center gap-3 p-3.5">
                <Skeleton className="h-8 w-8 shrink-0 rounded-full" />
                <div className="min-w-0 flex-1 space-y-1.5">
                  <Skeleton className="h-3.5 w-32" />
                  <Skeleton className="h-3 w-44 max-w-full" />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Annonces de la ligue */}
      <section className="space-y-3">
        <Skeleton className="h-7 w-48" />
        <div className="grid gap-3 md:grid-cols-3">
          {Array.from({ length: 3 }, (_, idx) => (
            <div
              key={idx}
              className="space-y-3 rounded-2xl border border-outline-subtle bg-surface-card p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <Skeleton className="h-5 w-14 rounded-full" />
                <Skeleton className="h-3.5 w-24" />
              </div>
              <Skeleton className="h-5 w-40 max-w-full" />
              <div className="space-y-1.5">
                <Skeleton className="h-3.5 w-full" />
                <Skeleton className="h-3.5 w-5/6" />
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
