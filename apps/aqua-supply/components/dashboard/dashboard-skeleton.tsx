import React from 'react';
import { cn } from '@/lib/utils';

export const DashboardSkeleton: React.FC<{ className?: string }> = ({ className }) => {
  return (
    <div className={cn('w-full px-6 py-6', className)}>
      {/* Dashboard Grid Skeleton */}
      <div className="w-full bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6">
        <div className="grid grid-cols-12 gap-4 min-h-[600px] w-full">
          {/* Number Card Skeletons */}
          {[...Array(4)].map((_, index) => (
            <div
              key={index}
              className={cn(
                'col-span-3 row-span-2 rounded-lg border border-gray-200 dark:border-gray-700 p-4 animate-pulse',
                index === 0 && 'col-start-1 row-start-1',
                index === 1 && 'col-start-4 row-start-1',
                index === 2 && 'col-start-7 row-start-1',
                index === 3 && 'col-start-10 row-start-1'
              )}
            >
              {/* Title skeleton */}
              <div className="flex items-center justify-between mb-3">
                <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-2/3"></div>
                <div className="h-5 w-5 bg-gray-200 dark:bg-gray-700 rounded"></div>
              </div>

              {/* Value skeleton */}
              <div className="h-12 bg-gray-200 dark:bg-gray-700 rounded mb-2"></div>

              {/* Subtitle skeleton */}
              <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-3/4"></div>

              {/* Trend skeleton */}
              <div className="flex items-center gap-1 mt-2">
                <div className="h-3 w-3 bg-gray-200 dark:bg-gray-700 rounded"></div>
                <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-8"></div>
              </div>
            </div>
          ))}

          {/* Data Table Skeleton */}
          <div className="col-span-12 row-span-4 col-start-1 row-start-3 rounded-lg border border-gray-200 dark:border-gray-700 p-4 animate-pulse">
            {/* Header skeleton */}
            <div className="flex items-center gap-2 mb-4">
              <div className="h-5 w-5 bg-gray-200 dark:bg-gray-700 rounded"></div>
              <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded w-1/3"></div>
            </div>

            {/* Table skeleton */}
            <div className="space-y-3">
              {/* Header row */}
              <div className="grid grid-cols-6 gap-4 pb-2 border-b border-gray-200 dark:border-gray-700">
                {[...Array(6)].map((_, i) => (
                  <div key={i} className="h-4 bg-gray-200 dark:bg-gray-700 rounded"></div>
                ))}
              </div>

              {/* Data rows */}
              {[...Array(5)].map((_, rowIndex) => (
                <div key={rowIndex} className="grid grid-cols-6 gap-4 py-2">
                  {[...Array(6)].map((_, colIndex) => (
                    <div key={colIndex} className="h-4 bg-gray-200 dark:bg-gray-700 rounded"></div>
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
            className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-4 animate-pulse"
          >
            <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/2 mb-2"></div>
            <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-3/4"></div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default DashboardSkeleton;
