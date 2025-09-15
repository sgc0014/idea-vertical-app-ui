import React from 'react';
import { cn } from '@/lib/utils';

export interface ChartLoadingSkeletonProps {
  className?: string;
  chartType?: 'number' | 'data-table' | 'advanced-metrics' | 'lifecycle' | 'echarts';
}

export const ChartLoadingSkeleton: React.FC<ChartLoadingSkeletonProps> = ({
  className,
  chartType = 'number',
}) => {
  const renderNumberSkeleton = () => (
    <>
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
    </>
  );

  const renderTableSkeleton = () => (
    <>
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
    </>
  );

  const renderLifecycleSkeleton = () => (
    <>
      {/* Header skeleton */}
      <div className="mb-6">
        <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded w-1/2 mb-2"></div>
        <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/3"></div>
      </div>

      {/* Cards skeleton */}
      <div className="flex items-center gap-2">
        {[...Array(5)].map((_, index) => (
          <React.Fragment key={index}>
            <div className="flex-1">
              <div className="rounded-lg border border-gray-200 dark:border-gray-700 p-4">
                {/* Card header */}
                <div className="mb-3">
                  <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4 mb-2"></div>
                  <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded w-1/2"></div>
                </div>

                {/* Metrics */}
                <div className="space-y-2 mb-3">
                  <div className="flex justify-between">
                    <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-1/4"></div>
                    <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-1/3"></div>
                  </div>
                  <div className="flex justify-between">
                    <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-1/4"></div>
                    <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-1/3"></div>
                  </div>
                </div>

                {/* Yield */}
                <div className="mb-3">
                  <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-1/4 mb-2"></div>
                  <div className="h-5 bg-gray-200 dark:bg-gray-700 rounded w-1/3"></div>
                </div>

                {/* Last updated */}
                <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-2/3"></div>
              </div>
            </div>
            {index < 4 && (
              <div className="flex-shrink-0">
                <div className="w-6 h-6 bg-gray-200 dark:bg-gray-700 rounded"></div>
              </div>
            )}
          </React.Fragment>
        ))}
      </div>
    </>
  );

  return (
    <div
      className={cn(
        'w-full h-full rounded-lg border border-gray-200 dark:border-gray-700 p-4 animate-pulse',
        className
      )}
    >
      {chartType === 'data-table'
        ? renderTableSkeleton()
        : chartType === 'lifecycle'
        ? renderLifecycleSkeleton()
        : renderNumberSkeleton()}
    </div>
  );
};

export default ChartLoadingSkeleton;
