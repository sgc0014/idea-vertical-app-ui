import AlertsHistorySection from "@/components/alerts/alerts-history-section";
import AlertSection from "@/components/alerts/alerts-section";
import AlertSettings from "@/components/alerts/alerts-setting";
import ThresholdConfiguration from "@/components/alerts/threshold-configuration";
import DashboardLayout from "@/components/layouts/dashboard-layout";
import { Button } from "@/components/ui/button";
import { H1 } from "@/components/ui/typography";
import { useAlert } from "@/contexts/alert-context";
import { useToast } from "@/hooks/use-toast";
import { ReactElement, useState } from "react";
import { ChevronLeft, ChevronRight, Settings } from "lucide-react";
import { cn } from "@/lib/utils";

function AlertPageContent() {
  const { isSaving, saveAlertSettings } = useAlert();
  const { toast } = useToast();
  const [isSettingsCollapsed, setIsSettingsCollapsed] = useState(false);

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

  const toggleSettings = () => {
    setIsSettingsCollapsed(!isSettingsCollapsed);
  };

  return (
    <div className="space-y-6 py-8 w-full">


      <div className="flex gap-4">
        {/* Collapsible Settings Section */}
        <div className={cn(
          "transition-all duration-300 ease-in-out",
          isSettingsCollapsed
            ? "w-12"
            : "w-[40%] min-w-[400px]"
        )}>
          {isSettingsCollapsed ? (
            // Collapsed state - just an icon button
            <div className="flex flex-col items-center">
              <Button
                variant="outline"
                size="icon"
                onClick={toggleSettings}
                className="h-12 w-12 rounded-lg shadow-sm hover:shadow-md border-gray-secondary transition-shadow bg-white dark:bg-background"
                title="Expand Settings"
              >
                <Settings className="h-5 w-5" />
              </Button>
            </div>
          ) : (
            // Expanded state - full settings panel with scroll
            <div className="h-[calc(100vh-10rem)] bg-white dark:bg-background border border-gray-secondary rounded-lg shadow-none flex flex-col">
              <div className="flex-1 overflow-y-auto p-4">
                <div className="space-y-6">
                  <AlertSettings toggleSettings={toggleSettings} />
                  <ThresholdConfiguration />
                </div>
              </div>
              
              {/* Fixed footer with save button */}
              <div className="border-t border-gray-200 dark:border-gray-700 p-4 bg-white dark:bg-background">
                <Button
                  variant="default"
                  className="w-full"
                  onClick={handleSaveSettings}
                  disabled={isSaving}
                >
                  {isSaving ? "Saving..." : "Save Settings"}
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* Main Content Section */}
        <div className={cn(
          "transition-all duration-300 ease-in-out",
          isSettingsCollapsed
            ? "flex-1"
            : "flex-1 min-w-0"
        )}>
          <div className="h-[calc(100vh-10rem)] overflow-y-auto border border-gray-secondary rounded-lg shadow-none">
            <AlertSection />
          </div>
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
