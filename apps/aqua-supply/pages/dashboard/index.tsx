import React, { ReactElement, useState, useEffect } from "react";
import { DashboardGrid } from "@/components/dashboard/dashboard-grid";
import { useDashboards } from "@/hooks/data-fetching/useDashboards";
import DashboardLayout from "@/components/layouts/dashboard-layout";
import { DashboardSkeleton } from "@workspace/ui/components/dashboard-skeleton";
import { GlobalFiltersPanel } from "@/components/dashboard/global-filters-panel";
import { useDashboardRefresh } from "@workspace/ui/hooks/data-fetching/useDashboardRefresh";
import { useDashboardStore } from "@workspace/ui/context/dashboard-context";
import { formatDateToIST } from "@/utilities/date-format-utils";
import { ResizableLayout } from "@workspace/ui/components/resizable-layout";
import { useDocumentationPanel } from "@workspace/ui/context/documentation-panel-context";
import { useDocumentation } from "@/hooks/data-fetching/useDocumentation";
import { useTranslation } from "@workspace/ui/hooks/use-translation";

export default function DashboardsPage() {
  const { manifests, loading } = useDashboards();
  const [globalTimePeriod, setGlobalTimePeriod] = useState("last_7_days");
  const { lastUpdated } = useDashboardStore();
  const [formattedTime, setFormattedTime] = useState<string>("");
  const { enablePanel, setDocumentationPath, isEnabled } =
    useDocumentationPanel();
  const { t } = useTranslation();

  // Fetch documentation - fetch when panel is enabled, not just when open
  const documentationQuery = useDocumentation({
    path: "/documentation/?type=dashboard",
    enabled: isEnabled,
  });

  // Get the first dashboard to access its configuration
  const dashboard = manifests?.manifests?.[0]?.manifest_json;

  // Enable silent refresh based on manifest configuration
  // Only enable if enableAutoRefresh is explicitly set to true
  const enableAutoRefresh = dashboard?.enableAutoRefresh ?? false;
  const refreshInterval = dashboard?.refreshInterval ?? 30000;

  useDashboardRefresh({
    interval: enableAutoRefresh ? refreshInterval : null, // Only set interval if enabled
    autoStart: enableAutoRefresh, // Only auto-start if enabled
  });

  // Enable documentation panel for this screen
  useEffect(() => {
    enablePanel();
    // Set documentation path - you can customize this based on your needs
    setDocumentationPath("/documentation/?type=dashboard");
  }, [enablePanel, setDocumentationPath]);

  // Format the last updated time
  useEffect(() => {
    if (lastUpdated) {
      const formatTime = () => {
        setFormattedTime(formatDateToIST(lastUpdated));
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
        <div className="text-gray-500">
          {t("No dashboards found", "No dashboards found")}
        </div>
      </div>
    );
  }

  // Add safety check for dashboard items
  if (!dashboard.items || !Array.isArray(dashboard.items)) {
    console.warn("Dashboard items is not an array:", dashboard.items);
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-gray-500">
          {t("Invalid dashboard data", "Invalid dashboard data")}
        </div>
      </div>
    );
  }
  return (
    <ResizableLayout
      documentationData={{
        data: documentationQuery.data,
        isLoading: documentationQuery.isLoading,
        error: documentationQuery.error,
      }}
    >
      <div className="w-full">
        {/* Last Updated Time - Top Right */}
        {enableAutoRefresh && lastUpdated && (
          <div className="w-full flex justify-end pb-2">
            <span className="text-xs text-muted-foreground">
              {t("Last Refreshed")} : {formattedTime}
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
            categoryConfig={dashboard.category_config}
            isEditable={false}
            className="w-full"
            globalTimePeriod={globalTimePeriod}
            setGlobalTimePeriod={setGlobalTimePeriod}
          />
        </div>
      </div>
    </ResizableLayout>
  );
}

DashboardsPage.getLayout = function getLayout(page: ReactElement) {
  return <DashboardLayout centerChildren={true}>{page}</DashboardLayout>;
};
