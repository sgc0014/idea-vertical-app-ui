import React, { useState, useCallback } from "react";
import { SidePanel } from "@workspace/ui/components/side-panel";
import { executeCubeQuery } from "@workspace/ui/lib/api/cubeApi";
import { useDashboardStore } from "@workspace/ui/context/dashboard-context";

interface ForecastingSidePanelProps {
  isOpen: boolean;
  onClose: () => void;
  selectedRow: any;
  panelData: any;
  loadingPanelData: boolean;
}

export const ForecastingSidePanel: React.FC<ForecastingSidePanelProps> = ({
  isOpen,
  onClose,
  selectedRow,
  panelData,
  loadingPanelData,
}) => {
  // Get badge color based on status
  const getBadgeStyle = (status: string) => {
    const statusUpper = status?.toUpperCase() || "";
    if (statusUpper === "RED") {
      return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200";
    } else if (statusUpper === "ORANGE") {
      return "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200";
    } else if (statusUpper === "BELOW CUSTOMER RECOMMENDATION") {
      return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200";
    } else if (statusUpper === "OKAY") {
      return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200";
    }
    return "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200";
  };

  const headerContent = (
    <div className="flex items-center gap-2">
      <span className="text-sm font-medium text-muted-foreground">
        {selectedRow?.mainData.itemNumber}
      </span>
      {loadingPanelData ? (
        <div className="animate-pulse bg-gray-200 dark:bg-gray-700 rounded h-6 w-16"></div>
      ) : (
        <span
          className={`px-2 py-1 text-xs font-medium rounded ${getBadgeStyle(panelData?.wos_status || panelData?.status)}`}
        >
          {panelData?.wos_status || panelData?.status || "-"}
        </span>
      )}
    </div>
  );

  const panelContent = loadingPanelData ? (
    <div className="space-y-4 p-4 animate-pulse">
      {/* Item Information Skeleton */}
      <div>
        <div className="h-5 bg-gray-200 dark:bg-gray-700 rounded w-3/4 mb-2"></div>
        <div className="space-y-1.5">
          <div className="flex justify-between">
            <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-20"></div>
            <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-24"></div>
          </div>
          <div className="flex justify-between">
            <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-24"></div>
            <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-16"></div>
          </div>
          <div className="flex justify-between">
            <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-16"></div>
            <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-32"></div>
          </div>
          <div className="flex justify-between">
            <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-28"></div>
            <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-20"></div>
          </div>
        </div>
      </div>

      {/* Week Metrics Skeleton */}
      <div>
        <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-32 mb-2"></div>
        <div className="grid grid-cols-2 gap-2">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="flex justify-between">
              <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-16"></div>
              <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-12"></div>
            </div>
          ))}
        </div>
      </div>

      {/* Container Analysis Skeleton */}
      <div>
        <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-36 mb-2"></div>
        <div className="space-y-1.5">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="flex justify-between">
              <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-32"></div>
              <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-12"></div>
            </div>
          ))}
        </div>
      </div>

      {/* Risk Analysis Skeleton */}
      <div>
        <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-28 mb-2"></div>
        <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-full mb-2"></div>
        <div className="space-y-1.5">
          {[...Array(2)].map((_, i) => (
            <div key={i} className="flex justify-between">
              <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-16"></div>
              <div className="flex gap-2">
                <div className="h-5 bg-gray-200 dark:bg-gray-700 rounded w-12"></div>
                <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-16"></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  ) : panelData ? (
    <div className="space-y-4 p-4">
      {/* Helper functions */}
      {(() => {
        const formatFieldName = (fieldName: string): string => {
          return fieldName
            .replace(/([A-Z])/g, " $1")
            .replace(/_/g, " ")
            .split(" ")
            .map(
              (word) =>
                word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
            )
            .join(" ")
            .trim();
        };

        const formatValue = (value: any): string => {
          if (value === null || value === undefined) return "-";
          if (typeof value === "number") {
            // For integers, show with locale formatting
            if (Number.isInteger(value)) {
              return value.toLocaleString();
            }
            // For decimals, round to 2 decimal places and remove trailing zeros
            const rounded = Math.round(value * 100) / 100;
            return rounded.toFixed(2).replace(/\.?0+$/, "");
          }
          return String(value);
        };

        const getValue = (keys: string[]) => {
          for (const key of keys) {
            if (panelData[key] !== null && panelData[key] !== undefined) {
              return panelData[key];
            }
          }
          return null;
        };

        // Define field groups with possible field name variations
        const itemInfoFields = [
          { label: "Customer Name", keys: ["customer_name", "customerName"] },
          { label: "Item Type", keys: ["item_type", "itemType", "type"] },
          {
            label: "MOQ/Container",
            keys: ["moq", "moqContainer", "moq_container"],
          },
        ];

        const metricsFields = [
          { label: "Forecast", keys: ["forecast"] },
          {
            label: "On Water",
            keys: ["on_water_receipts", "onWater", "on_water"],
          },
          {
            label: "Open Order",
            keys: ["open_order_quantity", "openOrder", "open_order"],
          },
          {
            label: "Net Closing Inv",
            keys: ["net_quantity", "netClosingInv", "net_closing_inv"],
          },
          {
            label: "Weekly Receipts",
            keys: ["weekly_receipts", "weeklyReceipts"],
          },
        ];

        const containerFields = [
          {
            label: "On Water Containers",
            keys: ["total_container_on_water_receipts", "onWaterContainers"],
          },
          {
            label: "Weekly Receipts Containers",
            keys: ["total_container_weekly_receipts", "receiptsContainers"],
          },
        ];

        const renderField = (field: { label: string; keys: string[] }) => {
          const value = getValue(field.keys);
          return (
            <div className="flex justify-between">
              <span className="text-muted-foreground">{field.label}:</span>
              <span className="text-right max-w-48 truncate">
                {formatValue(value)}
              </span>
            </div>
          );
        };

        return (
          <>
            {/* Item Information */}
            <div>
              <h3 className="text-base font-semibold mb-2">
                {getValue(["item_name", "itemName"]) || "Item Details"}
              </h3>
              <div className="space-y-1.5 text-xs">
                {itemInfoFields.map((field, i) => (
                  <React.Fragment key={i}>{renderField(field)}</React.Fragment>
                ))}
              </div>
            </div>

            {/* Metrics */}
            <div>
              <h4 className="text-sm font-semibold mb-2">Metrics</h4>
              <div className="grid grid-cols-2 gap-2 text-xs">
                {metricsFields.map((field, i) => (
                  <React.Fragment key={i}>{renderField(field)}</React.Fragment>
                ))}
              </div>
            </div>

            {/* Container Analysis */}
            <div>
              <h4 className="text-sm font-semibold mb-2">Container Analysis</h4>
              <div className="space-y-1.5 text-xs">
                {containerFields.map((field, i) => (
                  <React.Fragment key={i}>{renderField(field)}</React.Fragment>
                ))}
              </div>
            </div>
          </>
        );
      })()}
    </div>
  ) : (
    <div className="flex items-center justify-center h-32 text-sm text-muted-foreground">
      No data available for this item
    </div>
  );

  return (
    <SidePanel
      isOpen={isOpen}
      onClose={onClose}
      position="right"
      width="500px"
      height="100vh"
      showBackdrop={true}
      headerContent={headerContent}
      hideCloseButton={false}
    >
      {panelContent}
    </SidePanel>
  );
};

// Custom hook to manage side panel state
export const useForecastingSidePanel = (panelDataQuery?: any) => {
  const [selectedRow, setSelectedRow] = useState<any>(null);
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const [panelData, setPanelData] = useState<any>(null);
  const [loadingPanelData, setLoadingPanelData] = useState(false);

  const { globalFilterValues, globalFilterConfigs, globalFilterOptions } =
    useDashboardStore();

  const handleRowClick = useCallback(
    async (row: any, index: number) => {
      console.log("Forecasting side panel handleRowClick called:", {
        row,
        index,
        panelDataQuery,
      });
      setSelectedRow(row);
      setIsPanelOpen(true);
      setLoadingPanelData(true);

      try {
        // Check if we have a cube query configuration
        if (panelDataQuery?.source === "cube" && panelDataQuery?.cubeQuery) {
          console.log(
            "Executing cube query for side panel:",
            panelDataQuery.cubeQuery
          );

          // Get the item identifier from the clicked row
          const itemNumber =
            row.mainData.wm_item_nbr ||
            row.mainData.customer_item_number ||
            row.mainData.itemNumber ||
            row.mainData.item_number;

          if (!itemNumber) {
            console.error("No item identifier found in row data:", row);
            throw new Error("Item identifier not found");
          }

          // Get vendor_id from the row if supplier exists
          const vendorId =
            row.mainData.vendor_id ||
            row.mainData.vendorId ||
            row.mainData.supplier_id;

          // Derive cube name from the first dimension of the panel query
          const firstDimension = panelDataQuery.cubeQuery.dimensions?.[0] as
            | string
            | undefined;
          const cubeName = firstDimension
            ? firstDimension.split(".")[0]
            : "CURRENT_WEEKWISE_CAL_W0_FILTER";

          // Build global filter additions for the panel query
          const globalFilters: Array<{
            member: string;
            operator: string;
            values: string[];
          }> = [];
          Object.entries(globalFilterValues).forEach(
            ([filterLabel, filterValue]) => {
              const availableOptions = globalFilterOptions[filterLabel] || [];
              let filterValuesToApply: string[] = [];
              if (
                !filterValue ||
                String(filterValue).trim() === "" ||
                String(filterValue).toLowerCase() === "all"
              ) {
                if (availableOptions.length > 0) {
                  filterValuesToApply = availableOptions.map(
                    (opt: { value: string }) => opt.value
                  );
                } else {
                  return;
                }
              } else {
                filterValuesToApply = [String(filterValue)];
              }
              const filterConfig = globalFilterConfigs.find(
                (f: any) => f.label === filterLabel
              );
              if (!filterConfig) return;
              const dataItem = filterConfig.data?.[0] as any;
              const cubeDim = dataItem?.cubeQuery?.dimensions?.[0] as
                | string
                | undefined;
              const filterMember = dataItem?.filterMember as string | undefined;
              let dim: string | null = null;
              if (cubeDim) {
                const fieldName = cubeDim.split(".")[1];
                dim = `${cubeName}.${fieldName}`;
              } else {
                dim = filterMember ?? null;
              }
              if (dim) {
                globalFilters.push({
                  member: dim,
                  operator: "equals",
                  values: filterValuesToApply,
                });
              }
            }
          );

          // Create a modified query with row-specific filter and global filters
          const filteredQuery = {
            ...panelDataQuery.cubeQuery,
            filters: [
              ...(panelDataQuery.cubeQuery.filters || []),
              {
                member: "CURRENT_WEEKWISE_CAL_W0_FILTER.wm_item_nbr",
                operator: "equals",
                values: [String(itemNumber)],
              },
              ...globalFilters,
            ],
          };

          // Add context with vendor_id if it exists
          if (vendorId) {
            (filteredQuery as any).context = {
              vendor_id: String(vendorId),
            };
          }

          console.log(
            "Filtered cube query for item:",
            itemNumber,
            "with vendor:",
            vendorId,
            filteredQuery
          );

          // Execute the cube query with the item-specific filter and context
          const response = await executeCubeQuery(filteredQuery);

          console.log("Cube query response for side panel:", response);

          // Transform the cube data to panel data format dynamically
          const cubeData =
            response.data && response.data.length > 0 ? response.data[0] : {};

          // Dynamically extract all cube data
          const dynamicData: Record<string, any> = {};
          Object.keys(cubeData).forEach((key) => {
            // Remove the cube prefix (e.g., "SIDE_PANEL.item_name" -> "item_name")
            const fieldName = key.includes(".") ? key.split(".").pop() : key;
            if (fieldName) {
              dynamicData[fieldName] = cubeData[key];
            }
          });

          console.log("Dynamically extracted cube data:", dynamicData);

          // Create transformed data using dynamic values
          const transformedData = {
            itemNumber:
              row.mainData.itemNumber || row.mainData.customer_item_number,
            // Use dynamic extraction for all cube fields
            ...dynamicData,
            // Keep row data as fallbacks where needed
            itemName: dynamicData.item_name || row.mainData.itemName || "N/A",
            itemType: dynamicData.item_type || row.mainData.type || "N/A",
            targetWos:
              dynamicData.target_wos || row.mainData.targetWos || "N/A",
            supplier:
              dynamicData.vendor_name || row.mainData.supplierName || "N/A",
          };

          setPanelData(transformedData);
        } else {
          // Fallback to mock data if no query is configured
          console.warn(
            "No cube query configured for side panel, using mock data"
          );
          const mockPanelData = {
            itemNumber: row.mainData.itemNumber,
            itemName: row.mainData.itemName,
            itemType: row.mainData.type,
            targetWos: row.mainData.targetWos,
            supplier: row.mainData.supplierName,
            moqContainer: "14,700",
            status: "OOS",
            currentWeek: 39,
            metrics: {
              forecast: 4250,
              onWater: 600,
              openOrder: 500,
              netClosingInv: 0,
              whiInventory: 300,
              wosOnForecast: 0,
              weeklyReceipts: 400,
              incomingRec: 44100,
            },
            containerAnalysis: {
              recommendation: 3.0,
              receipts: 0.0,
              onWater: 0.0,
            },
            riskAnalysis: {
              message: "This SKU has inventory issues in 4 week(s):",
              weeks: [
                { week: 38, status: "OOS", wos: 0 },
                { week: 39, status: "OOS", wos: 0 },
              ],
            },
          };
          setPanelData(mockPanelData);
        }
      } catch (error) {
        console.error("Error loading panel data:", error);
        // Set error state or show error message
        setPanelData(null);
      } finally {
        setLoadingPanelData(false);
      }
    },
    [panelDataQuery, globalFilterValues, globalFilterConfigs, globalFilterOptions]
  );

  const onClose = useCallback(() => {
    setIsPanelOpen(false);
  }, []);

  return {
    selectedRow,
    isPanelOpen,
    panelData,
    loadingPanelData,
    handleRowClick,
    onClose,
  };
};

export default ForecastingSidePanel;
