import { Skeleton } from "@/components/ui/Skeleton";

export default function MatchDetailLoading() {
  return (
    <div className="space-y-6" aria-busy="true">
      <Skeleton className="h-4 w-36" />

      {/* Scoreboard Header */}
      <section className="rounded-2xl border border-outline-subtle bg-surface-card p-6">
        <div className="mb-4 flex items-center justify-between">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-5 w-20 rounded-full" />
        </div>
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-4">
          <div className="flex flex-col items-center gap-2 sm:flex-row">
            <Skeleton className="h-14 w-14 shrink-0 rounded-full" />
            <div className="space-y-1.5">
              <Skeleton className="h-5 w-32" />
              <Skeleton className="h-3.5 w-20" />
            </div>
          </div>
          <Skeleton className="h-12 w-20 rounded-2xl" />
          <div className="flex flex-col items-center gap-2 sm:flex-row-reverse">
            <Skeleton className="h-14 w-14 shrink-0 rounded-full" />
            <div className="space-y-1.5 sm:text-right">
              <Skeleton className="h-5 w-32" />
              <Skeleton className="ml-auto h-3.5 w-20" />
            </div>
          </div>
        </div>
      </section>

      {/* Per-Pokémon Match Stats */}
      <section className="grid gap-4 md:grid-cols-2">
        {Array.from({ length: 2 }, (_, idx) => (
          <div
            key={idx}
            className="space-y-3 rounded-2xl border border-outline-subtle bg-surface-card p-4"
          >
            <Skeleton className="h-5 w-36" />
            <div className="divide-y divide-outline-subtle/60">
              {Array.from({ length: 6 }, (_, rowIdx) => (
                <div key={rowIdx} className="flex items-center justify-between py-2">
                  <div className="flex items-center gap-2.5">
                    <Skeleton className="h-10 w-10 rounded-lg" />
                    <Skeleton className="h-4 w-24" />
                  </div>
                  <Skeleton className="h-3.5 w-24" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </section>

      {/* Roster Comparison */}
      <section className="space-y-3">
        <Skeleton className="h-6 w-48" />
        <div className="grid gap-4 md:grid-cols-2">
          {Array.from({ length: 2 }, (_, idx) => (
            <div
              key={idx}
              className="space-y-3 rounded-2xl border border-outline-subtle bg-surface-card p-4"
            >
              <Skeleton className="h-4 w-32" />
              <div className="grid grid-cols-2 gap-2">
                {Array.from({ length: 10 }, (_, pickIdx) => (
                  <div
                    key={pickIdx}
                    className="flex items-center gap-2 rounded-xl border border-outline-subtle/70 bg-surface-muted/70 p-2"
                  >
                    <Skeleton className="h-9 w-9 shrink-0 rounded-lg" />
                    <div className="min-w-0 flex-1 space-y-1">
                      <Skeleton className="h-3.5 w-20 max-w-full" />
                      <Skeleton className="h-3 w-12 rounded-full" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
