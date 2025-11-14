import React, { ReactElement, useState } from "react";
import { DashboardGrid } from "@/components/dashboard/dashboard-grid";
import { useDashboards } from "@/hooks/data-fetching/useDashboards";
import DashboardLayout from "@/components/layouts/dashboard-layout";
import { DashboardSkeleton } from "@workspace/ui/components/dashboard-skeleton";
import { GlobalFiltersPanel } from "@/components/dashboard/global-filters-panel";

export default function DashboardsPage() {
  const { manifests, loading } = useDashboards();
  const [globalTimePeriod, setGlobalTimePeriod] = useState("last_7_days");

  if (loading) {
    return <DashboardSkeleton />;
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
      {/* Global Filters (collapsible) */}
      {dashboard.globalFilters && dashboard.globalFilters.length > 0 && (
        <GlobalFiltersPanel
          filters={dashboard.globalFilters}
          roleBasedFilteringEnabled={dashboard.roleBasedFilteringEnabled}
        />
      )}
      {/* Dashboard Grid */}
      <div className="w-full pb-6">
        <DashboardGrid
          widgets={dashboard.items}
          isEditable={false}
          className="w-full"
          globalTimePeriod={globalTimePeriod}
          setGlobalTimePeriod={setGlobalTimePeriod}
        />
      </div>
    </div>
  );
}

DashboardsPage.getLayout = function getLayout(page: ReactElement) {
  return <DashboardLayout centerChildren={true}>{page}</DashboardLayout>;
};
