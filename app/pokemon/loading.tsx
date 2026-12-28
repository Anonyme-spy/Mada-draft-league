import {
  CardGridSkeleton,
  PageHeaderSkeleton,
  Skeleton,
  TableSkeleton,
} from "@/components/ui/Skeleton";

export default function PokemonLoading() {
  return (
    <div className="space-y-6" aria-busy="true">
      <PageHeaderSkeleton />

      <div className="space-y-8">
        {/* MVP Race */}
        <section className="space-y-3">
          <Skeleton className="h-7 w-44" />
          <TableSkeleton rows={10} columns={6} />
        </section>

        {/* Filter & Grid */}
        <section className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <Skeleton className="h-7 w-48" />
            <Skeleton className="h-10 w-full rounded-xl sm:w-72" />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {Array.from({ length: 6 }, (_, idx) => (
              <Skeleton key={idx} className="h-7 w-20 rounded-full" />
            ))}
          </div>
          <CardGridSkeleton count={9} />
        </section>
      </div>
    </div>
  );
}
