import AlertsHistorySection from "@/components/alerts/alerts-history-section";
import AlertSection from "@/components/alerts/alerts-section";
import AlertSettings from "@/components/alerts/alerts-setting";
import ThresholdConfiguration from "@/components/alerts/threshold-configuration";
import DashboardLayout from "@/components/layouts/dashboard-layout";
import { Button } from "@/components/ui/button";
import { H1 } from "@/components/ui/typography";
import { useAlert } from "@/contexts/alert-context";
import { useToast } from "@/hooks/use-toast";
import { ReactElement } from "react";


function AlertPageContent() {
  const { isSaving, saveAlertSettings } = useAlert();
  const { toast } = useToast();

  const handleSaveSettings = async () => {
    try {
      await saveAlertSettings();
      toast({
        title: "Success",
        description: "Alert settings saved successfully",
      });
    } catch (error: any) {
      console.log("error==>", error);
      toast({
        title: "Error",
        description: "Failed to save alert settings",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="space-y-6 py-8 w-full">
      <div>
        <H1 className="text-3xl lg:text-3xl font-bold mb-2">
          Alert Management
        </H1>
        <div className="flex items-center gap-2">
          <span className=" text-muted-foreground">
            Configure production alerts and notifications
          </span>
        </div>
      </div>

      <AlertSection />
      <AlertsHistorySection />
      <div className="space-y-6 bg-white dark:bg-background border border-gray-200  rounded-lg p-6">
        <AlertSettings />

        <ThresholdConfiguration />
        <div className="flex gap-2 w-full">
          <Button
            variant="default"
            className="mt-4 flex-1"
            onClick={handleSaveSettings}
            disabled={isSaving}
          >
            {isSaving ? "Saving..." : "Save Settings"}
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function AlertPage() {
  return <AlertPageContent />;
}

AlertPage.getLayout = function getLayout(page: ReactElement) {
  return <DashboardLayout centerChildren={true}>{page}</DashboardLayout>;
};
