import { CardGridSkeleton, PageHeaderSkeleton } from "@/components/ui/Skeleton";

export default function CoachesLoading() {
  return (
    <div className="space-y-6" aria-busy="true">
      <PageHeaderSkeleton />
      <CardGridSkeleton count={14} />
    </div>
  );
}
