import { ReactElement, useEffect } from "react";
import AlertSettings from "@/components/alerts/recipent-section/alerts-setting";
import AlertSection from "@/components/alerts/system-alert-section/alerts-section";
import ThresholdConfiguration from "@/components/alerts/threshold-stage-configuration-section/threshold-configuration";
import AppLayout from "@/components/layouts/app-layout";
import { useDocumentation } from "@/hooks/data-fetching/useDocumentation";
import { ResizableLayout } from "@workspace/ui/components/resizable-layout";
import { AlertsPageLayout } from "@workspace/ui/components/alerts/alerts-page-layout";
import { useDocumentationPanel } from "@workspace/ui/context/documentation-panel-context";
import { useAlertManifest } from "@/hooks/data-fetching/useAlerts";
import { useAlert } from "@/contexts/alert-context";

export default function AlertsPage() {
  const { enablePanel, setDocumentationPath, isEnabled } =
    useDocumentationPanel();
  const { setAlertManifest, setIsManifestLoading } = useAlert();

  const documentationQuery = useDocumentation({
    path: "/documentation/?type=alerts",
    enabled: isEnabled,
  });

  const { data: manifestData, isLoading: isManifestLoading } =
    useAlertManifest();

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
      <AlertsPageLayout
        renderAlertSettings={(close) => (
          <AlertSettings toggleSettings={close} />
        )}
        renderThresholdConfiguration={() => <ThresholdConfiguration />}
        renderAlertSection={() => <AlertSection />}
        mainContentClassName="overflow-y-hidden"
      />
    </ResizableLayout>
  );
}

AlertsPage.getLayout = function getLayout(page: ReactElement) {
  return <AppLayout>{page}</AppLayout>;
};
