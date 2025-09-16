import React from "react";
import { Skeleton } from "./skeleton";

interface DashboardSkeletonProps {
  className?: string;
}

export const DashboardSkeleton: React.FC<DashboardSkeletonProps> = ({
  className = "",
}) => {
  return (
    <div className={`w-full px-12 py-6 ${className}`}>
      <div className="grid grid-cols-12 gap-6">
        {/* Skeleton loaders for dashboard widgets */}
        <Skeleton className="col-span-3 h-32" />
        <Skeleton className="col-span-3 h-32" />
        <Skeleton className="col-span-3 h-32" />
        <Skeleton className="col-span-3 h-32" />
        <Skeleton className="col-span-12 h-64" />
        <Skeleton className="col-span-6 h-48" />
        <Skeleton className="col-span-6 h-48" />
      </div>
    </div>
  );
};
