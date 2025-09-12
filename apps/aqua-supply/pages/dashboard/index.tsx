import React, { ReactElement } from "react";
import { DashboardGrid } from "@/components/dashboard/dashboard-grid";
import { useDashboards } from "@/hooks/data-fetching/useDashboards";
import DashboardLayout from "@/components/layouts/dashboard-layout";
import { DashboardSkeleton } from "@workspace/ui/components/dashboard-skeleton";

export default function DashboardsPage() {
  const { manifests, loading, error } = useDashboards();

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

  if (!manifests || !manifests.manifests?.[0]?.manifest_json) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-gray-500">No dashboards found</div>
      </div>
    );
  }

  // For now, let's display the first dashboard
  const dashboard = manifests.manifests[0].manifest_json;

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
