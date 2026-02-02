import { Alert, useAlertManagement } from "@/hooks/use-alert-management";
import { DateRangePicker } from "@workspace/ui/components/date-range-picker";
import { Tabs, TabsList, TabsTrigger } from "@workspace/ui/components/tabs";
import { CubeQuery, executeCubeQuery } from "@workspace/ui/lib/api/cubeApi";
import { AlertCircle, Loader2 } from "lucide-react";
import { useCallback } from "react";
import AcknowledgeButton from "./components/acknowledge-button";
import AlertsPagination from "./components/alerts-pagination";
import AlertsTable from "./components/alerts-table";
import { useTranslation } from "@workspace/ui/hooks/use-translation";

export default function AlertSection() {
  const { t } = useTranslation();
  const {
    acknowledgeAlert,
    activeAlerts,
    acknowledgedAlerts,
    isLoading,
    error,
    alertStageOptions,
    selectedAlertStatusTab,
    setSelectedAlertStatusTab,
    tabOptions,
    setDateRange,
    dateRange,
    columnFilters,
    setColumnFilters,
    isUpdatingStatus,
    pagination,
    handlePageChange,
    handlePageSizeChange,
  } = useAlertManagement();

  // Handle column filter queries
  const handleColumnFilterQuery = useCallback(
    async (
      columnKey: string,
      page: number,
      limit: number,
      searchTerm?: string
    ): Promise<{
      options: Array<{ label: string; value: string | number }>;
      hasMore: boolean;
      total?: number;
    }> => {
      try {
        // Map column keys to Cube dimensions
        const cubeDimensionMap: Record<string, string> = {
          severity: "ANOMALY_NUMBER.anomaly_severity",
          type: "ANOMALY_NUMBER.anomaly_type",
          stage: "ANOMALY_NUMBER.process_stage",
          lot: "ANOMALY_NUMBER.lot_number",
          customer_po: "ANOMALY_NUMBER.customer_po",
          product_sku: "ANOMALY_NUMBER.sku",
        };

        const dimension = cubeDimensionMap[columnKey];
        if (!dimension) {
          return { options: [], hasMore: false, total: 0 };
        }

        // Build search filters
        const searchFilters: Array<{
          member: string;
          operator: string;
          values?: string[];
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

        const result = await executeCubeQuery(query);

        if (result.data && result.data.length > 0) {
          const options = result.data.map((row: any) => {
            const value = row[dimension];
            return {
              label: String(value),
              value: value,
            };
          });

          const hasMore = result.data.length === limit;
          const total =
            result.total ||
            (hasMore
              ? page * limit + 1
              : (page - 1) * limit + result.data.length);

          return {
            options: options,
            hasMore,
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
    <div className="" style={{ overflowX: "hidden" }}>
      <div className="flex items-center justify-between flex-wrap ">
        <div
          className={`overflow-hidden transition-all duration-300 ease-in-out
max-h-96 opacity-100`}
        >
          <div className="flex items-center justify-between bg-background-second p-4 rounded-lg">
            <div className="flex items-center gap-2 flex-wrap [&_[data-radix-popper-content-wrapper]]:z-[100000]">
              <DateRangePicker
                initialDateFrom={dateRange.from}
                initialDateTo={dateRange.to}
                showCompare={false}
                showDateInput={false}
                showPresets={false}
                onUpdate={(dateRange) => setDateRange(dateRange.range)}
                className="w-[490px]"
              />
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3">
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
                  {t(tab.label)}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>
      </div>

      {isLoading ? (
        <div className="rounded-lg p-6 bg-white dark:bg-background">
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            <span className="ml-2 text-muted-foreground">
              {t("Loading alerts")}
            </span>
          </div>
        </div>
      ) : error ? (
        <div className="rounded-lg p-6 bg-white dark:bg-background">
          <div className="flex items-center justify-center py-12">
            <AlertCircle className="h-8 w-8 text-destructive" />
            <span className="ml-2 text-destructive">{t("Failed to load alerts")}</span>
          </div>
        </div>
      ) : (
        <div className="space-y-4 w-full min-w-0 mt-2 sm:mt-0">
          <AlertsTable
            alerts={
              selectedAlertStatusTab === "active"
                ? activeAlerts
                : acknowledgedAlerts
            }
            alertStageOptions={alertStageOptions}
            allowAnalysisToExpand={true}
            actionButtons={(alert: Alert, isCollapsed?: boolean) => (
              <AcknowledgeButton
                alert={alert}
                isUpdatingStatus={isUpdatingStatus}
                onAcknowledge={acknowledgeAlert}
                isCollapsed={isCollapsed}
              />
            )}
            columnFilters={columnFilters}
            onColumnFilterChange={setColumnFilters}
            onLoadMoreFilterOptions={handleColumnFilterQuery}
            maxHeight={"calc(100vh - 420px)"}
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
