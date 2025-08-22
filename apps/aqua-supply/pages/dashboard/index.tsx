import React, { ReactElement } from "react";
import { DashboardGrid } from "@/components/dashboard/dashboard-grid";
import { useDashboards } from "@/hooks/data-fetching/useDashboards";
import DashboardLayout from "@/components/layouts/dashboard-layout";
import { useStreamingResponse } from "@/hooks/use-streaming";

export default function DashboardsPage() {
  const { dashboards, error } = useDashboards();
  const { startStream } = useStreamingResponse();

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
      <div className="w-full rounded-lg shadow-sm p-6">
        <DashboardGrid
          widgets={dashboard.items}
          isEditable={false}
          className="min-h-[600px] w-full"
        />
      </div>
    </div>
  );
}

DashboardsPage.getLayout = function getLayout(page: ReactElement) {
  return (
    <DashboardLayout className="bg-background-second">{page}</DashboardLayout>
  );
};
