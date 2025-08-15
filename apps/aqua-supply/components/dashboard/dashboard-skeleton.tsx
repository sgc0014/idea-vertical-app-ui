import React from "react";
import { cn } from "@/lib/utils";

export const DashboardSkeleton: React.FC<{ className?: string }> = ({
  className,
}) => {
  return (
    <div className={cn("w-full px-6 py-6", className)}>
      {/* Dashboard Grid Skeleton */}
      <div className="w-full bg-background rounded-lg shadow-sm p-6">
        <div className="grid grid-cols-12 gap-4 min-h-[600px] w-full">
          {/* Number Card Skeletons - Updated for 2.5 width */}
          {[
            { x: 0, width: 2.5 },
            { x: 2.5, width: 2.5 },
            { x: 5, width: 2.5 },
            { x: 7.5, width: 2.5 },
            { x: 10, width: 2.5 },
          ].map((position, index) => (
            <div
              key={index}
              className="col-span-3 row-span-2 rounded-lg p-4 animate-pulse bg-background"
              style={{
                gridColumn: `${position.x + 1} / span ${Math.ceil(position.width)}`,
                gridRow: "1 / span 2",
              }}
            >
              {/* Title and Icon skeleton */}
              <div className="flex items-center justify-between mb-3">
                <div
                  className={cn("bg-muted rounded animate-pulse", "w-2/3")}
                />
                <div
                  className={cn("bg-muted rounded animate-pulse", "w-5 h-5")}
                />
              </div>

              {/* Value skeleton */}
              <div
                className={cn("bg-muted rounded animate-pulse mb-2", "w-3/4")}
              />

              {/* Subtitle skeleton */}
              <div className={cn("bg-muted rounded animate-pulse", "w-1/2")} />

              {/* Trend skeleton */}
              <div className="flex items-center gap-1 mt-2">
                <div className="h-3 w-3 bg-muted rounded" />
                <div className="h-3 bg-muted rounded w-8" />
              </div>
            </div>
          ))}

          {/* Lifecycle Chart Skeleton */}
          <div className="col-span-12 row-span-4 col-start-1 row-start-3 rounded-lg p-4 animate-pulse bg-background">
            {/* Header skeleton */}
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="h-6 bg-muted rounded w-1/3" />
                <div className="h-4 bg-muted rounded w-1/4" />
              </div>
              {/* Filters skeleton */}
              <div className="flex items-center gap-4">
                {[...Array(2)].map((_, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <div className="h-4 w-20 bg-muted rounded" />
                    <div className="h-8 w-32 bg-muted rounded-lg" />
                  </div>
                ))}
              </div>
            </div>

            {/* Cards skeleton */}
            <div className="flex flex-wrap items-center gap-4 w-full">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="flex-1 min-w-[280px] max-w-[400px]">
                  <div className="rounded-lg p-4 bg-background animate-pulse">
                    <div className="mb-3 pr-8">
                      <div className="h-4 w-2/3 bg-muted rounded mb-2" />
                      <div className="h-3 w-1/3 bg-muted rounded" />
                    </div>
                    <div className="space-y-2 mb-3">
                      <div className="h-3 w-full bg-muted rounded" />
                      <div className="h-3 w-5/6 bg-muted rounded" />
                      <div className="h-3 w-2/3 bg-muted rounded" />
                    </div>
                    <div className="h-3 w-1/4 bg-muted rounded" />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Data Table Skeleton */}
          <div className="col-span-12 row-span-4 col-start-1 row-start-7 rounded-lg p-4 animate-pulse bg-background">
            {/* Header skeleton */}
            <div className="flex items-center gap-2 mb-4">
              <div className="h-5 w-5 bg-muted rounded" />
              <div className="h-6 bg-muted rounded w-1/3" />
            </div>

            {/* Table skeleton */}
            <div className="space-y-3">
              {/* Header row */}
              <div className="grid grid-cols-6 gap-4 pb-2 border-b border-border">
                {[...Array(6)].map((_, i) => (
                  <div key={i} className="h-4 bg-muted rounded" />
                ))}
              </div>

              {/* Data rows */}
              {[...Array(5)].map((_, rowIndex) => (
                <div key={rowIndex} className="grid grid-cols-6 gap-4 py-2">
                  {[...Array(6)].map((_, colIndex) => (
                    <div key={colIndex} className="h-4 bg-muted rounded" />
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Dashboard Info Skeletons */}
      <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
        {[...Array(3)].map((_, index) => (
          <div
            key={index}
            className="bg-background rounded-lg shadow-sm p-4 animate-pulse"
          >
            <div className="h-4 bg-muted rounded w-1/2 mb-2" />
            <div className="h-3 bg-muted rounded w-3/4" />
          </div>
        ))}
      </div>
    </div>
  );
};

export default DashboardSkeleton;
