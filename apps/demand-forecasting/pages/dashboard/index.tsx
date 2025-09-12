import React, { ReactElement } from "react";
import { DashboardGrid } from "@/components/dashboard/dashboard-grid";
// import { useDashboards } from "@/hooks/data-fetching/useDashboards";
import DashboardLayout from "@/components/layouts/dashboard-layout";

export default function DashboardsPage() {
  // const { dashboards, error } = useDashboards();
  const { dashboards, error } = {
    dashboards: [{ items: [] }],
    error: null,
  };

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

  // Add safety check for dashboard items
  if (!dashboard.items || !Array.isArray(dashboard.items)) {
    console.warn("Dashboard items is not an array:", dashboard.items);
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-gray-500">Invalid dashboard data</div>
      </div>
    );
  }

  return (
    <div className="w-full">
      {/* Dashboard Grid */}
      <div className="w-full px-12 py-6">
        <DashboardGrid
          widgets={dashboard.items}
          isEditable={false}
          className="w-full"
        />
      </div>
    </div>
  );
}

DashboardsPage.getLayout = function getLayout(page: ReactElement) {
  return <DashboardLayout>{page}</DashboardLayout>;
};
