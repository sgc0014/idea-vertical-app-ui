import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAlertManagement } from "@/hooks/use-alert-management";
import {
  Bell,
  Clock,
  Settings,
  Sparkles,
  Timer,
  User,
  X
} from "lucide-react";

export default function AlertSection() {
  const {
    filter,
    setFilter,
    acknowledgeAlert,
    clearAcknowledgedAlerts,
    filteredAlerts,
    criticalCount,
    warningCount,
    activeAlerts,
    acknowledgedCount,
  } = useAlertManagement();



  return (
    <div className="rounded-lg  p-6  bg-white dark:bg-background">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold text-foreground dark:text-text">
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
              className={`p-6 rounded-lg   bg-sidebar dark:bg-background transition-all duration-200 ${alert.acknowledged ? "opacity-60" : ""
                }`}
            >
              {/* Top row with severity, anomaly type, and timestamp */}
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-2">
                  {/* Severity Badge */}
                  <Badge
                    className={`text-xs px-3 py-1 rounded-md font-medium ${
                      alert.type === "critical" 
                        ? "bg-error/10 text-error hover:bg-error/20" 
                        : alert.type === "warning"
                        ? "bg-warning/10 text-warning hover:bg-warning/20"
                        : "bg-success/10 text-success hover:bg-success/20"
                    }`}
                  >
                    {alert.type === "critical" ? "High" : alert.type === "warning" ? "Mid" : "Low"}
                  </Badge>
                  
                  {/* Anomaly Type Badge */}
                  <Badge
                    className={`text-xs px-3 py-1 border-none rounded-md font-medium flex items-center gap-1 ${
                      alert.stage === "Grading" 
                          ? "bg-lightBrandPurple text-brandPurple border-brandPurple hover:bg-lightBrandPurple/90" 
                        : "bg-lightBrandBlue text-brandBlue border-brandBlue hover:bg-lightBrandBlue/90"
                    }`}
                  >
                    {alert.stage === "Grading" ? (
                      <Settings className="h-3 w-3" />
                    ) : (
                      <Timer className="h-3 w-3" />
                    )}
                    {alert.stage === "Grading" ? "Yield Anomalies" : "Process Delays"}
                  </Badge>
                </div>

                {/* Timestamp and Lot */}
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <div className="flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {alert.time}
                  </div>
                  {alert.lot && <span>Lot: {alert.lot}</span>}
                </div>
              </div>

              {/* Process Stage and Title */}
              <div className="mb-2">
                <h3 className="font-semibold text-base text-gray-700">
                  {alert.stage} | {alert.title}
                </h3>
              </div>

              {/* Description */}
              <p className="text-sm text-gray-500 mb-4">
                {alert.description}
              </p>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  className="h-8 bg-gray-secondary px-3 text-foreground"
                >
                  <Sparkles className="h-3 w-3 mr-1" />
                  Show AI Analysis
                </Button>
                {!alert.acknowledged && (
                  <Button
                    size="sm"
                    onClick={() => acknowledgeAlert(alert.id)}
                    className="h-8 px-3 bg-primary   hover:bg-primary-lighter text-white"
                  >
                    <User className="h-3 w-3 mr-1" />
                    Acknowledge
                  </Button>
                )}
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
            All ({filteredAlerts.length})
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

