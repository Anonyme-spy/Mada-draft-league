import { MatchGridSkeleton, PageHeaderSkeleton } from "@/components/ui/Skeleton";

export default function MatchesLoading() {
  return (
    <div className="space-y-6" aria-busy="true">
      <PageHeaderSkeleton withAction />
      <MatchGridSkeleton count={6} />
    </div>
  );
}
