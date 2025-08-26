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
import { getAlertTypeStyles, getStageBadgeVariant } from "@/utilities/alert-utils";
import { useAlertManagement } from "@/hooks/use-alert-management";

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

  const getAlertIcon = (type: "critical" | "warning" | "info") => {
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


  return (
    <div className="bg-background rounded-lg border border-border p-6">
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
              className={`p-4 rounded-lg border transition-all duration-200 ${getAlertTypeStyles(alert.type)} ${
                alert.acknowledged ? "opacity-60" : ""
              }`}
            >
              <div className="flex items-start gap-3">
                <div className="flex-1 space-y-2">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2">
                      {getAlertIcon(alert.type)}
                      <h3 className="font-medium text-sm text-foreground dark:text-text">
                        {alert.title}
                      </h3>
                    </div>

                    <Badge
                      className={`text-xs ${getStageBadgeVariant(alert.stage)}`}
                    >
                      {alert.stage}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground dark:text-text-muted">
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

