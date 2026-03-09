import { ReactElement, useEffect, useRef } from "react";
import AlertSettings from "@/components/alerts/recipent-section/alerts-setting";
import AlertSection from "@/components/alerts/system-alert-section/alerts-section";
import ThresholdConfiguration from "@/components/alerts/threshold-stage-configuration-section/threshold-configuration";
import DashboardLayout from "@/components/layouts/dashboard-layout";
import { GlobalFiltersPanel } from "@/components/dashboard/global-filters-panel";
import { useDocumentation } from "@/hooks/data-fetching/useDocumentation";
import { ResizableLayout } from "@workspace/ui/components/resizable-layout";
import { AlertsPageLayout } from "@workspace/ui/components/alerts/alerts-page-layout";
import { useDocumentationPanel } from "@workspace/ui/context/documentation-panel-context";
import { useAlertManifest } from "@/hooks/data-fetching/useAlerts";
import { useAlert } from "@/contexts/alert-context";
import { useDashboardStore } from "@workspace/ui/context/dashboard-context";

export default function AlertsPage() {
  const { enablePanel, setDocumentationPath, isEnabled } =
    useDocumentationPanel();
  const { setAlertManifest, setIsManifestLoading } = useAlert();
  const globalFiltersMarkedRef = useRef(false);

  const documentationQuery = useDocumentation({
    path: "/documentation/?type=alerts",
    enabled: isEnabled,
  });

  const { data: manifestData, isLoading: isManifestLoading } =
    useAlertManifest();

  // globalFilters come from the alert manifest (API response merged with the
  // static alert_manifest.json fallback inside useAlertManifest).
  const globalFilters = manifestData?.data?.manifests?.[0]?.alert_manifest_json?.globalFilters;

  // Eagerly mark global filters as loading on first render — before the manifest
  // resolves — so child queries wait instead of firing with empty filter values.
  if (!globalFiltersMarkedRef.current) {
    globalFiltersMarkedRef.current = true;
    useDashboardStore.getState().setGlobalFiltersLoading(true);
  }

  // Once the alert manifest loads, if there are no global filters defined,
  // unblock queries immediately. If there ARE filters, GlobalFiltersPanel handles
  // clearing globalFiltersLoading once options are fetched and defaults applied.
  useEffect(() => {
    if (!isManifestLoading && (!globalFilters || globalFilters.length === 0)) {
      useDashboardStore.getState().setGlobalFiltersLoading(false);
    }
  }, [isManifestLoading, globalFilters]);

  useEffect(() => {
    enablePanel();
    setDocumentationPath("/documentation/?type=alerts");
  }, [enablePanel, setDocumentationPath]);

  // Update context with manifest loading state
  useEffect(() => {
    setIsManifestLoading(isManifestLoading);
  }, [isManifestLoading, setIsManifestLoading]);

  // Update context with manifest data when it's loaded
  useEffect(() => {
    if (manifestData?.data) {
      setAlertManifest(manifestData.data);
    }
  }, [manifestData, setAlertManifest]);

  return (
    <ResizableLayout
      documentationData={{
        data: documentationQuery.data,
        isLoading: documentationQuery.isLoading,
        error: documentationQuery.error,
      }}
    >
      <div className="w-full">
        {globalFilters && globalFilters.length > 0 && (
          <GlobalFiltersPanel filters={globalFilters} />
        )}
        <AlertsPageLayout
          renderAlertSettings={(close) => (
            <AlertSettings toggleSettings={close} />
          )}
          renderThresholdConfiguration={() => <ThresholdConfiguration />}
          renderAlertSection={() => <AlertSection />}
          mainContentClassName="overflow-y-hidden"
        />
      </div>
    </ResizableLayout>
  );
}

AlertsPage.getLayout = function getLayout(page: ReactElement) {
  return <DashboardLayout centerChildren={true}>{page}</DashboardLayout>;
};