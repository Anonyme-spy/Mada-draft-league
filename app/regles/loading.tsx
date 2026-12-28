import { PageHeaderSkeleton, Skeleton } from "@/components/ui/Skeleton";

export default function RulesLoading() {
  return (
    <div className="space-y-6" aria-busy="true">
      <PageHeaderSkeleton />

      <div className="grid gap-6 md:grid-cols-2">
        {Array.from({ length: 6 }, (_, idx) => (
          <section
            key={idx}
            className="space-y-3 rounded-2xl border border-outline-subtle bg-surface-card p-5"
          >
            <Skeleton className="h-6 w-44" />
            <div className="space-y-2.5">
              {Array.from({ length: 5 }, (_, lineIdx) => (
                <Skeleton
                  key={lineIdx}
                  className={lineIdx === 4 ? "h-4 w-3/4" : "h-4 w-full"}
                />
              ))}
            </div>
          </section>
        ))}
      </div>

      <div className="rounded-2xl border border-outline-subtle bg-surface-card p-5 space-y-3">
        <Skeleton className="h-6 w-36" />
        <Skeleton className="h-10 w-52 rounded-xl" />
      </div>

      <div className="rounded-2xl border border-outline-subtle bg-surface-muted/70 p-5 space-y-2">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-3.5 w-full" />
        <Skeleton className="h-3.5 w-4/5" />
      </div>
    </div>
  );
}
