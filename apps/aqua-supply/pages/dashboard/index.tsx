import React, { ReactElement, useState, useEffect } from "react";
import { DashboardGrid } from "@/components/dashboard/dashboard-grid";
import { useDashboards } from "@/hooks/data-fetching/useDashboards";
import DashboardLayout from "@/components/layouts/dashboard-layout";
import { DashboardSkeleton } from "@workspace/ui/components/dashboard-skeleton";
import { GlobalFiltersPanel } from "@/components/dashboard/global-filters-panel";
import { useDashboardRefresh } from "@workspace/ui/hooks/data-fetching/useDashboardRefresh";
import { useDashboardStore } from "@workspace/ui/context/dashboard-context";

export default function DashboardsPage() {
  const { manifests, loading } = useDashboards();
  const [globalTimePeriod, setGlobalTimePeriod] = useState("last_7_days");
  const { lastUpdated } = useDashboardStore();
  const [formattedTime, setFormattedTime] = useState<string>("");

  // Get the first dashboard to access its configuration
  const dashboard = manifests?.manifests?.[0]?.manifest_json;

  // Enable silent refresh based on manifest configuration
  // Only enable if enableAutoRefresh is explicitly set to true
  const enableAutoRefresh = dashboard?.enableAutoRefresh ?? false;
  const refreshInterval = dashboard?.refreshInterval ?? 30000;

  useDashboardRefresh({
    interval: enableAutoRefresh ? refreshInterval : null, // Only set interval if enabled
    autoStart: enableAutoRefresh, // Only auto-start if enabled
    refreshOnFocus: enableAutoRefresh, // Only refresh on focus if enabled
  });

  // Format the last updated time
  useEffect(() => {
    if (lastUpdated) {
      const formatTime = () => {
        const now = new Date();
        const diff = Math.floor((now.getTime() - lastUpdated.getTime()) / 1000);

        if (diff < 60) {
          setFormattedTime("just now");
        } else if (diff < 3600) {
          const minutes = Math.floor(diff / 60);
          setFormattedTime(`${minutes} minute${minutes > 1 ? "s" : ""} ago`);
        } else {
          const hours = lastUpdated.getHours();
          const minutes = lastUpdated.getMinutes();
          const ampm = hours >= 12 ? "PM" : "AM";
          const displayHours = hours % 12 || 12;
          const displayMinutes = minutes.toString().padStart(2, "0");
          setFormattedTime(`${displayHours}:${displayMinutes} ${ampm}`);
        }
      };

      formatTime();
      const interval = setInterval(formatTime, 10000); // Update every 10 seconds

      return () => clearInterval(interval);
    }
  }, [lastUpdated]);

  if (loading) {
    return <DashboardSkeleton />;
  }

  if (!manifests || !dashboard) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-gray-500">No dashboards found</div>
      </div>
    );
  }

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
      {/* Last Updated Time - Top Right */}
      {enableAutoRefresh && lastUpdated && (
        <div className="w-full flex justify-end pb-2">
          <span className="text-xs text-muted-foreground">
            Last updated: {formattedTime}
          </span>
        </div>
      )}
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
