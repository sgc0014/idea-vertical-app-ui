import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  AlertCircle,
  AlertTriangle,
  Bell,
  Check,
  Clock,
  X
} from "lucide-react";
import { useState } from "react";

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

type AlertFilter = "all" | "active" | "acknowledged";

export default function AlertSection() {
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

  const [filter, setFilter] = useState<AlertFilter>("all");

  const acknowledgeAlert = (id: string) => {
    setAlerts(
      alerts.map((alert) =>
        alert.id === id ? { ...alert, acknowledged: true } : alert
      )
    );
  };

  const clearAcknowledgedAlerts = () => {
    setAlerts(alerts.filter((alert) => !alert.acknowledged));
  };

  const getAlertTypeStyles = (type: Alert["type"]) => {
    switch (type) {
      case "critical":
        return "bg-destructive/5 border-destructive/30 dark:bg-destructive/10 dark:border-destructive/40";
      case "warning":
        return "bg-orange-50 border-orange-200 dark:bg-orange-950/20 dark:border-orange-800/40";
      case "info":
        return "bg-primary/5 border-primary/30 dark:bg-primary/10 dark:border-primary/40";
      default:
        return "bg-gray-50 border-gray-200 dark:bg-gray-800/50 dark:border-gray-700";
    }
  };

  const getAlertIcon = (type: Alert["type"]) => {
    switch (type) {
      case "critical":
        return <AlertTriangle className="h-5 w-5 text-destructive" />;
      case "warning":
        return <AlertTriangle className="h-5 w-5 text-orange-600 dark:text-orange-400" />;
      case "info":
        return <Bell className="h-5 w-5 text-primary" />;
      default:
        return <AlertCircle className="h-5 w-5 text-muted-foreground" />;
    }
  };

  const getStageBadgeVariant = (stage: string) => {
    switch (stage.toLowerCase()) {
      case "grading":
        return "bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-950/30 dark:text-blue-300 dark:border-blue-800/40";
      case "soaking":
        return "bg-green-100 text-green-800 border-green-200 dark:bg-green-950/30 dark:text-green-300 dark:border-green-800/40";
      case "sorting":
        return "bg-purple-100 text-purple-800 border-purple-200 dark:bg-purple-950/30 dark:text-purple-300 dark:border-purple-800/40";
      case "packaging":
        return "bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-950/30 dark:text-amber-300 dark:border-amber-800/40";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200 dark:bg-gray-800/50 dark:text-gray-300 dark:border-gray-700";
    }
  };

  const filteredAlerts = alerts.filter((alert) => {
    switch (filter) {
      case "active":
        return !alert.acknowledged;
      case "acknowledged":
        return alert.acknowledged;
      default:
        return true;
    }
  });

  const criticalCount = alerts.filter(
    (a) => a.type === "critical" && !a.acknowledged
  ).length;
  const warningCount = alerts.filter(
    (a) => a.type === "warning" && !a.acknowledged
  ).length;
  const activeAlerts = alerts.filter((a) => !a.acknowledged).length;
  const acknowledgedCount = alerts.filter((a) => a.acknowledged).length;

  return (
    <div className="bg-background rounded-lg border border-border p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold text-foreground">
          System Alerts
        </h2>
        <div className="flex items-center gap-3">
          {criticalCount > 0 && (
            <Badge
              variant="destructive"
              className="px-3 py-1 font-medium"
            >
              {criticalCount} Critical
            </Badge>
          )}
          {warningCount > 0 && (
            <Badge
              variant="outline"
              className="px-3 py-1 border-orange-300 text-orange-700 dark:border-orange-600 dark:text-orange-300 font-medium"
            >
              {warningCount} Warning
            </Badge>
          )}
          <Bell className="h-5 w-5 text-muted-foreground" />
        </div>
      </div>

      {filteredAlerts.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground">
          <Bell className="h-12 w-12 mx-auto mb-3 opacity-50" />
          <p className="text-sm">
            {filter === "active" 
              ? "No active alerts" 
              : filter === "acknowledged" 
              ? "No acknowledged alerts" 
              : "No alerts found"}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredAlerts.map((alert) => (
            <div
              key={alert.id}
              className={`p-4 rounded-lg border transition-all duration-200 ${getAlertTypeStyles(alert.type)} ${
                alert.acknowledged ? "opacity-60" : ""
              }`}
            >
              <div className="flex items-start gap-3">
                <div className="flex-1 space-y-2">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2">
                      {getAlertIcon(alert.type)}
                      <h3 className="font-medium text-sm text-foreground">
                        {alert.title}
                      </h3>
                    </div>

                    <Badge
                      className={`text-xs ${getStageBadgeVariant(alert.stage)}`}
                    >
                      {alert.stage}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {alert.description}
                  </p>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4 text-xs text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {alert.time}
                      </div>
                      {alert.lot && <span>Lot: {alert.lot}</span>}
                    </div>
                    {!alert.acknowledged && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => acknowledgeAlert(alert.id)}
                        className="h-8 px-3"
                      >
                        <Check className="h-3 w-3 mr-1" />
                        Acknowledge
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between mt-6 pt-4 border-t border-border">
        <div className="flex items-center gap-2">
          <Button 
            variant={filter === "all" ? "default" : "ghost"} 
            size="sm"
            onClick={() => setFilter("all")}
          >
            All ({alerts.length})
          </Button>
          <Button 
            variant={filter === "active" ? "default" : "ghost"} 
            size="sm"
            onClick={() => setFilter("active")}
          >
            Active ({activeAlerts})
          </Button>
          <Button 
            variant={filter === "acknowledged" ? "default" : "ghost"} 
            size="sm"
            onClick={() => setFilter("acknowledged")}
          >
            Acknowledged ({acknowledgedCount})
          </Button>
        </div>
        {acknowledgedCount > 0 && (
          <Button 
            variant="outline" 
            size="sm"
            onClick={clearAcknowledgedAlerts}
            className="text-muted-foreground hover:text-destructive"
          >
            <X className="h-3 w-3 mr-1" />
            Clear Acknowledged
          </Button>
        )}
      </div>
    </div>
  );
}

