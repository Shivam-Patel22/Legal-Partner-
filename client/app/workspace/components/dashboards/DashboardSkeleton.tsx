'use client';

interface DashboardSkeletonProps {
  kpiCount?: number;
}

export function DashboardSkeleton({ kpiCount = 6 }: DashboardSkeletonProps) {
  return (
    <div className="flex flex-col gap-6 animate-pulse motion-reduce:animate-none">
      {/* Top row of KPI cards */}
      <div className={`grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-${Math.min(kpiCount, 6)} gap-3.5`}>
        {[...Array(kpiCount)].map((_, i) => (
          <div
            key={i}
            className="lp-card rounded-[3px] p-3.5 min-h-[96px] flex flex-col justify-between"
          >
            <div className="h-2.5 bg-[var(--lp-background)] rounded w-2/3" />
            <div className="h-6 bg-[var(--lp-border)]/20 rounded w-1/3 my-2" />
            <div className="h-2 bg-[var(--lp-background)] rounded w-1/2" />
          </div>
        ))}
      </div>

      {/* Two-column panels skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="lp-card rounded-[3px] p-5 h-72 flex flex-col justify-between">
          <div className="h-4 bg-[var(--lp-background)] rounded w-1/3" />
          <div className="space-y-3">
            <div className="h-3 bg-[var(--lp-background)] rounded w-full" />
            <div className="h-3 bg-[var(--lp-background)] rounded w-5/6" />
            <div className="h-3 bg-[var(--lp-background)] rounded w-4/6" />
          </div>
          <div className="h-3 bg-[var(--lp-background)] rounded w-1/4" />
        </div>
        <div className="lp-card rounded-[3px] p-5 h-72 flex flex-col justify-between">
          <div className="h-4 bg-[var(--lp-background)] rounded w-1/3" />
          <div className="space-y-3">
            <div className="h-3 bg-[var(--lp-background)] rounded w-full" />
            <div className="h-3 bg-[var(--lp-background)] rounded w-5/6" />
            <div className="h-3 bg-[var(--lp-background)] rounded w-4/6" />
          </div>
          <div className="h-3 bg-[var(--lp-background)] rounded w-1/4" />
        </div>
      </div>
    </div>
  );
}
