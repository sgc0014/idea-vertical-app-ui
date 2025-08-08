import React, { ReactElement } from "react";
import { DashboardGrid } from "@/components/dashboard/dashboard-grid";
import DashboardSkeleton from "@/components/dashboard/dashboard-skeleton";
import { useDashboards } from "@/hooks/data-fetching/useDashboards";
import DashboardLayout from "@/components/layouts/dashboard-layout";

export default function DashboardsPage() {
  const { dashboards, loading, error, refetch } = useDashboards();

  if (loading) {
    return <DashboardSkeleton />;
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-red-500">Error: {error}</div>
      </div>
    );
  }

  if (!dashboards || dashboards.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-gray-500">No dashboards found</div>
      </div>
    );
  }

  // For now, let's display the first dashboard
  const dashboard = dashboards[0];

  return (
    <div className="w-full px-6 py-6">
      {/* Dashboard Grid */}
      <div className="w-full bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6">
        <DashboardGrid
          widgets={dashboard.items}
          gridCols={12}
          gap={4}
          isEditable={false}
          className="min-h-[600px] w-full"
        />
      </div>
    </div>
  );
}

DashboardsPage.getLayout = function getLayout(page: ReactElement) {
  return <DashboardLayout>{page}</DashboardLayout>;
};
