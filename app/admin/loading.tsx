import { Skeleton } from "@/components/ui/Skeleton";

export default function AdminLoading() {
  return (
    <div className="space-y-8" aria-busy="true">
      {/* Header + Refresh */}
      <div className="flex flex-col gap-4 border-b border-outline-subtle pb-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <Skeleton className="h-8 w-48 sm:h-9 sm:w-56" />
          <Skeleton className="h-4 w-72 max-w-full" />
        </div>
        <Skeleton className="h-10 w-44 rounded-xl" />
      </div>

      {/* KPI Summary */}
      <div className="grid gap-3 sm:grid-cols-3">
        {Array.from({ length: 3 }, (_, idx) => (
          <div
            key={idx}
            className="flex items-center justify-between gap-3 rounded-2xl border border-outline-subtle bg-surface-card px-4 py-3.5"
          >
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-7 w-10" />
          </div>
        ))}
      </div>

      {/* Admin Sections */}
      {Array.from({ length: 7 }, (_, idx) => (
        <section key={idx} className="space-y-3">
          <Skeleton className="h-6 w-52" />
          <div className="space-y-3 rounded-2xl border border-outline-subtle bg-surface-card p-4">
            <Skeleton className="h-4 w-64 max-w-full" />
            <div className="grid gap-3 sm:grid-cols-2">
              <Skeleton className="h-10 w-full rounded-xl" />
              <Skeleton className="h-10 w-full rounded-xl" />
            </div>
            <Skeleton className="h-10 w-36 rounded-xl" />
          </div>
        </section>
      ))}
    </div>
  );
}
