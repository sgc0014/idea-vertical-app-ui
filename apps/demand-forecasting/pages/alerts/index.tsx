import { ReactElement, useEffect } from "react";
import AlertSettings from "@/components/alerts/recipent-section/alerts-setting";
import AlertSection from "@/components/alerts/system-alert-section/alerts-section";
import ThresholdConfiguration from "@/components/alerts/threshold-stage-configuration-section/threshold-configuration";
import AppLayout from "@/components/layouts/app-layout";
import { useDocumentation } from "@/hooks/data-fetching/useDocumentation";
import { ResizableLayout } from "@workspace/ui/components/resizable-layout";
import { AlertsPageLayout } from "@workspace/ui/components/alerts/alerts-page-layout";
import { useDocumentationPanel } from "@workspace/ui/context/documentation-panel-context";

export default function AlertsPage() {
  const { enablePanel, setDocumentationPath, isEnabled } =
    useDocumentationPanel();

  const documentationQuery = useDocumentation({
    path: "/documentation/?type=alerts",
    enabled: isEnabled,
  });

  useEffect(() => {
    enablePanel();
    setDocumentationPath("/documentation/?type=alerts");
  }, [enablePanel, setDocumentationPath]);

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
