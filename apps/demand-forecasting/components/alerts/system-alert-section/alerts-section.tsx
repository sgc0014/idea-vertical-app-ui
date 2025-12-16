import { Alert, useAlertManagement } from "@/hooks/use-alert-management";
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
  AlertOctagon,
  Bell,
  Loader2,
  Network,
  SlidersHorizontal,
} from "lucide-react";
import { DateRangePicker } from "@workspace/ui/components/date-range-picker";
import AlertsPagination from "./components/alerts-pagination";
import AcknowledgeButton from "./components/acknowledge-button";
import BugSvg from "@/public/images/bug";
import { Button } from "@workspace/ui/components/button";
import { useCallback, useState } from "react";
import AlertsTable from "./components/alerts-table";
import { CubeQuery, executeCubeQuery } from "@workspace/ui/lib/api/cubeApi";

export default function AlertSection() {
  const [isFiltersExpanded, setIsFiltersExpanded] = useState(false);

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
    columnFilters,
    setColumnFilters,
  } = useAlertManagement();
  const handleColumnFilterQuery = useCallback(
    async (
      columnKey: string,
      page: number,
      limit: number,
      searchTerm?: string
    ) => {
      try {
        const cubeDimensionMap: Record<string, string> = {
          severity: "ANOMALIES_DATA.anomaly_severity",
          type: "ANOMALIES_DATA.anomaly_type",
          stage: "ANOMALIES_DATA.process_stage",
          customer_po: "ANOMALIES_DATA.customer_po",
          product_sku: "ANOMALIES_DATA.sku",
          fcst_wm_yr_wk_nbr: "ANOMALIES_DATA.fcst_wm_yr_wk_nbr",
        };
        const dimension = cubeDimensionMap[columnKey];
        if (!dimension) {
          throw new Error(`Invalid column key: ${columnKey}`);
        }

        const searchFilters: Array<{
          member: string;
          operator: string;
          values: string[];
        }> = [];

        if (searchTerm && searchTerm.trim() !== "") {
          searchFilters.push({
            member: dimension,
            operator: "contains",
            values: [searchTerm],
          });
        }

        const query: CubeQuery = {
          measures: [],
          dimensions: [dimension],
          segments: [],
          filters: searchFilters,
          timeDimensions: [],
          order: { [dimension]: "asc" },
          limit: limit,
          offset: (page - 1) * limit,
        };

        const response = await executeCubeQuery(query);
        if (response.data && response.data.length > 0) {
          const options = response.data.map((row: any) => {
            const value = row[dimension];
            return {
              label: String(value),
              value: value,
            };
          });
          const hasMore = response.data.length === limit;
          const total =
            response.total ||
            (hasMore
              ? page * limit + 1
              : (page - 1) * limit + response.data.length);
          return {
            options: options,
            hasMore: hasMore,
            total: total,
          };
        }
        return { options: [], hasMore: false, total: 0 };
      } catch (error) {
        console.error(
          `Failed to execute column filter query for ${columnKey}:`,
          error
        );
        return { options: [], hasMore: false, total: 0 };
      }
    },
    []
  );
  return (
    <div className="rounded-lg p-6 sm:p-0   bg-white dark:bg-background space-y-4 overflow-y-hidden">
      <div className="flex items-center justify-between ">
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsFiltersExpanded(!isFiltersExpanded)}
            className={`h-8 w-8 p-0 transition-transform duration-300 ${
              isFiltersExpanded ? "rotate-180" : "rotate-0"
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" />
          </Button>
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
      </div>

      <div
        className={`overflow-hidden transition-all duration-300 ease-in-out ${
          isFiltersExpanded ? "max-h-96 opacity-100" : "max-h-0 opacity-0"
        }`}
      >
        <div className="flex items-center justify-between ">
          <div className="flex items-center gap-2 flex-wrap ">
            <DateRangePicker
              initialDateFrom={dateRange.from}
              initialDateTo={dateRange.to}
              showCompare={false}
              showDateInput={false}
              showPresets={false}
              onUpdate={(dateRange) => setDateRange(dateRange.range)}
              className="w-[490px]"
            />
            {/* Alerts stages dropdown */}
            <div className="min-w-[157px]">
              <Select value={alertStage} onValueChange={setAlertStage}>
                <SelectTrigger
                  className="justify-between font-medium"
                  iconClassName="w-4 h-4"
                >
                  <div className="flex items-center gap-3">
                    <BugSvg width={16} height={16} />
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
            <div className="min-w-[150px]">
              <Select value={alertSeverity} onValueChange={setAlertSeverity}>
                <SelectTrigger
                  className="justify-between font-medium"
                  iconClassName="w-4 h-4"
                >
                  <div className="flex items-center gap-3">
                    <AlertOctagon size={"16px"} />
                    <SelectValue
                      placeholder="Select Alert Severity"
                      className="text-gray-500 font-medium text-sm placeholder:text-gray-500"
                    />
                  </div>
                </SelectTrigger>
                <SelectContent>
                  {alertSeverityOptions.map((severity) => (
                    <SelectItem
                      icon={severity?.icon}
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
            {/* Process stage dropdown */}
            <div className="min-w-[150px]">
              <Select value={processStage} onValueChange={setProcessStage}>
                <SelectTrigger
                  className="justify-between font-medium"
                  iconClassName="w-4 h-4"
                >
                  <div className="flex items-center gap-3">
                    <Network size={"16px"} />

                    <SelectValue
                      placeholder="Select Process Stage"
                      className="text-gray-500 font-medium text-sm placeholder:text-gray-500"
                    />
                  </div>
                </SelectTrigger>
                <SelectContent>
                  {processStageOptions.map((stage) => (
                    <SelectItem
                      icon={stage?.icon}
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
          </div>
        </div>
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
        <div className="space-y-4 w-full min-w-0">
          <AlertsTable
            alerts={alerts.filter(
              (alert) =>
                alert?.status?.toLowerCase() ===
                selectedAlertStatusTab.toLowerCase()
            )}
            alertStageOptions={alertStageOptions}
            allowAnalysisToExpand={true}
            actionButtons={(alert: Alert) => (
              <AcknowledgeButton
                alert={alert}
                isUpdatingStatus={isUpdatingStatus}
                onAcknowledge={acknowledgeAlert}
              />
            )}
            columnFilters={columnFilters}
            onColumnFilterChange={setColumnFilters}
            onLoadMoreFilterOptions={handleColumnFilterQuery}
            maxHeight={
              isFiltersExpanded ? "calc(100vh - 420px)" : "calc(100vh - 350px)"
            }
          />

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
