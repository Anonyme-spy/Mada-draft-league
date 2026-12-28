import {
  PageHeaderSkeleton,
  Skeleton,
  TableSkeleton,
} from "@/components/ui/Skeleton";

export default function StandingsLoading() {
  return (
    <div className="space-y-6" aria-busy="true">
      <PageHeaderSkeleton withAction />
      <TableSkeleton rows={14} columns={7} />
      <Skeleton className="h-3.5 w-80 max-w-full" />
    </div>
  );
}
