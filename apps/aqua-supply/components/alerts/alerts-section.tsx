import { Button } from "@/components/ui/button";
import { useAlertManagement } from "@/hooks/use-alert-management";
import { AlertCircle, Bell, Loader2, User } from "lucide-react";
import AlertCard from "./alert-card";

export default function AlertSection() {
  const { acknowledgeAlert, filteredAlerts, isLoading, error } =
    useAlertManagement();

  if (isLoading) {
    return (
      <div className="rounded-lg p-6 bg-white dark:bg-background">
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          <span className="ml-2 text-muted-foreground">Loading alerts...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-lg p-6 bg-white dark:bg-background">
        <div className="flex items-center justify-center py-12">
          <AlertCircle className="h-8 w-8 text-destructive" />
          <span className="ml-2 text-destructive">Failed to load alerts</span>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-lg p-6 bg-white dark:bg-background space-y-4">
      <div className="flex items-center justify-between ">
        <h2 className="text-xl font-semibold text-foreground dark:text-text">
          System Alerts
        </h2>
      </div>

      {filteredAlerts.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground">
          <Bell className="h-12 w-12 mx-auto mb-3 opacity-50" />
          <p className="text-sm">{"No alerts found"}</p>
        </div>
      ) : (
        <div className="space-y-4 overflow-y-auto">
          {filteredAlerts.map((alert) => (
            <AlertCard
              key={alert.id}
              alert={alert}
              className="bg-sidebar dark:bg-background"
              actionButtons={
                !alert.acknowledged && (
                  <Button
                    size="sm"
                    onClick={() => acknowledgeAlert(alert.id)}
                    className="h-8 px-3 bg-primary hover:bg-primary-lighter text-white"
                  >
                    <User className="h-3 w-3 mr-1" />
                    Acknowledge
                  </Button>
                )
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}
