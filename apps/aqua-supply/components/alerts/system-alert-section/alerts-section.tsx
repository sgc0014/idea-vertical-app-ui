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
import { Tooltip } from "@workspace/ui/components/tooltip";
import {
  AlertCircle,
  Bell,
  Grid3X3,
  Loader2,
  User,
  UserCheck,
} from "lucide-react";
import { DateRangePicker } from "../../ui/date-range-picker";
import AlertsPagination from "./components/alerts-pagination";
import AlertCard from "./components/alert-card";

export default function AlertSection() {
  const {
    acknowledgeAlert,
    alerts,
    isLoading,
    error,
    alertStage,
    setAlertStage,
    alertStageOptions,
    alertSeverity,
    setAlertSeverity,
    alertSeverityOptions,
    processStage,
    setProcessStage,
    processStageOptions,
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
    <div className="rounded-lg p-6   bg-white dark:bg-background space-y-4 overflow-y-hidden">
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
                className="justify-between font-medium"
                iconClassName="w-4 h-4"
              >
                <div className="flex items-center gap-3">
                  <Grid3X3 size={"16px"} />
                  <SelectValue
                    placeholder="Select Alert Stage"
                    className="text-gray-500 font-medium text-sm placeholder:text-gray-500"
                  />
                </div>
              </SelectTrigger>
              <SelectContent>
                {alertStageOptions.map((stage) => (
                  <SelectItem
                    icon={stage.icon}
                    key={stage.value}
                    value={stage.value}
                    className="font-medium"
                    iconClassName="w-4 h-4 text-gray-900"
                  >
                    {stage.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {/* Alerts severity dropdown */}
          <div className="w-[200px]">
            <Select value={alertSeverity} onValueChange={setAlertSeverity}>
              <SelectTrigger
                className="justify-between font-medium"
                iconClassName="w-4 h-4"
              >
                <div className="flex items-center gap-3">
                  <AlertCircle size={"16px"} />
                  <SelectValue
                    placeholder="Select Alert Severity"
                    className="text-gray-500 font-medium text-sm placeholder:text-gray-500"
                  />
                </div>
              </SelectTrigger>
              <SelectContent>
                {alertSeverityOptions.map((severity) => (
                  <SelectItem
                    icon={severity.icon}
                    key={severity.value}
                    value={severity.value}
                    className="font-medium"
                    iconClassName="w-4 h-4 text-gray-900"
                  >
                    {severity.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>
      <div className="flex items-center justify-between gap-2">
        {/* Process stage dropdown */}
        <div className="w-[200px]">
          <Select value={processStage} onValueChange={setProcessStage}>
            <SelectTrigger
              className="justify-between font-medium"
              iconClassName="w-4 h-4"
            >
              <div className="flex items-center gap-3">
                <Grid3X3 size={"16px"} />

                <SelectValue
                  placeholder="Select Process Stage"
                  className="text-gray-500 font-medium text-sm placeholder:text-gray-500"
                />
              </div>
            </SelectTrigger>
            <SelectContent>
              {processStageOptions.map((stage) => (
                <SelectItem
                  icon={stage.icon}
                  key={stage.value}
                  value={stage.value}
                  className="font-medium"
                  iconClassName="w-4 h-4 text-gray-900"
                >
                  {stage.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Tabs
          value={selectedAlertStatusTab}
          onValueChange={setSelectedAlertStatusTab}
          className=""
        >
          <TabsList className="h-[36px] w-auto bg-graySecondary p-1 gap-1 rounded-sm justify-start dark:bg-gray-50">
            {tabOptions.map((tab) => (
              <TabsTrigger
                value={tab.value}
                key={tab.value}
                className="h-7 w-28 text-sm rounded-sm data-[state=active]:bg-white dark:data-[state=active]:bg-gray-100 data-[state=active]:text-text   data-[state=inactive]:text-text/40 after:content-none"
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
            {alerts
              .filter(
                (alert) =>
                  alert?.status?.toLowerCase() ===
                  selectedAlertStatusTab.toLowerCase()
              )
              .map((alert) => (
                <AlertCard
                  key={alert.id}
                  alert={alert}
                  alertStageOptions={alertStageOptions}
                  allowAnalysisToExpand={true}
                  className="bg-sidebar dark:bg-gray-50 rounded-lg "
                  actionButtons={
                    alert?.status?.toLowerCase() !==
                    ("acknowledged" as AlertStatusFilter) ? (
                      <Tooltip message="Mark as acknowledged">
                        <Button
                          size="sm"
                          disabled={isUpdatingStatus}
                          onClick={() =>
                            acknowledgeAlert(
                              alert,
                              "acknowledged" as AlertStatusFilter
                            )
                          }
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
                          onClick={() =>
                            acknowledgeAlert(
                              alert,
                              "active" as AlertStatusFilter
                            )
                          }
                          className="h-8 px-3 "
                          variant="outline"
                        >
                          <UserCheck className="h-3 w-3 mr-1" />
                          Acknowledged
                        </Button>
                      </Tooltip>
                    )
                  }
                />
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
