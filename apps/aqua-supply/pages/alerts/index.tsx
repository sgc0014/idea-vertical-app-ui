import AlertSection from "@/components/alerts/system-alert-section/alerts-section";
import AlertSettings from "@/components/alerts/recipent-section/alerts-setting";
import ThresholdConfiguration from "@/components/alerts/threshold-stage-configuration-section/threshold-configuration";
import DashboardLayout from "@/components/layouts/dashboard-layout";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Settings } from "lucide-react";
import { ReactElement, useState } from "react";

function AlertPageContent() {
  const [isSettingsCollapsed, setIsSettingsCollapsed] = useState(false);

  const toggleSettings = () => {
    setIsSettingsCollapsed(!isSettingsCollapsed);
  };

  return (
    <div className="space-y-6 py-8 w-full">
      <div className="flex gap-4">
        {/* Collapsible Settings Section */}
        <div
          className={cn(
            "transition-all duration-300 ease-in-out",
            isSettingsCollapsed ? "w-12" : "w-[40%] min-w-[400px]"
          )}
        >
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
            <div className="h-[calc(100vh-9rem)] bg-white dark:bg-background border border-gray-secondary rounded-lg shadow-none flex flex-col">
              <div className="flex-1 overflow-y-auto p-4">
                <div className="space-y-6">
                  <AlertSettings toggleSettings={toggleSettings} />
                  <ThresholdConfiguration />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Main Content Section */}
        <div
          className={cn(
            "transition-all duration-300 ease-in-out",
            isSettingsCollapsed ? "flex-1" : "flex-1 min-w-0"
          )}
        >
          <div className="h-[calc(100vh-9rem)]  overflow-y-hidden border border-gray-secondary rounded-lg shadow-none">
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
