import { Button } from "@/components/ui/button";
import {
  AlertStatusFilter,
  useAlertManagement,
} from "@/hooks/use-alert-management";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select/select";
import { Tabs, TabsList, TabsTrigger } from "@workspace/ui/components/tabs";
import {
  AlertCircle,
  Bell,
  Clock,
  Grid3X3,
  Loader2,
  User,
  UserCheck,
} from "lucide-react";
import { DateRangePicker } from "../ui/date-range-picker";
import { Tooltip } from "@workspace/ui/components/tooltip";
import AlertsPagination from "./alerts-pagination";
import { Badge } from "@workspace/ui/components/badge";
const RenderIcon = ({
  icon: IconComponent,
  className,
}: {
  icon:
    | React.ComponentType<{
        className?: string;
      }>
    | undefined;
  className: string;
}) => {
  return IconComponent ? <IconComponent className={className} /> : null;
};
export default function AlertSection() {
  const {
    acknowledgeAlert,
    alerts,
    isLoading,
    error,
    alertStage,
    setAlertStage,
    alertStageOptions,
    selectedAlertStatusTab,
    setSelectedAlertStatusTab,
    tabOptions,
    setDateRange,
    dateRange,
    isUpdatingStatus,
    pagination,
    handlePageChange,
    handlePageSizeChange,
  } = useAlertManagement();

  return (
    <div className="rounded-lg p-6 bg-white dark:bg-background space-y-4 overflow-y-hidden">
      <div className="flex items-center justify-between ">
        <h2 className="text-xl font-semibold text-foreground dark:text-text">
          System Alerts
        </h2>
      </div>
      <div className="flex items-center justify-between ">
        <div className="flex items-center gap-2">
          <DateRangePicker
            initialDateFrom={dateRange.from}
            initialDateTo={dateRange.to}
            showCompare={false}
            showDateInput={false}
            showPresets={false}
            onUpdate={(dateRange) => setDateRange(dateRange.range)}
          />
          {/* Alerts stages dropdown */}
          <div className="w-[200px]">
            <Select value={alertStage} onValueChange={setAlertStage}>
              <SelectTrigger
                className="justify-between"
                iconClassName="w-4 h-4"
              >
                <div className="flex items-center gap-3">
                  <Grid3X3 strokeWidth={1.5} size={"16px"} />
                  <SelectValue
                    placeholder="Select Alert Stage"
                    className="text-gray-500 text-sm placeholder:text-gray-500"
                  />
                </div>
              </SelectTrigger>
              <SelectContent>
                {alertStageOptions.map((stage) => (
                  <SelectItem
                    icon={stage.icon}
                    key={stage.value}
                    value={stage.value}
                    iconClassName="w-4 h-4 text-gray-900"
                  >
                    {stage.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <Tabs
          value={selectedAlertStatusTab}
          onValueChange={setSelectedAlertStatusTab}
          className=""
        >
          <TabsList className="h-[36px] w-auto bg-graySecondary p-1 gap-1 rounded-sm justify-start">
            {tabOptions.map((tab) => (
              <TabsTrigger
                value={tab.value}
                key={tab.value}
                className="h-7 w-28 text-sm rounded-sm data-[state=active]:bg-white data-[state=active]:text-text   data-[state=inactive]:text-text/40 after:content-none"
              >
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>

      {isLoading ? (
        <div className="rounded-lg p-6 bg-white dark:bg-background">
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            <span className="ml-2 text-muted-foreground">
              Loading alerts...
            </span>
          </div>
        </div>
      ) : error ? (
        <div className="rounded-lg p-6 bg-white dark:bg-background">
          <div className="flex items-center justify-center py-12">
            <AlertCircle className="h-8 w-8 text-destructive" />
            <span className="ml-2 text-destructive">Failed to load alerts</span>
          </div>
        </div>
      ) : alerts.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground">
          <Bell className="h-12 w-12 mx-auto mb-3 opacity-50" />
          <p className="text-sm">{"No alerts found"}</p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="space-y-4 overflow-y-auto max-h-[calc(100vh-400px)]">
            {alerts.map((alert) => (
              <div
                key={alert.id}
                className={`p-6 rounded-lg bg-sidebar dark:bg-gray-50 transition-all duration-200 ${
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
                      <RenderIcon
                        className="h-3 w-3"
                        icon={
                          alertStageOptions.find((option) =>
                            option.value.includes(alert.type.toLowerCase())
                          )?.icon as React.ComponentType<{
                            className?: string;
                          }>
                        }
                      />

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
                <p className="text-sm text-gray-500 mb-4">
                  {alert.description}
                </p>

                {/* Action Buttons */}
                <div className="flex items-center justify-end gap-2">
                  <Button
                    size="sm"
                    onClick={() => acknowledgeAlert(alert)}
                    className="h-8 px-3 bg-primary hover:bg-primary-lighter text-white"
                  >
                    <User className="h-3 w-3 mr-1" />
                    Acknowledge
                  </Button>

                  {alert.status.toLowerCase() !==
                  ("acknowledged" as AlertStatusFilter) ? (
                    <Tooltip message="Mark as acknowledged">
                      <Button
                        size="sm"
                        disabled={isUpdatingStatus}
                        onClick={() => acknowledgeAlert(alert)}
                        className="h-8 px-3 bg-primary hover:bg-primary-lighter text-white"
                      >
                        <User className="h-3 w-3 mr-1" />
                        Acknowledge
                      </Button>
                    </Tooltip>
                  ) : (
                    <Tooltip message="Unmark">
                      <Button
                        size="sm"
                        disabled={isUpdatingStatus}
                        onClick={() => acknowledgeAlert(alert)}
                        className="h-8 px-3 "
                        variant="outline"
                      >
                        <UserCheck className="h-3 w-3 mr-1" />
                        Acknowledged
                      </Button>
                    </Tooltip>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Pagination */}
          {pagination && pagination.totalCount > 0 && (
            <AlertsPagination
              currentPage={pagination.currentPage}
              totalPages={pagination.totalPages}
              totalCount={pagination.totalCount}
              pageSize={pagination.pageSize}
              hasNextPage={pagination.hasNextPage}
              hasPreviousPage={pagination.hasPreviousPage}
              onPageChange={handlePageChange}
              onPageSizeChange={handlePageSizeChange}
              isLoading={isLoading}
            />
          )}
        </div>
      )}
    </div>
  );
}
