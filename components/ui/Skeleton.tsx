import type { HTMLAttributes } from "react";
import { twMerge } from "tailwind-merge";

export function Skeleton({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      aria-hidden="true"
      className={twMerge(
        "animate-pulse motion-reduce:animate-none rounded-lg bg-surface-elevated/80",
        className
      )}
      {...props}
    />
  );
}

export function PageHeaderSkeleton({
  withAction = false,
}: {
  withAction?: boolean;
}) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="space-y-2">
        <Skeleton className="h-8 w-52 sm:h-9 sm:w-64" />
        <Skeleton className="h-4 w-72 max-w-full" />
      </div>
      {withAction && <Skeleton className="h-10 w-64 max-w-full rounded-xl" />}
    </div>
  );
}

export function TableSkeleton({
  rows = 8,
  columns = 5,
}: {
  rows?: number;
  columns?: number;
}) {
  return (
    <div
      aria-hidden="true"
      className="overflow-hidden rounded-2xl border border-outline-subtle bg-surface-card"
    >
      <div className="border-b border-outline-subtle bg-surface-muted/80 px-4 py-3">
        <div
          className="grid gap-3"
          style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: columns }, (_, colIdx) => (
            <Skeleton key={colIdx} className="h-3.5 w-16 max-w-full" />
          ))}
        </div>
      </div>
      <div className="divide-y divide-outline-subtle/70">
        {Array.from({ length: rows }, (_, rowIdx) => (
          <div
            key={rowIdx}
            className="grid items-center gap-3 px-4 py-3"
            style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
          >
            {Array.from({ length: columns }, (_, colIdx) => (
              <Skeleton
                key={colIdx}
                className={colIdx === 1 ? "h-4 w-28 max-w-full" : "h-4 w-12 max-w-full"}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function MatchGridSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div aria-hidden="true" className="grid gap-3 md:grid-cols-2">
      {Array.from({ length: count }, (_, idx) => (
        <div
          key={idx}
          className="space-y-3 rounded-2xl border border-outline-subtle bg-surface-card p-4"
        >
          <div className="flex items-center justify-between gap-2">
            <Skeleton className="h-4 w-20 rounded-full" />
            <Skeleton className="h-4 w-16 rounded-full" />
          </div>
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 flex-1 items-center gap-2.5">
              <Skeleton className="h-9 w-9 shrink-0 rounded-full" />
              <div className="min-w-0 flex-1 space-y-1.5">
                <Skeleton className="h-4 w-28 max-w-full" />
                <Skeleton className="h-3 w-16" />
              </div>
            </div>
            <Skeleton className="h-8 w-14 shrink-0 rounded-xl" />
            <div className="flex min-w-0 flex-1 items-center justify-end gap-2.5">
              <div className="min-w-0 flex-1 space-y-1.5 text-right">
                <Skeleton className="ml-auto h-4 w-28 max-w-full" />
                <Skeleton className="ml-auto h-3 w-16" />
              </div>
              <Skeleton className="h-9 w-9 shrink-0 rounded-full" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function CardGridSkeleton({
  count = 6,
  columns = "sm:grid-cols-2 lg:grid-cols-3",
}: {
  count?: number;
  columns?: string;
}) {
  return (
    <div aria-hidden="true" className={twMerge("grid gap-4", columns)}>
      {Array.from({ length: count }, (_, idx) => (
        <div
          key={idx}
          className="space-y-4 rounded-2xl border border-outline-subtle bg-surface-card p-5"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <Skeleton className="h-11 w-11 shrink-0 rounded-full" />
              <div className="min-w-0 flex-1 space-y-1.5">
                <Skeleton className="h-4 w-32 max-w-full" />
                <Skeleton className="h-3 w-20" />
              </div>
            </div>
            <Skeleton className="h-5 w-10 rounded-full" />
          </div>
          <Skeleton className="h-12 w-full rounded-xl" />
          <div className="flex items-center justify-between border-t border-outline-subtle/70 pt-3">
            <Skeleton className="h-3.5 w-16" />
            <Skeleton className="h-3.5 w-20" />
          </div>
        </div>
      ))}
    </div>
  );
}
