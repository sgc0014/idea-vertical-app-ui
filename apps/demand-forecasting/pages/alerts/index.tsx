import AlertSettings from "@/components/alerts/recipent-section/alerts-setting";
import AlertSection from "@/components/alerts/system-alert-section/alerts-section";
import ThresholdConfiguration from "@/components/alerts/threshold-stage-configuration-section/threshold-configuration";
import AppLayout from "@/components/layouts/app-layout";
import { AlertsPageLayout } from "@workspace/ui/components/alerts/alerts-page-layout";
import { ReactElement } from "react";

const AlertsPageContent = () => {
  return (
    <AlertsPageLayout
      renderAlertSettings={(close) => (
        <AlertSettings toggleSettings={close} />
      )}
      renderThresholdConfiguration={() => <ThresholdConfiguration />}
      renderAlertSection={() => <AlertSection />}
      mainContentClassName="overflow-y-hidden"
    />
  );
};

export default function AlertsPage() {
  return <AlertsPageContent />;
}

AlertsPage.getLayout = function getLayout(page: ReactElement) {
  return <AppLayout>{page}</AppLayout>;
};
