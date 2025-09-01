import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAlertManagement } from "@/hooks/use-alert-management";
import {
  AlertCircle,
  Bell,
  Clock,
  Cog,
  Filter,
  Loader2,
  Search,
  ShieldCheck,
  Sparkles,
  Timer,
  User,
} from "lucide-react";
import { useState } from "react";

export default function AlertSection() {
  const [filterInput, setFilterInput] = useState("");
  const [filterType, setFilterType] = useState<"lot" | "customerPO" | null>(
    null
  );

  const filterBy =
    filterInput && filterType
      ? { type: filterType, value: filterInput }
      : undefined;

  const {
    filter,
    acknowledgeAlert,
    filteredAlerts,
    criticalCount,
    warningCount,
    totalCount,
    isLoading,
    error,
  } = useAlertManagement(filterBy);

  const handleFilterChange = (value: string) => {
    setFilterInput(value);
    if (!value) {
      setFilterType(null);
    }
  };

  const handleFilterTypeChange = (type: "lot" | "customerPO") => {
    setFilterType(type);
  };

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
    <div className="rounded-lg p-6 bg-white dark:bg-background">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold text-foreground dark:text-text">
          System Alerts
        </h2>
        <div className="flex items-center gap-3">
          {criticalCount > 0 && (
            <Badge variant="destructive" className="px-3 py-1 font-medium">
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

      {/* Filter Section */}
      <div className="mb-6 p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-medium">Filter by:</span>
          </div>
          <Button
            variant={filterType === "lot" ? "default" : "outline"}
            size="sm"
            onClick={() => handleFilterTypeChange("lot")}
          >
            Lot Number
          </Button>
          <Button
            variant={filterType === "customerPO" ? "default" : "outline"}
            size="sm"
            onClick={() => handleFilterTypeChange("customerPO")}
          >
            Customer PO
          </Button>
          {filterType && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setFilterType(null);
                setFilterInput("");
              }}
            >
              Clear
            </Button>
          )}
        </div>
        {filterType && (
          <div className="mt-3 flex items-center gap-2">
            <Search className="h-4 w-4 text-muted-foreground" />
            <Input
              placeholder={`Enter ${filterType === "lot" ? "lot number" : "customer PO"}...`}
              value={filterInput}
              onChange={(e) => handleFilterChange(e.target.value)}
              className="max-w-xs"
            />
          </div>
        )}
        {filterBy && (
          <div className="mt-2 text-sm text-muted-foreground">
            Showing {totalCount} alerts for{" "}
            {filterType === "lot" ? "lot" : "customer PO"}: {filterInput}
          </div>
        )}
      </div>

      {filteredAlerts.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground">
          <Bell className="h-12 w-12 mx-auto mb-3 opacity-50" />
          <p className="text-sm">
            {filter === "active"
              ? "No active alerts"
              : filter === "acknowledged"
                ? "No acknowledged alerts"
                : filterBy
                  ? `No alerts found for ${filterType === "lot" ? "lot" : "customer PO"}: ${filterInput}`
                  : "No alerts found"}
          </p>
        </div>
      ) : (
        <div className="space-y-4 overflow-y-auto max-h-[550px]">
          {filteredAlerts.map((alert) => (
            <div
              key={alert.id}
              className={`p-6 rounded-lg bg-sidebar dark:bg-background transition-all duration-200 ${
                alert.acknowledged ? "opacity-60" : ""
              }`}
            >
              {/* Top row with severity, anomaly type, and timestamp */}
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-2">
                  {/* Severity Badge */}
                  <Badge
                    className={`text-xs px-3 py-1 rounded-md font-medium ${
                      alert.severity === "critical"
                        ? "bg-error/10 text-error hover:bg-error/20"
                        : alert.severity === "warning"
                          ? "bg-warning/10 text-warning hover:bg-warning/20"
                          : "bg-success/10 text-success hover:bg-success/20"
                    }`}
                  >
                    {alert.severity === "critical"
                      ? "High"
                      : alert.severity.includes("warning")
                        ? "Mid"
                        : "Low"}
                  </Badge>

                  {/* Anomaly Type Badge */}
                  <Badge
                    className={`text-xs capitalize px-3 py-1 border-none rounded-md font-medium flex items-center gap-1 ${
                      alert.type.toLowerCase().includes("yield")
                        ? "bg-lightBrandPurple text-brandPurple border-brandPurple hover:bg-lightBrandPurple/90"
                        : alert.type.toLowerCase().includes("process")
                          ? "bg-lightBrandBlue text-brandBlue border-brandBlue hover:bg-lightBrandBlue/90"
                          : "bg-lightBrandGreen text-brandGreen border-brandGreen hover:bg-lightBrandGreen/90"
                    }`}
                  >
                    {alert.type.toLowerCase().includes("yield") ? (
                      <Cog className="h-3 w-3" />
                    ) : alert.type.toLowerCase().includes("process") ? (
                      <Timer className="h-3 w-3" />
                    ) : (
                      <ShieldCheck className="h-3 w-3" />
                    )}
                    {alert?.type.replace("_", " ")}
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
              <p className="text-sm text-gray-500 mb-4">{alert.description}</p>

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
                    className="h-8 px-3 bg-primary hover:bg-primary-lighter text-white"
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
    </div>
  );
}
