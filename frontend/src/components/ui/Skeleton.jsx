import { cn } from '../../lib/utils'

export function Skeleton({ className, ...props }) {
  return (
    <div
      className={cn('skeleton-bone', className)}
      {...props}
    />
  )
}

/**
 * DashboardSkeleton - Exactly mirrors the Dashboard layout
 */
export function DashboardSkeleton() {
  return (
    <div className="space-y-5 animate-in fade-in duration-300">
      {/* Header Skeleton */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-line/60 pb-5">
        <div className="space-y-2">
          <Skeleton className="h-3 w-28" />
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-4 w-96 max-w-full" />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-9 w-24 rounded-xl" />
          <Skeleton className="h-9 w-32 rounded-xl" />
        </div>
      </div>

      {/* Search Console Skeleton */}
      <div className="rounded-2xl border border-line/70 bg-white p-2.5 shadow-2xs">
        <Skeleton className="h-11 w-full rounded-xl" />
      </div>

      {/* Top Main Grid: [Left 1.55fr | Right 1fr] */}
      <div className="grid gap-4 xl:grid-cols-[1.55fr_1fr]">
        {/* Left Container */}
        <div className="rounded-2xl border border-line/80 bg-white p-5 shadow-soft space-y-6">
          {/* Market Category Header */}
          <div className="flex items-center justify-between border-b border-line/60 pb-4">
            <div className="flex items-center gap-3">
              <Skeleton className="h-10 w-10 rounded-xl" />
              <div className="space-y-1.5">
                <Skeleton className="h-5 w-40" />
                <Skeleton className="h-3 w-28" />
              </div>
            </div>
            <Skeleton className="h-6 w-20 rounded-full" />
          </div>

          {/* Metrics Row: Opportunity Index Card (280px) + 4-Metric Grid */}
          <div className="grid gap-4 sm:grid-cols-[280px_1fr] lg:grid-cols-[290px_1fr] items-stretch">
            {/* Opportunity Index Card */}
            <div className="flex flex-col justify-between rounded-2xl border border-line/80 bg-[#FBFCFE] p-5 shadow-2xs space-y-4">
              <div>
                <div className="flex items-center justify-between">
                  <Skeleton className="h-3.5 w-28" />
                  <Skeleton className="h-4.5 w-20 rounded-full" />
                </div>
                <div className="mt-3 flex items-baseline gap-2">
                  <Skeleton className="h-10 w-28" />
                  <Skeleton className="h-4 w-10" />
                </div>
              </div>
              <div className="space-y-2 pt-1">
                <Skeleton className="h-2 w-full rounded-full" />
                <div className="flex justify-between">
                  <Skeleton className="h-2.5 w-24" />
                  <Skeleton className="h-2.5 w-20" />
                </div>
              </div>
            </div>

            {/* 4 Metrics Grid */}
            <div className="grid grid-cols-2 gap-2.5">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="rounded-xl border border-line/70 bg-[#FBFCFE] p-3 space-y-2">
                  <Skeleton className="h-2.5 w-20" />
                  <Skeleton className="h-6 w-16" />
                  <Skeleton className="h-2 w-24" />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Container: Directional Risk Panel */}
        <div className="rounded-2xl border border-line/80 bg-white p-5 shadow-soft flex flex-col justify-between space-y-5">
          <div className="flex items-center justify-between border-b border-line/60 pb-3">
            <div className="space-y-1">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-2.5 w-44" />
            </div>
            <Skeleton className="h-5 w-16 rounded" />
          </div>

          {/* Arc Gauge Circular Skeleton */}
          <div className="flex flex-col items-center justify-center py-4 space-y-3">
            <div className="relative flex h-36 w-36 items-center justify-center rounded-full border-4 border-dashed border-stone-200/80">
              <Skeleton className="h-10 w-14" />
            </div>
            <Skeleton className="h-3 w-24" />
          </div>

          <Skeleton className="h-9 w-full rounded-xl" />
        </div>
      </div>

      {/* Lower Row: Charts and Rankings Grid */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-line/80 bg-white p-5 shadow-soft space-y-4">
          <div className="flex items-center justify-between border-b border-line/60 pb-3">
            <Skeleton className="h-4 w-44" />
            <Skeleton className="h-4 w-20" />
          </div>
          <div className="space-y-3 pt-2">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="space-y-1">
                <div className="flex justify-between">
                  <Skeleton className="h-3 w-24" />
                  <Skeleton className="h-3 w-12" />
                </div>
                <Skeleton className="h-2 w-full rounded-full" />
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-line/80 bg-white p-5 shadow-soft space-y-4">
          <div className="flex items-center justify-between border-b border-line/60 pb-3">
            <Skeleton className="h-4 w-36" />
            <Skeleton className="h-4 w-16" />
          </div>
          <div className="space-y-2.5 pt-2">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="flex items-center justify-between rounded-xl border border-line/60 p-3">
                <div className="flex items-center gap-2.5">
                  <Skeleton className="h-7 w-7 rounded-lg" />
                  <div className="space-y-1">
                    <Skeleton className="h-3.5 w-28" />
                    <Skeleton className="h-2.5 w-16" />
                  </div>
                </div>
                <Skeleton className="h-5 w-14 rounded" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

/**
 * MarketExplorerSkeleton - Replicates Market Explorer layout
 */
export function MarketExplorerSkeleton() {
  return (
    <div className="space-y-5 animate-in fade-in duration-300">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-line/60 pb-4">
        <div className="space-y-1.5">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-7 w-56" />
        </div>
        <Skeleton className="h-9 w-40 rounded-xl" />
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="rounded-xl border border-line/70 bg-white p-4 space-y-2">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-7 w-28" />
            <Skeleton className="h-2.5 w-32" />
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        <div className="rounded-2xl border border-line/80 bg-white p-5 space-y-3">
          <Skeleton className="h-4 w-48" />
          <div className="h-64 rounded-xl skeleton-bone" />
        </div>
        <div className="rounded-2xl border border-line/80 bg-white p-5 space-y-3">
          <Skeleton className="h-4 w-36" />
          <div className="space-y-2">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-12 w-full rounded-xl" />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

/**
 * CompetitorSkeleton - Replicates Competitor Intelligence layout
 */
export function CompetitorSkeleton() {
  return (
    <div className="space-y-5 animate-in fade-in duration-300">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-line/60 pb-4">
        <div className="space-y-1.5">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-7 w-64" />
        </div>
        <Skeleton className="h-9 w-36 rounded-xl" />
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="rounded-xl border border-line/70 bg-white p-4 space-y-2">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-8 w-20" />
            <Skeleton className="h-2.5 w-36" />
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-line/80 bg-white p-5 space-y-3">
        <Skeleton className="h-4 w-44" />
        <div className="space-y-2 pt-2">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="flex items-center justify-between border-b border-line/60 py-2.5">
              <div className="flex items-center gap-3">
                <Skeleton className="h-8 w-8 rounded-lg" />
                <div className="space-y-1">
                  <Skeleton className="h-3.5 w-36" />
                  <Skeleton className="h-2.5 w-24" />
                </div>
              </div>
              <Skeleton className="h-4 w-20" />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

/**
 * RiskAnalysisSkeleton - Replicates Risk Analysis layout 1:1
 */
export function RiskAnalysisSkeleton() {
  return (
    <div className="space-y-5 animate-in fade-in duration-300">
      {/* Header Skeleton */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-line/60 pb-5">
        <div className="space-y-2">
          <Skeleton className="h-3 w-28" />
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-4 w-96 max-w-full" />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-9 w-32 rounded-xl" />
          <Skeleton className="h-9 w-36 rounded-xl" />
        </div>
      </div>

      {/* Main Grid: [Left: 380px Cost Assumptions | Right: 1fr Risk Profile] */}
      <div className="grid gap-4 xl:grid-cols-[380px_minmax(0,1fr)]">
        {/* Left Card: 01 · Costs / Cost assumptions */}
        <div className="rounded-2xl border border-line/80 bg-white p-5 shadow-soft space-y-4">
          {/* Panel Header */}
          <div className="space-y-1.5 border-b border-line/60 pb-3">
            <Skeleton className="h-2.5 w-20" />
            <Skeleton className="h-5 w-36" />
            <Skeleton className="h-3 w-64 max-w-full" />
          </div>

          {/* Current Market Preview Box */}
          <div className="rounded-xl border border-line/60 bg-[#FAF8F5] p-3 space-y-2">
            <Skeleton className="h-2 w-20" />
            <div className="flex items-center gap-2.5">
              <Skeleton className="h-8 w-8 rounded-lg" />
              <div className="space-y-1">
                <Skeleton className="h-3.5 w-28" />
                <Skeleton className="h-2.5 w-36" />
              </div>
            </div>
            <Skeleton className="h-2 w-48" />
          </div>

          {/* 4 Form Input Fields */}
          <div className="space-y-3 pt-1">
            {[
              { label: 'Monthly rent', hint: 'w-48' },
              { label: 'Staff expenses / month', hint: 'w-56' },
              { label: 'Other monthly expenses', hint: 'w-52' },
              { label: 'Expected monthly revenue', hint: 'w-60' },
            ].map((field, i) => (
              <div key={i} className="space-y-1.5">
                <Skeleton className="h-2.5 w-28" />
                <div className="h-9 w-full rounded-xl border border-line/60 bg-[#FAF8F5] px-3 flex items-center">
                  <Skeleton className="h-3 w-32" />
                </div>
                <Skeleton className={`h-2 ${field.hint}`} />
              </div>
            ))}
          </div>

          {/* Info Box */}
          <div className="rounded-xl border border-line/60 bg-[#FAF8F5] p-2.5 flex items-start gap-2">
            <Skeleton className="h-3.5 w-3.5 shrink-0 rounded-full" />
            <div className="space-y-1 w-full">
              <Skeleton className="h-2 w-full" />
              <Skeleton className="h-2 w-3/4" />
            </div>
          </div>

          {/* Bottom Button */}
          <Skeleton className="h-9 w-full rounded-xl" />
        </div>

        {/* Right Card: 02 · Estimate / Risk profile */}
        <div className="rounded-2xl border border-line/80 bg-white shadow-soft overflow-hidden">
          {/* Panel Header + Badges */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line/60 p-5">
            <div className="space-y-1">
              <Skeleton className="h-2.5 w-24" />
              <Skeleton className="h-5 w-32" />
              <Skeleton className="h-3 w-56" />
            </div>
            <div className="flex items-center gap-2">
              <Skeleton className="h-6 w-32 rounded-full" />
              <Skeleton className="h-6 w-24 rounded-full" />
            </div>
          </div>

          {/* Content Split: [Left: 250px Arc Gauge | Right: 1fr Breakdown] */}
          <div className="grid items-center gap-6 p-5 md:grid-cols-[250px_1fr]">
            {/* Sub-column 1: The Arc Gauge */}
            <div className="flex flex-col items-center justify-center space-y-3 py-2">
              <div className="relative flex h-44 w-44 items-center justify-center rounded-full border-4 border-dashed border-amber-200/80">
                <div className="text-center space-y-1">
                  <Skeleton className="h-10 w-16 mx-auto" />
                  <Skeleton className="h-2.5 w-20 mx-auto" />
                </div>
              </div>
              <Skeleton className="h-5 w-24 rounded-full" />
              <Skeleton className="h-2.5 w-36" />
            </div>

            {/* Sub-column 2: Classification + 2x2 Grid */}
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Skeleton className="h-2.5 w-36" />
                <Skeleton className="h-7 w-60" />
                <Skeleton className="h-3 w-80 max-w-full" />
              </div>

              {/* 2x2 Grid of Factor Score Cards */}
              <div className="grid grid-cols-2 gap-2.5">
                {[
                  'Mapped competitive supply',
                  'GHMC circle activity',
                  'Accessibility context',
                  'Operating cost pressure',
                ].map((name, i) => (
                  <div key={i} className="rounded-xl border border-line/60 bg-[#FAF8F5] p-2.5 space-y-1.5">
                    <Skeleton className="h-2.5 w-28" />
                    <Skeleton className="h-5 w-16" />
                    <Skeleton className="h-1.5 w-full rounded-full" />
                    <Skeleton className="h-2 w-20" />
                  </div>
                ))}
              </div>

              {/* Footer Note */}
              <div className="rounded-lg border border-line/50 bg-[#FAF8F5] p-2">
                <Skeleton className="h-2.5 w-72 max-w-full" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

/**
 * TrendsSkeleton - Replicates Market Trends layout
 */
export function TrendsSkeleton() {
  return (
    <div className="space-y-5 animate-in fade-in duration-300">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-line/60 pb-4">
        <div className="space-y-1.5">
          <Skeleton className="h-3 w-28" />
          <Skeleton className="h-7 w-52" />
        </div>
        <Skeleton className="h-9 w-36 rounded-xl" />
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="rounded-xl border border-line/70 bg-white p-4 space-y-2">
            <Skeleton className="h-3 w-28" />
            <Skeleton className="h-7 w-20" />
            <Skeleton className="h-2.5 w-36" />
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-line/80 bg-white p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-line/60 pb-3">
          <Skeleton className="h-4 w-48" />
          <Skeleton className="h-4 w-24" />
        </div>
        <div className="h-64 rounded-xl skeleton-bone" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-line/80 bg-white p-5 space-y-3">
          <Skeleton className="h-4 w-40" />
          <div className="h-48 rounded-xl skeleton-bone" />
        </div>
        <div className="rounded-2xl border border-line/80 bg-white p-5 space-y-3">
          <Skeleton className="h-4 w-40" />
          <div className="h-48 rounded-xl skeleton-bone" />
        </div>
      </div>
    </div>
  )
}

/**
 * ComparisonSkeleton - Replicates Location Comparison layout
 */
export function ComparisonSkeleton() {
  return (
    <div className="space-y-5 animate-in fade-in duration-300">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-line/60 pb-4">
        <div className="space-y-1.5">
          <Skeleton className="h-3 w-28" />
          <Skeleton className="h-7 w-60" />
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-9 w-24 rounded-xl" />
          <Skeleton className="h-9 w-28 rounded-xl" />
        </div>
      </div>

      <div className="flex gap-2 pb-2">
        <Skeleton className="h-8 w-28 rounded-full" />
        <Skeleton className="h-8 w-32 rounded-full" />
        <Skeleton className="h-8 w-28 rounded-full" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-line/80 bg-white p-5 space-y-3">
          <Skeleton className="h-4 w-44" />
          <div className="h-64 rounded-xl skeleton-bone" />
        </div>
        <div className="rounded-2xl border border-line/80 bg-white p-5 space-y-3">
          <Skeleton className="h-4 w-44" />
          <div className="h-64 rounded-xl skeleton-bone" />
        </div>
      </div>
    </div>
  )
}
