import { PageHeaderSkeleton, Skeleton } from "@/components/ui/Skeleton";

export default function CompteLoading() {
  return (
    <div className="space-y-6" aria-busy="true">
      <PageHeaderSkeleton withAction />

      {/* Profil */}
      <section className="overflow-hidden rounded-2xl border border-outline-subtle bg-surface-card">
        <div className="surface-card-header space-y-1.5 px-5 py-4 sm:px-6">
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-4 w-64 max-w-full" />
        </div>
        <div className="space-y-4 p-5 sm:p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            {Array.from({ length: 4 }, (_, idx) => (
              <div key={idx} className="space-y-1.5">
                <Skeleton className="h-3.5 w-24" />
                <Skeleton className="h-10 w-full rounded-xl" />
              </div>
            ))}
          </div>
          <div className="space-y-1.5">
            <Skeleton className="h-3.5 w-20" />
            <Skeleton className="h-20 w-full rounded-xl" />
          </div>
          <Skeleton className="h-10 w-36 rounded-xl" />
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        {Array.from({ length: 2 }, (_, idx) => (
          <section
            key={idx}
            className="space-y-4 rounded-2xl border border-outline-subtle bg-surface-card p-6"
          >
            <Skeleton className="h-6 w-36" />
            <div className="space-y-2">
              <Skeleton className="h-3.5 w-24" />
              <Skeleton className="h-5 w-48 max-w-full" />
            </div>
            <div className="border-t border-outline-subtle pt-4 space-y-2">
              <Skeleton className="h-3.5 w-28" />
              <Skeleton className="h-8 w-40 rounded-full" />
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
