import AlertsHistorySection from "@/components/alerts/alerts-history-section";
import AlertSection from "@/components/alerts/alerts-section";
import AlertSettings from "@/components/alerts/alerts-setting";
import ThresholdConfiguration from "@/components/alerts/threshold-configuration";
import DashboardLayout from "@/components/layouts/dashboard-layout";
import { useAlert } from "@/contexts/alert-context";
import { Button } from "@/components/ui/button";
import { H1 } from "@/components/ui/typography";
import { useToast } from "@/hooks/use-toast";
import {
  AlertCircle,
  AlertTriangle,
  Bell,
  Check,
  Clock,
  Mail,
  Plus,
  Settings,
  X,
} from "lucide-react";
import { ReactElement, useState } from "react";

interface Alert {
  id: string;
  title: string;
  description: string;
  type: "critical" | "warning" | "info";
  time: string;
  lot?: string;
  stage: string;
  acknowledged: boolean;
}

function AlertPageContent() {
  const { alertSettings, isLoading, isSaving, saveAlertSettings } = useAlert();
  const { toast } = useToast();

  const [alerts, setAlerts] = useState<Alert[]>([
    {
      id: "1",
      title: "Abnormal Weight Loss Detected",
      description:
        "Grading stage showing 6.6% yield loss, exceeding 5% threshold",
      type: "critical",
      time: "2 mins ago",
      lot: "5P2-464",
      stage: "Grading",
      acknowledged: false,
    },
    {
      id: "2",
      title: "Process Timing Deviation",
      description: "Soaking duration extended beyond recommended 17 minutes",
      type: "warning",
      time: "15 mins ago",
      lot: "5P2-464",
      stage: "Soaking",
      acknowledged: false,
    },
    {
      id: "3",
      title: "Equipment Maintenance Due",
      description: "Laser grading machine requires scheduled calibration",
      type: "info",
      time: "1 hour ago",
      stage: "Grading",
      acknowledged: false,
    },
  ]);

  const acknowledgeAlert = (id: string) => {
    setAlerts(
      alerts.map((alert) =>
        alert.id === id ? { ...alert, acknowledged: true } : alert
      )
    );
  };

  const getAlertTypeStyles = (type: Alert["type"]) => {
    switch (type) {
      case "critical":
        return "bg-destructive/5 border-destructive/30";
      case "warning":
        return "bg-warning/5 border-warning/30";
      case "info":
        return "bg-primary/5 border-primary/30";
      default:
        return "bg-gray-50 border-gray-200";
    }
  };

  const getAlertIcon = (type: Alert["type"]) => {
    switch (type) {
      case "critical":
        return <AlertTriangle className="h-5 w-5 text-red-600" />;
      case "warning":
        return <AlertTriangle className="h-5 w-5 text-yellow-600" />;
      case "info":
        return <Bell className="h-5 w-5 text-blue-600" />;
      default:
        return <AlertCircle className="h-5 w-5 text-gray-600" />;
    }
  };

  const getStageBadgeVariant = (stage: string) => {
    switch (stage) {
      case "critical":
        return "bg-destructive border-red-200";
      case "warning":
        return "bg-transparent text-text border-border";
      case "info":
        return "bg-blue-100 text-text border-blue-200";
      default:
        return "bg-gray-50 border-gray-200";
    }
  };

  const criticalCount = alerts.filter(
    (a) => a.type === "critical" && !a.acknowledged
  ).length;
  const warningCount = alerts.filter(
    (a) => a.type === "warning" && !a.acknowledged
  ).length;
  const activeAlerts = alerts.filter((a) => !a.acknowledged).length;
  const acknowledgedCount = alerts.filter((a) => a.acknowledged).length;

  const handleSaveSettings = async () => {
    try {
      await saveAlertSettings();
      toast({
        title: "Success",
        description: "Alert settings saved successfully",
      });
    } catch (error) {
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
