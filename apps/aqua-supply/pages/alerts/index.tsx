import AlertSettings from "@/components/alerts/recipent-section/alerts-setting";
import AlertSection from "@/components/alerts/system-alert-section/alerts-section";
import ThresholdConfiguration from "@/components/alerts/threshold-stage-configuration-section/threshold-configuration";
import DashboardLayout from "@/components/layouts/dashboard-layout";
import { AlertsPageLayout } from "@workspace/ui/components/alerts/alerts-page-layout";
import { ReactElement } from "react";

function AlertPageContent() {
  return (
    <AlertsPageLayout
      renderAlertSettings={(close) => <AlertSettings toggleSettings={close} />}
      renderThresholdConfiguration={() => <ThresholdConfiguration />}
      renderAlertSection={() => <AlertSection />}
    />
  );
}

export default function AlertPage() {
  return <AlertPageContent />;
}

AlertPage.getLayout = function getLayout(page: ReactElement) {
  return <DashboardLayout centerChildren={true}>{page}</DashboardLayout>;
};
