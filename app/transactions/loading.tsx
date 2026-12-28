import { PageHeaderSkeleton, Skeleton } from "@/components/ui/Skeleton";

export default function TransactionsLoading() {
  return (
    <div className="space-y-6" aria-busy="true">
      <PageHeaderSkeleton />

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Feed */}
        <section className="space-y-4 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-2">
              <Skeleton className="h-9 w-20 rounded-full" />
              <Skeleton className="h-9 w-28 rounded-full" />
              <Skeleton className="h-9 w-24 rounded-full" />
            </div>
            <Skeleton className="h-9 w-40 rounded-xl" />
          </div>
          <div className="space-y-3">
            {Array.from({ length: 5 }, (_, idx) => (
              <div
                key={idx}
                className="space-y-2.5 rounded-2xl border border-outline-subtle bg-surface-card p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <Skeleton className="h-8 w-8 rounded-full" />
                    <Skeleton className="h-4 w-32" />
                  </div>
                  <Skeleton className="h-5 w-20 rounded-full" />
                </div>
                <Skeleton className="h-4 w-56 max-w-full" />
              </div>
            ))}
          </div>
        </section>

        {/* Remaining F/A */}
        <aside className="space-y-3">
          <Skeleton className="h-6 w-40" />
          <div className="divide-y divide-outline-subtle/70 rounded-2xl border border-outline-subtle bg-surface-card">
            {Array.from({ length: 14 }, (_, idx) => (
              <div key={idx} className="flex items-center justify-between px-4 py-2.5">
                <Skeleton className="h-3.5 w-24" />
                <Skeleton className="h-3.5 w-10" />
              </div>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}
