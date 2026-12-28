import { MatchGridSkeleton, Skeleton } from "@/components/ui/Skeleton";

export default function CoachProfileLoading() {
  return (
    <div className="space-y-8" aria-busy="true">
      <Skeleton className="h-4 w-28" />

      {/* Profile Header */}
      <section className="rounded-2xl border border-outline-subtle bg-surface-card p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <Skeleton className="h-14 w-14 shrink-0 rounded-full" />
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Skeleton className="h-8 w-44" />
                <Skeleton className="h-5 w-10 rounded-full" />
              </div>
              <Skeleton className="h-4 w-32" />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5 sm:flex sm:gap-3">
            {Array.from({ length: 3 }, (_, idx) => (
              <div
                key={idx}
                className="space-y-1.5 rounded-xl border border-outline-subtle bg-surface-muted px-3.5 py-2 text-center"
              >
                <Skeleton className="mx-auto h-3 w-12" />
                <Skeleton className="mx-auto h-5 w-14" />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Roster */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Skeleton className="h-7 w-40" />
          <Skeleton className="h-6 w-28 rounded-full" />
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 9 }, (_, idx) => (
            <div
              key={idx}
              className="rounded-2xl border border-outline-subtle bg-surface-card p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <Skeleton className="h-14 w-14 shrink-0 rounded-xl" />
                  <div className="space-y-2">
                    <Skeleton className="h-5 w-28" />
                    <div className="flex gap-1">
                      <Skeleton className="h-4 w-12 rounded-full" />
                      <Skeleton className="h-4 w-12 rounded-full" />
                    </div>
                  </div>
                </div>
                <Skeleton className="h-6 w-12 rounded-lg" />
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-outline-subtle/70 pt-2.5">
                <Skeleton className="h-3.5 w-24" />
                <Skeleton className="h-3.5 w-14" />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Schedule */}
      <section className="space-y-3">
        <Skeleton className="h-7 w-36" />
        <MatchGridSkeleton count={4} />
      </section>
    </div>
  );
}
