import React, { useEffect, useRef, useState } from "react";
import { useTheme } from "next-themes";
import {
  DynamicNumberChart,
  type NumberChartConfig,
} from "@workspace/ui/components/dashboard/charts/dynamic-number-chart";
import {
  DataTable,
  type DataTableConfig,
} from "@workspace/ui/components/dashboard/charts/data-table";
import { LifecycleChart } from "@workspace/ui/components/dashboard/charts/lifecycle-chart";
import {
  POAssignment,
  type POAssignmentConfig,
} from "@workspace/ui/components/dashboard/charts/po-assignment";
import { ForecastingTable } from "@workspace/ui/components/dashboard/charts/forecasting-table";
import type { ForecastingTableConfig } from "@workspace/ui/components/dashboard/charts/forecasting-table";

import {
  DataMorphingLayer,
  processMeasureLabels,
  extractUnitFromMeasure,
} from "@workspace/ui/lib/data-morphing-layer";
import { FilterConfig } from "@workspace/ui/components/filter-panel";
import {
  extractIfArrayString,
  parseMultiSelectValues,
} from "@/utilities/filter-utils";
import { useCopilotDataStore } from "@/lib/copilot-data-store";

/** Resolve filter dimension for chart queries. Supports cube-sourced (dimensions) and API-sourced (filterMember) filters. */
function getFilterDimension(
  filterConfig: FilterConfig | undefined,
  fallbackCubeName: string,
): string | null {
  const dataItem = filterConfig?.data?.[0] as
    | { cubeQuery?: { dimensions?: string[] }; filterMember?: string }
    | undefined;
  const cubeDim = dataItem?.cubeQuery?.dimensions?.[0];
  const filterMember = dataItem?.filterMember;
  if (cubeDim) {
    const fieldName = cubeDim.split(".")[1];
    return `${fallbackCubeName}.${fieldName}`;
  }
  return filterMember ?? null;
}

/** Apply dashboard global filters to a cube query's filters array (like Unit filter in aqua-supply). */
function applyGlobalFiltersToFilters(
  baseFilters: Array<{ member: string; operator: string; values?: string[] }>,
  effectiveSelectedFilterValues: Record<string, string>,
  globalFilterConfigs: FilterConfig[],
  globalFilterOptions: Record<string, Array<{ label: string; value: string }>>,
  cubeName: string,
): Array<{ member: string; operator: string; values: string[] }> {
  const applied = baseFilters.map((f) => ({
    ...f,
    values: f.values ?? [],
  })) as Array<{ member: string; operator: string; values: string[] }>;
  Object.entries(effectiveSelectedFilterValues).forEach(
    ([filterLabel, filterValue]) => {
      const availableOptions = globalFilterOptions[filterLabel] || [];
      let filterValuesToApply: string[] = [];

      if (
        !filterValue ||
        filterValue.toString().trim() === "" ||
        filterValue.toLowerCase() === "all"
      ) {
        if (availableOptions.length > 0) {
          filterValuesToApply = availableOptions.map((opt) =>
            extractIfArrayString(opt.value),
          );
        } else return;
      } else {
        filterValuesToApply = parseMultiSelectValues(filterValue as string);
      }
      const filterConfig = globalFilterConfigs.find(
        (f) => f.label === filterLabel,
      );
      const dim = getFilterDimension(filterConfig, cubeName);
      if (dim) {
        const existing = applied.find((f) => f.member === dim);
        if (!existing) {
          applied.push({
            member: dim,
            operator: "equals",
            values: filterValuesToApply,
          });
        } else {
          existing.values = filterValuesToApply;
        }
      }
    },
  );
  return applied;
}
import {
  useFilterQueries,
  useCubeQueries,
} from "@workspace/ui/hooks/data-fetching/useCubeQuery";
import { CubeQuery, executeCubeQuery } from "@workspace/ui/lib/api/cubeApi";
import { useDashboardStore } from "@workspace/ui/context/dashboard-context";

export type DynamicChartType =
  | "number"
  | "advanced-metrics"
  | "data-table"
  | "lifecycle"
  | "echarts"
  | "po-assignment"
  | "forecasting-table";

// Lifecycle chart configuration interface
export interface LifecycleChartConfig {
  title?: string;
  titleIcon?: string; // Icon name to display beside the title
  subtitle?: string;
  lotNumber?: string;
  // Filters configuration - maximum of 3 filters
  filters?: FilterConfig[];
  // Filter options populated from dynamic-chart-renderer
  filterOptions?: Record<string, Array<{ label: string; value: string }>>;
  // Callback for filter value changes
  onFilterChange?: (filterLabel: string, newValue: string) => void;
  // Lazy loading callbacks for filter options
  onLoadMoreFilterOptions?: (
    filterLabel: string,
    page: number,
    limit: number,
    searchTerm?: string,
  ) => Promise<{
    options: Array<{ label: string; value: string }>;
    hasMore: boolean;
    total?: number;
  }>;
  // Callback to update filter options (for lazy loading)
  onFilterOptionsUpdate?: (
    filterLabel: string,
    options: Array<{ label: string; value: string }>,
  ) => void;
  displayConfig?: {
    valueLabels?: Record<string, string>;
    percentageValues?: string[];
    statusValues?: string[];
    colors?: {
      positive?: string;
      negative?: string;
      neutral?: string;
      status?: {
        completed?: string;
        "in-progress"?: string;
        warning?: string;
        pending?: string;
      };
    };
  };
  cards: Array<{
    id: string;
    title: string;
    metadata?: Record<string, any>;
    // Label overrides for measure names
    labelOverrides?: Record<string, string>;
    // Unit overrides for measure values
    unitOverrides?: Record<string, string>;
    data: Array<{
      source: "cube" | "api" | "static";
      cubeQuery?: {
        measures: string[];
        dimensions: string[];
        filters: Array<{
          member: string;
          operator: string;
          values?: string[];
        }>;
        timeDimensions: Array<{
          dimension: string;
          dateRange?: [string, string];
          granularity?: string;
        }>;
        order?: Record<string, "asc" | "desc">;
        limit?: number;
      };
      // Field mappings for morphing layer
      fieldMappings?: Record<
        string,
        {
          measurePattern: RegExp;
          unit: string;
          displayName: string;
        }
      >;
      apiEndpoint?: string;
      staticData?: Record<string, any>;
    }>;
  }>;
  // Recommendations configuration
  recommendations?: {
    title?: string;
    subtitle?: string;
    dataSource: {
      source: "cube" | "api";
      cubeQuery?: {
        measures: string[];
        dimensions: string[];
        filters: Array<{
          member: string;
          operator: string;
          values?: string[];
        }>;
        timeDimensions: Array<{
          dimension: string;
          dateRange?: [string, string];
          granularity?: string;
        }>;
        order?: Record<string, "asc" | "desc">;
        limit?: number;
      };
      apiEndpoint?: string;
      method?: "GET" | "POST";
      headers?: Record<string, string>;
      body?: any;
    };
  };
  // Recommendations data and loading state (populated by dynamic-chart-renderer)
  recommendationsData?: any;
  recommendationsLoading?: boolean;
  // Lifecycle chart specific configuration
  lifecycleConfig?: {
    borderColor?: string;
  };
}

export interface DynamicChartConfig {
  // Common configuration
  chartType: DynamicChartType;
  title?: string;
  description?: string;
  infoTag?: string; // ID to scroll to in documentation panel
  globalFilterInsensitive?: boolean; // If true, this chart will not adhere to global filters

  // Tooltip configuration
  tooltip?: {
    enabled?: boolean;
    message: string;
    side?: "top" | "right" | "bottom" | "left";
  };

  // Number chart specific
  numberConfig?: NumberChartConfig;

  // Data table specific
  dataTableConfig?: DataTableConfig;

  // Lifecycle chart specific
  lifecycleConfig?: LifecycleChartConfig;

  // PO Assignment specific
  poAssignmentConfig?: POAssignmentConfig;

  // Forecasting Table specific
  forecastingTableConfig?: ForecastingTableConfig;

  // Data source configuration
  data?: Array<{
    source: "cube" | "api" | "static";
    cubeQuery?: {
      measures: string[];
      dimensions: string[];
      filters: Array<{
        member: string;
        operator: string;
        values?: string[];
      }>;
      timeDimensions: Array<{
        dimension: string;
        dateRange?: [string, string];
        granularity?: string;
      }>;
      order?: Record<string, "asc" | "desc">;
      limit?: number;
      dataElement?: "mainValue" | "descriptionValue" | "trendValue";
    };
    apiEndpoint?: string;
    staticData?: any;
  }>;

  // Styling
  style?: React.CSSProperties;
  className?: string;

  // Callbacks
  onNumberChartClick?: (value: number) => void;
  onDataTableRowClick?: (row: any, index: number) => void;
  onDrilldown?: (drilldownConfig: any, data?: any) => void;

  // Common filter configuration for all chart types
  filters?: FilterConfig[];
  // Filter options populated from dynamic-chart-renderer
  filterOptions?: Record<string, Array<{ label: string; value: string }>>;
  // Callback for filter value changes
  onFilterChange?: (filterLabel: string, newValue: string) => void;
  // Lazy loading callbacks for filter options
  onLoadMoreFilterOptions?: (
    filterLabel: string,
    page: number,
    limit: number,
    searchTerm?: string,
  ) => Promise<{
    options: Array<{ label: string; value: string }>;
    hasMore: boolean;
    total?: number;
  }>;
  // Callback to update filter options (for lazy loading)
  onFilterOptionsUpdate?: (
    filterLabel: string,
    options: Array<{ label: string; value: string }>,
  ) => void;
  // Loading flags
  filtersLoading?: boolean;

  // Drilldown configuration
  drilldownConfig?: {
    enabled: boolean;
    title: string;
    description?: string;
    chartType:
      | "number"
      | "advanced-metrics"
      | "data-table"
      | "lifecycle"
      | "echarts";
    config: any;
    size?: "sm" | "md" | "lg" | "xl";
    data?: Array<{
      source: "cube" | "api" | "static";
      cubeQuery?: {
        measures?: string[];
        dimensions: string[];
        filters?: Array<{
          member: string;
          operator: string;
          values?: string[];
        }>;
        timeDimensions?: Array<{
          dimension: string;
          dateRange?: [string, string];
          granularity?: string;
        }>;
        order?: Record<string, "asc" | "desc">;
        limit?: number;
      };
      apiEndpoint?: string;
      staticData?: any;
    }>;
  };
}

export interface DynamicChartRendererProps {
  config: DynamicChartConfig;
  className?: string;
  style?: React.CSSProperties;
  onDrilldown?: (drilldownConfig: any, data?: any) => void;
}

export const DynamicChartRenderer: React.FC<DynamicChartRendererProps> = ({
  config,
  className,
  style,
  onDrilldown,
}) => {
  const { theme } = useTheme();
  const containerRef = useRef<HTMLDivElement>(null);
  const [filterOptions, setFilterOptions] = useState<
    Record<string, Array<{ label: string; value: string }>>
  >({});
  const [filtersLoaded, setFiltersLoaded] = useState(false);
  const [selectedFilterValues, setSelectedFilterValues] = useState<
    Record<string, string>
  >({});

  // Merge global filter values with local chart filter values
  // Skip global filters if globalFilterInsensitive is true
  const {
    globalFilterValues,
    globalFilterConfigs,
    globalFilterOptions,
    globalFiltersLoading,
    refreshTrigger,
    isRefreshing,
  } = useDashboardStore();

  // Debug log to track refreshTrigger changes
  React.useEffect(() => {
    console.log(
      `[DynamicChartRenderer ${config.chartType}] refreshTrigger changed to: ${refreshTrigger}, isRefreshing: ${isRefreshing}`,
    );
  }, [refreshTrigger, isRefreshing, config.chartType]);
  const effectiveSelectedFilterValues = React.useMemo(
    () =>
      config.globalFilterInsensitive
        ? { ...selectedFilterValues }
        : { ...globalFilterValues, ...selectedFilterValues },
    [globalFilterValues, selectedFilterValues, config.globalFilterInsensitive],
  );
  const [recommendationsData, setRecommendationsData] = useState<any>(null);
  const [recommendationsLoading, setRecommendationsLoading] = useState(false);

  // Local cache for expanded data to prevent re-running same queries
  const expandedDataCache = useRef<Map<string, any>>(new Map());
  // Track whether background pre-fetch for ALL items (copilot) has been initiated
  const bgFetchInitiatedRef = useRef(false);

  // re-expanded rows fetch fresh data scoped to the new filter selection.
  // Only the Enhanced Forecasting Table (Weekly Planning Matrix) should write to the copilot store.
  // Other forecasting tables (shipment, on-water, recommendations) have different data structures.
  const tableTag = config.infoTag || config.forecastingTableConfig?.infoTag;
  const tableTitle = config.forecastingTableConfig?.title;
  const isMainForecastingTable = tableTag === "weekly-planning-matrix" || tableTitle === "Weekly Planning Matrix";
  // eslint-disable-next-line react-hooks/exhaustive-deps
  React.useEffect(() => {
    expandedDataCache.current.clear();
    bgFetchInitiatedRef.current = false;
    // Clear stale expanded data from copilot context on filter change
    // Only the main forecasting table should manage copilot store data
    if (isMainForecastingTable) {
      useCopilotDataStore.getState().setResponse("forecasting-expanded-data", {
        queryKey: ["forecasting-expanded-data"],
        data: {},
        endpoint: "forecasting-expanded-data",
        capturedAt: Date.now(),
      });
    }
  }, [JSON.stringify(effectiveSelectedFilterValues)]);

  // Individual filter loading states
  const [filterLoadingStates, setFilterLoadingStates] = useState<
    Record<string, boolean>
  >({});
  // Column filters for data tables
  const [columnFilters, setColumnFilters] = useState<
    Record<string, string | number | Array<string | number> | null>
  >({});
  // Pagination state for data tables
  const [dataTablePage, setDataTablePage] = useState(1);
  const [dataTablePageSize] = useState(10); // Fixed page size for data tables

  // Removed forceUpdate to prevent infinite loops
  const filterValuesRef = useRef<Record<string, string>>({});

  // Memoized function to group forecasting data by item number and collect suppliers
  const groupForecastingDataByItem = React.useMemo(() => {
    return (cubeData: any[], mainColumns: any[]) => {
      // Group data by customer_item_number
      const groupedByItem = new Map<string, any[]>();

      cubeData.forEach((row: any) => {
        // Find the customer_item_number key
        const itemNumberKey = Object.keys(row).find(
          (key) =>
            key.endsWith(".customer_item_number") ||
            key === "customer_item_number",
        );
        const itemNumber = itemNumberKey ? row[itemNumberKey] : null;

        if (itemNumber) {
          if (!groupedByItem.has(itemNumber)) {
            groupedByItem.set(itemNumber, []);
          }
          groupedByItem.get(itemNumber)!.push(row);
        }
      });

      // Transform grouped data into unique rows by item number
      return Array.from(groupedByItem.entries()).map(
        ([itemNumber, itemRows]) => {
          const mainData: any = {};
          const monthData: any = {};

          // Map Cube.js keys to column keys using the first row as base
          const firstRow = itemRows[0];
          mainColumns.forEach((column) => {
            // Try to find the corresponding Cube.js key
            const cubeKey = Object.keys(firstRow).find(
              (key) => key.endsWith(`.${column.key}`) || key === column.key,
            );

            if (cubeKey) {
              // Special handling for vendor column - collect all unique vendors with their MOQ
              if (column.key === "vendor") {
                // Collect all unique vendors for this item with MOQ
                const vendors = itemRows
                  .map((row) => {
                    // Find MOQ key in the row
                    const moqKey = Object.keys(row).find(
                      (key) => key.endsWith(".moq") || key === "moq",
                    );

                    return {
                      name: row[cubeKey],
                      vendor_id:
                        row[
                          Object.keys(row).find(
                            (key) =>
                              key.endsWith(".vendor_id") || key === "vendor_id",
                          ) || ""
                        ],
                      moq: moqKey ? row[moqKey] : null,
                    };
                  })
                  .filter(
                    (v, index, self) =>
                      v.name &&
                      self.findIndex((t) => t.name === v.name) === index,
                  );

                mainData[column.key] =
                  vendors.length > 0 ? vendors[0].name : null;
                mainData["vendors"] = vendors; // Store all vendors for dropdown with MOQ
                mainData["vendor_id"] =
                  vendors.length > 0 ? vendors[0].vendor_id : null;
                // Set initial MOQ from first vendor
                mainData["moq"] = vendors.length > 0 ? vendors[0].moq : null;
              } else {
                mainData[column.key] = firstRow[cubeKey];
              }
            } else {
              mainData[column.key] = null;
            }
          });

          return {
            mainData,
            monthData,
            weekData: {},
            weekNumbers: [],
            isExpanded: false,
            expandedData: [],
            isLoadingExpanded: false,
            rowId: itemNumber,
            metadata: {
              allSuppliers: mainData["vendors"] || [],
            },
          };
        },
      );
    };
  }, []); // Empty dependency array - pure transformation function

  // Handle filter value changes from lifecycle chart
  const handleFilterValueChange = (filterLabel: string, newValue: string) => {
    const isClearing = !newValue || newValue.toString().trim() === "";

    setSelectedFilterValues((prev) => {
      const newValues = {
        ...prev,
        [filterLabel]: newValue,
      };
      return newValues;
    });

    // Also update the ref for immediate access
    filterValuesRef.current[filterLabel] = newValue;

    // Check if this filter change affects any dependent filters
    if (config.chartType === "lifecycle" && config.lifecycleConfig?.filters) {
      const dependentFilters = config.lifecycleConfig.filters.filter(
        (f) => f.dependsOn?.filterLabel === filterLabel,
      );

      if (dependentFilters.length > 0) {
        // If the dependent filter was cleared, clear the dependent filter options and values
        if (isClearing) {
          dependentFilters.forEach((dependentFilter) => {
            setFilterOptions((prev) => ({
              ...prev,
              [dependentFilter.label]: [],
            }));
            // Also clear the dependent filter value
            setSelectedFilterValues((prev) => ({
              ...prev,
              [dependentFilter.label]: "",
            }));
            filterValuesRef.current[dependentFilter.label] = "";
            // Clear loading state for dependent filter
            setFilterLoadingStates((prev) => ({
              ...prev,
              [dependentFilter.label]: false,
            }));
          });
        } else {
          // If the dependent filter was set, load options for dependent filters
          dependentFilters.forEach(async (dependentFilter) => {
            if (dependentFilter.data?.[0]?.cubeQuery) {
              try {
                // Set loading state for this dependent filter
                setFilterLoadingStates((prev) => ({
                  ...prev,
                  [dependentFilter.label]: true,
                }));

                const result = await loadMoreFilterOptions(
                  dependentFilter.label,
                  1,
                  50,
                );
                setFilterOptions((prev) => ({
                  ...prev,
                  [dependentFilter.label]: result.options,
                }));

                // Clear loading state
                setFilterLoadingStates((prev) => ({
                  ...prev,
                  [dependentFilter.label]: false,
                }));
              } catch (error) {
                console.error(
                  `Failed to load options for dependent filter ${dependentFilter.label}:`,
                  error,
                );

                // Clear loading state on error
                setFilterLoadingStates((prev) => ({
                  ...prev,
                  [dependentFilter.label]: false,
                }));
              }
            }
          });
        }
      }
    }

    // For data tables, append the selected filter values as dimensions to the main table query
    if (
      config.chartType === "data-table" &&
      config.dataTableConfig &&
      config.filters
    ) {
      // Find the filter configuration for this filter label
      const filterConfig = config.filters.find(
        (f: any) => f.label === filterLabel,
      );

      if (filterConfig?.data?.[0]?.cubeQuery?.dimensions) {
        const newFilterValues = {
          ...selectedFilterValues,
          [filterLabel]: newValue,
        };
        setSelectedFilterValues(newFilterValues);

        // Also update the ref to ensure immediate access
        filterValuesRef.current = { ...newFilterValues };

        // Force a re-render by updating the state with a new reference
        // This ensures that the cubeQueryConfigs are regenerated and queries re-execute
        setTimeout(() => {
          setSelectedFilterValues((prev) => ({ ...prev }));
        }, 0);
      }
    }
  };

  // Lazy load filter options with pagination and search
  const loadMoreFilterOptions = React.useCallback(
    async (
      filterLabel: string,
      page: number,
      limit: number,
      searchTerm?: string,
    ) => {
      try {
        // Find the filter configuration - check both lifecycle and number chart filters
        const currentFilters =
          config.chartType === "lifecycle"
            ? config.lifecycleConfig?.filters
            : config.filters;

        const filter = currentFilters?.find((f) => f.label === filterLabel);
        if (!filter?.data?.[0]?.cubeQuery) {
          return {
            options: [],
            hasMore: false,
            total: 0,
          };
        }

        const cubeQuery = filter.data[0].cubeQuery;

        // Build search filters if search term is provided
        const searchFilters = [...(cubeQuery.filters || [])];

        // Apply dependency filters if this filter depends on another filter
        if (filter.dependsOn?.applyAsFilter) {
          const dependentFilterValue =
            filterValuesRef.current[filter.dependsOn.filterLabel];

          if (dependentFilterValue && dependentFilterValue.trim() !== "") {
            // Replace placeholder values in the filter with actual dependent filter values
            searchFilters.forEach((searchFilter) => {
              if (searchFilter.values && Array.isArray(searchFilter.values)) {
                searchFilter.values = searchFilter.values.map((value) => {
                  if (
                    typeof value === "string" &&
                    value.includes("{{customerPO}}")
                  ) {
                    const replacedValue = value.replace(
                      "{{customerPO}}",
                      dependentFilterValue,
                    );
                    return replacedValue;
                  }
                  return value;
                });
              }
            });
          }
        }

        if (searchTerm) {
          // Add search filter to the first dimension
          const dimension = cubeQuery.dimensions[0];
          if (dimension) {
            searchFilters.push({
              member: dimension,
              operator: "contains",
              values: [searchTerm],
            });
          }
        }

        // Execute the actual Cube.js query
        const cubeQueryObj: CubeQuery = {
          measures: cubeQuery.measures,
          dimensions: cubeQuery.dimensions,
          segments: [],
          filters: searchFilters,
          timeDimensions: cubeQuery.timeDimensions || [],
          order: cubeQuery.order || {},
          limit: limit,
          offset: (page - 1) * limit, // Calculate offset for pagination
        };

        const response = await executeCubeQuery(cubeQueryObj, "lifecycle");

        if (!response.data || response.data.length === 0) {
          return {
            options: [],
            hasMore: false,
            total: 0,
          };
        }

        // Extract options from the response
        const options = response.data
          .map((item) => ({
            label: String(item[cubeQuery.dimensions[0]] || ""),
            value: String(item[cubeQuery.dimensions[0]] || ""),
          }))
          .filter((option) => option.label && option.value);

        // Determine if there are more results
        const hasMore = response.data.length === limit;
        const total =
          response.total ||
          (hasMore
            ? page * limit + 1
            : (page - 1) * limit + response.data.length);

        return {
          options,
          hasMore,
          total,
        };
      } catch (error) {
        console.error(
          `Failed to load filter options for ${filterLabel}:`,
          error,
        );
        return {
          options: [],
          hasMore: false,
          total: 0,
        };
      }
    },
    [config.chartType, config.lifecycleConfig?.filters, config.filters],
  );

  // Update filter options when new data is loaded
  const handleFilterOptionsUpdate = React.useCallback(
    (
      filterLabel: string,
      newOptions: Array<{ label: string; value: string }>,
    ) => {
      setFilterOptions((prev) => {
        const updated = {
          ...prev,
          [filterLabel]: newOptions,
        };
        return updated;
      });
    },
    [],
  );

  // Load initial filter options for charts with filters
  const loadInitialFilterOptions = React.useCallback(async () => {
    if (
      (config.chartType === "lifecycle" && config.lifecycleConfig?.filters) ||
      (config.chartType === "number" && config.filters)
    ) {
      const initialOptions: Record<
        string,
        Array<{ label: string; value: string }>
      > = {};

      const currentFilters =
        config.chartType === "lifecycle"
          ? config.lifecycleConfig?.filters
          : config.filters;

      if (!currentFilters) return;

      // Only load independent filters initially (filters without dependencies)
      const independentFilters = currentFilters.filter(
        (filter) => !filter.dependsOn,
      );

      for (const filter of independentFilters) {
        if (filter.data?.[0]?.cubeQuery) {
          try {
            const result = await loadMoreFilterOptions(filter.label, 1, 50);
            initialOptions[filter.label] = result.options;
          } catch (error) {
            console.error(
              `Failed to load initial options for ${filter.label}:`,
              error,
            );
            initialOptions[filter.label] = [];
          }
        }
      }

      // Initialize dependent filters with empty options
      const dependentFilters = currentFilters.filter(
        (filter) => filter.dependsOn,
      );

      for (const filter of dependentFilters) {
        initialOptions[filter.label] = [];
      }

      setFilterOptions(initialOptions);
      setFiltersLoaded(true);
    }
  }, [
    config.chartType,
    config.lifecycleConfig?.filters,
    config.filters,
    loadMoreFilterOptions,
  ]);

  // Load initial filter options when component mounts
  React.useEffect(() => {
    if (config.chartType === "lifecycle" || config.chartType === "number") {
      loadInitialFilterOptions();
    }
  }, [config.chartType, loadInitialFilterOptions]);

  // Fetch recommendations data
  const fetchRecommendations = React.useCallback(async () => {
    if (!config.lifecycleConfig?.recommendations?.dataSource) return;

    const { dataSource } = config.lifecycleConfig.recommendations;

    if (dataSource.source === "cube" && dataSource.cubeQuery) {
      try {
        setRecommendationsLoading(true);

        // Apply filter values to the cube query
        const appliedFilters = [...(dataSource.cubeQuery.filters || [])];

        // Replace placeholders in filters with actual filter values
        const processedFilters = appliedFilters
          .map((filter: any) => {
            if (filter.values && Array.isArray(filter.values)) {
              const processedValues = filter.values.map((value: any) => {
                // Handle any filter placeholder dynamically
                if (
                  typeof value === "string" &&
                  value.startsWith("{{") &&
                  value.endsWith("}}")
                ) {
                  const filterKey = value.slice(2, -2); // Remove {{ and }}
                  // Map placeholder names to filter labels
                  const filterLabelMap: Record<string, string> = {
                    lotNumber: "Lot Number",
                    customerPO: "Customer PO",
                    sku: "SKU",
                  };
                  const mappedFilterLabel = filterLabelMap[filterKey];
                  const filterValue = mappedFilterLabel
                    ? filterValuesRef.current[mappedFilterLabel] ||
                      selectedFilterValues[mappedFilterLabel] ||
                      ""
                    : filterValuesRef.current[filterKey] ||
                      selectedFilterValues[filterKey] ||
                      "";

                  // Only return filter value if it's not empty
                  return filterValue && filterValue.toString().trim() !== ""
                    ? filterValue
                    : "";
                }
                return value;
              });

              // Filter out empty values and return null if all values are empty
              const nonEmptyValues = processedValues.filter(
                (value: any) =>
                  value !== "" && value !== null && value !== undefined,
              );

              if (nonEmptyValues.length === 0) {
                return null; // Mark this filter for removal
              }

              return { ...filter, values: nonEmptyValues };
            }
            return filter;
          })
          .filter(Boolean); // Remove null filters

        // Execute the cube query
        const cubeQueryObj = {
          measures: [],
          dimensions: dataSource.cubeQuery.dimensions,
          segments: [],
          filters: processedFilters,
          timeDimensions: dataSource.cubeQuery.timeDimensions || [],
          order: dataSource.cubeQuery.order || {},
          limit: dataSource.cubeQuery.limit || 5000,
        };

        const response = await executeCubeQuery(cubeQueryObj, "lifecycle");

        if (response.data && response.data.length > 0) {
          // Process the anomaly data
          const anomalyData = {
            anomalyCount: response.data.length,
            title: "AI Root Cause Analysis & Recommendations",
            anomalies: response.data,
            analysis: {
              title: "Production Process Analysis",
              improvement: "Potential yield improvement: +1.2%",
              issue: "Anomalies detected in production process",
              potentialCauses: response.data.map(
                (anomaly: any) =>
                  anomaly.ANOMALIES_DATA?.anomaly_root_cause ||
                  anomaly.anomaly_root_cause ||
                  "Root cause analysis pending",
              ),
              recommendations: response.data.map(
                (anomaly: any) =>
                  anomaly.ANOMALIES_DATA?.message ||
                  anomaly.message ||
                  "Review process parameters",
              ),
              followUp:
                "Review detailed anomaly reports for specific recommendations.",
            },
            processFlow: {
              title: "Process Flow Integrity Enhancement",
              riskReduction: "Risk reduction: 15% fewer quality issues",
            },
            timestamp: new Date().toISOString(),
          };

          setRecommendationsData(anomalyData);
        } else {
          // No anomalies found
          setRecommendationsData({
            anomalyCount: 0,
            title: "AI Insights & Recommendations",
            analysis: {
              title: "Production Process Analysis",
              improvement: "No anomalies detected",
              issue: "Process running within normal parameters",
              potentialCauses: [],
              recommendations: [
                "Continue monitoring process parameters",
                "Maintain current quality standards",
              ],
              followUp: "Regular monitoring recommended.",
            },
            processFlow: {
              title: "Process Flow Status",
              riskReduction: "Low risk profile maintained",
            },
            timestamp: new Date().toISOString(),
          });
        }
      } catch (error) {
        console.error("Failed to fetch recommendations:", error);
        setRecommendationsData(null);
      } finally {
        setRecommendationsLoading(false);
      }
    } else if (dataSource.source === "api") {
      try {
        setRecommendationsLoading(true);

        // Simulate API call for now (replace with actual API call)
        await new Promise((resolve) => setTimeout(resolve, 1000));

        // Mock data - replace with actual API response
        const mockData = {
          anomalyCount: 2,
          title: "AI Root Cause Analysis & Recommendations",
          analysis: {
            title: "Grading Process Yield Analysis",
            improvement: "Potential yield improvement: +1.2%",
            issue: "Weight loss exceeds normal range (-6.6% vs target -5.0%)",
            potentialCauses: [
              "Raw material may have had excessive defects, soft shell, or high moisture loss, but this is not explicitly recorded in the grading readings.",
              "There could have been a data entry error in either the received weight (too high) or the graded weight (too low).",
              "The lot may have included a high proportion of undersized or damaged shrimp, which are not reflected in the grading readings but would reduce net yield.",
              "Some product may have been rejected or lost before/after grading, but not properly logged.",
            ],
            recommendations: [
              "Investigate if there were any unrecorded rejections, spoilage, or wastage for this lot.",
              "Check if the GRN or grading weights were entered incorrectly.",
              "Review any physical or quality inspection records for this lot for additional clues.",
              "If this is a recurring issue, consider reviewing the supplier's raw material quality for this lot.",
              "Implement more granular tracking of reject rates and reasons during grading process.",
            ],
            followUp:
              "If you want to see defect/quality readings or compare with other lots, let me know!",
          },
          processFlow: {
            title: "Process Flow Integrity Enhancement",
            riskReduction: "Risk reduction: 15% fewer qual",
          },
          timestamp: new Date().toISOString(),
        };

        setRecommendationsData(mockData);
      } catch (error) {
        console.error("Failed to fetch recommendations:", error);
        setRecommendationsData(null);
      } finally {
        setRecommendationsLoading(false);
      }
    }
  }, [config.lifecycleConfig?.recommendations, selectedFilterValues]);

  // Extract filter queries first (for charts with filters)
  const filterQueryConfigs =
    (config.chartType === "lifecycle" && config.lifecycleConfig?.filters) ||
    (config.chartType === "number" && config.filters)
      ? (config.chartType === "lifecycle"
          ? config.lifecycleConfig?.filters
          : config.filters
        )
          ?.filter((filter) => filter.data && filter.data.length > 0)
          .flatMap((filter) => {
            return filter
              .data!.filter(
                (dataSource) =>
                  dataSource.source === "cube" && dataSource.cubeQuery,
              )
              .map((dataSource) => {
                const config = {
                  measures: dataSource.cubeQuery!.measures,
                  dimensions: dataSource.cubeQuery!.dimensions,
                  filters: dataSource.cubeQuery!.filters,
                  timeDimensions: dataSource.cubeQuery!.timeDimensions,
                  order: dataSource.cubeQuery!.order,
                  limit: dataSource.cubeQuery!.limit,
                  dataElement:
                    dataSource.cubeQuery!.dataElement ||
                    dataSource.cubeQuery!.dimensions[0], // Use dataElement if provided, otherwise first dimension
                  filterLabel: filter.label, // Store filter label for reference
                };
                return config;
              });
          })
      : [];

  // Extract main chart cube queries (excluding filter queries)
  const cubeQueryConfigs = React.useMemo(() => {
    // Handle data tables first
    if (config.chartType === "data-table" && config.dataTableConfig) {
      if (config.data && Array.isArray(config.data)) {
        // Find the main data source for the table
        const mainDataSource = config.data.find(
          (dataSource) => dataSource.source === "cube" && dataSource.cubeQuery,
        );

        if (mainDataSource) {
          // Apply column filters to the main data table query
          const baseFilters = mainDataSource.cubeQuery!.filters || [];
          const appliedFilters = [...baseFilters];

          // Apply global filters and filter panel values as additional filters for data tables
          Object.entries(effectiveSelectedFilterValues).forEach(
            ([filterLabel, filterValue]) => {
              // Get available options for this filter
              const availableOptions = globalFilterOptions[filterLabel] || [];

              // If filter value is empty or "All", use all available options
              // This ensures "All" means applying all available options, not leaving filters empty
              let filterValuesToApply: string[] = [];
              if (
                !filterValue ||
                filterValue.toString().trim() === "" ||
                filterValue.toLowerCase() === "all"
              ) {
                // When "All" is selected or filter is empty, apply all available options
                if (availableOptions.length > 0) {
                  filterValuesToApply = availableOptions.map(
                    (opt) => opt.value,
                  );
                } else {
                  // If no options available, skip this filter
                  return;
                }
              } else {
                // Use the selected specific value (handles JSON array strings e.g. "[\"walmart\"]")
                filterValuesToApply = parseMultiSelectValues(
                  filterValue as string,
                );
              }

              // First try to find in chart-specific filters
              let filterConfig = config.filters?.find(
                (f) => f.label === filterLabel,
              );

              // If not found, try global filters
              if (!filterConfig) {
                filterConfig = globalFilterConfigs.find(
                  (f) => f.label === filterLabel,
                );
              }

              const firstDimension = mainDataSource.cubeQuery!.dimensions[0];
              const cubeName = firstDimension
                ? firstDimension.split(".")[0]
                : mainDataSource.cubeQuery!.measures[0]?.split(".")[0] ||
                  "FARMER_RANK";
              const mainTableDimension = getFilterDimension(
                filterConfig,
                cubeName,
              );
              if (mainTableDimension) {
                const existingFilter = appliedFilters.find(
                  (f) => f.member === mainTableDimension,
                );
                if (!existingFilter) {
                  appliedFilters.push({
                    member: mainTableDimension,
                    operator: "equals",
                    values: filterValuesToApply,
                  });
                } else {
                  existingFilter.values = filterValuesToApply;
                }
              }
            },
          );

          // Add column filters as additional filters
          Object.entries(columnFilters).forEach(([columnKey, filterValue]) => {
            if (
              filterValue !== null &&
              filterValue !== undefined &&
              filterValue !== "" &&
              !(Array.isArray(filterValue) && filterValue.length === 0)
            ) {
              // Find the corresponding column to get the Cube.js dimension
              const column = config.dataTableConfig!.columns.find(
                (col) => col.key === columnKey,
              );

              if (column) {
                let cubeDimension: string;

                if (column.filterQuery?.cubeQuery?.dimensions?.[0]) {
                  // Use the dimension from the column's filter query configuration
                  const filterDimension =
                    column.filterQuery.cubeQuery.dimensions[0];

                  // Extract the field name from the filter dimension
                  const fieldName = filterDimension.split(".")[1];

                  // Get the cube name from the main query
                  const firstDimension =
                    mainDataSource.cubeQuery!.dimensions[0];
                  const cubeName = firstDimension
                    ? firstDimension.split(".")[0]
                    : mainDataSource.cubeQuery!.measures[0]?.split(".")[0] ||
                      "FARMER_RANK";

                  // Create the Cube.js dimension key using the correct field name
                  cubeDimension = `${cubeName}.${fieldName}`;
                } else {
                  // Fallback: use column key directly
                  const firstDimension =
                    mainDataSource.cubeQuery!.dimensions[0];
                  const cubeName = firstDimension
                    ? firstDimension.split(".")[0]
                    : mainDataSource.cubeQuery!.measures[0]?.split(".")[0] ||
                      "FARMER_RANK";

                  cubeDimension = `${cubeName}.${columnKey}`;
                }

                // Check if this filter already exists
                const existingFilter = appliedFilters.find(
                  (f) => f.member === cubeDimension,
                );

                if (existingFilter) {
                  // Update existing filter
                  if (Array.isArray(filterValue)) {
                    existingFilter.operator = "in";
                    existingFilter.values = filterValue.map((v) => String(v));
                  } else {
                    existingFilter.operator = "equals";
                    existingFilter.values = [String(filterValue)];
                  }
                } else {
                  // Add new filter
                  if (Array.isArray(filterValue)) {
                    appliedFilters.push({
                      member: cubeDimension,
                      operator: "in",
                      values: filterValue.map((v) => String(v)), // Convert to strings
                    });
                  } else {
                    appliedFilters.push({
                      member: cubeDimension,
                      operator: "equals",
                      values: [String(filterValue)], // Convert to string and wrap in array
                    });
                  }
                }
              }
            }
          });

          // Add filter dimensions to the main table query dimensions
          const appliedDimensions = [...mainDataSource.cubeQuery!.dimensions];

          if (config.filters) {
            const cubeNameForFilters =
              mainDataSource.cubeQuery!.measures[0]?.split(".")[0] ||
              "FARMER_RANK";
            config.filters.forEach((filterConfig) => {
              const filterDimensionKey = getFilterDimension(
                filterConfig,
                cubeNameForFilters,
              );
              if (
                filterDimensionKey &&
                !appliedDimensions.includes(filterDimensionKey)
              ) {
                appliedDimensions.push(filterDimensionKey);
              }
            });
          }

          // Get cube name from first dimension or measure
          const firstDimension = appliedDimensions[0];
          const cubeName = firstDimension
            ? firstDimension.split(".")[0]
            : mainDataSource.cubeQuery!.measures[0]?.split(".")[0] || "";

          // Create count query with total_records measure
          const countQueryConfig = {
            measures: [`${cubeName}.total_records`],
            dimensions: [],
            segments: [],
            filters: appliedFilters.filter((filter) => {
              // Validate filter values to ensure they're properly formatted
              if (!filter.values || !Array.isArray(filter.values)) {
                return false;
              }
              // Filter out empty values
              const validValues = filter.values.filter(
                (v: any) => v !== null && v !== undefined && v !== "",
              );
              if (validValues.length === 0) {
                return false;
              }
              // Update filter with valid values
              filter.values = validValues;
              return true;
            }),
            timeDimensions: mainDataSource.cubeQuery!.timeDimensions,
            order: {},
            dataElement: "count",
            // Add a unique identifier to force query re-execution when column filters change
            columnFiltersHash: JSON.stringify(columnFilters),
            // Add a unique identifier to force query re-execution when filter panel values change
            filterPanelHash: JSON.stringify(effectiveSelectedFilterValues),
          };

          // Create main data query with pagination
          const queryConfig = {
            measures: mainDataSource.cubeQuery!.measures,
            dimensions: appliedDimensions,
            segments: [],
            filters: appliedFilters.filter((filter) => {
              // Validate filter values to ensure they're properly formatted
              if (!filter.values || !Array.isArray(filter.values)) {
                console.warn("Invalid filter values:", filter);
                return false;
              }
              // Filter out empty values
              const validValues = filter.values.filter(
                (v: any) => v !== null && v !== undefined && v !== "",
              );
              if (validValues.length === 0) {
                console.warn("Filter has no valid values:", filter);
                return false;
              }
              // Update filter with valid values
              filter.values = validValues;
              return true;
            }),
            timeDimensions: mainDataSource.cubeQuery!.timeDimensions,
            order: mainDataSource.cubeQuery!.order,
            limit: dataTablePageSize,
            offset: (dataTablePage - 1) * dataTablePageSize,
            dataElement: mainDataSource.cubeQuery!.dataElement,
            // Add a unique identifier to force query re-execution when column filters change
            columnFiltersHash: JSON.stringify(columnFilters),
            // Add a unique identifier to force query re-execution when filter panel values change
            filterPanelHash: JSON.stringify(effectiveSelectedFilterValues),
            // Add pagination key to force re-execution when page changes
            _paginationKey: `${dataTablePage}-${dataTablePageSize}`,
          };

          return [countQueryConfig, queryConfig];
        }
      }
      return [];
    }

    if (config.data && Array.isArray(config.data)) {
      return config.data
        .filter(
          (dataSource) => dataSource.source === "cube" && dataSource.cubeQuery,
        )
        .map((dataSource) => {
          // Apply selected filter values to the query for number charts
          const baseFilters = dataSource.cubeQuery!.filters || [];
          const appliedFilters = [...baseFilters];

          // Add selected filter values as additional filters for number charts and data tables
          // Only apply filters when user has explicitly selected values
          if (
            config.chartType === "number" ||
            config.chartType === "data-table"
          ) {
            // First, remove any existing dynamic filters that might have been applied previously
            // This ensures that when a filter is cleared, it's properly removed
            const dynamicFilterDimensions = new Set<string>();

            // Include both chart-specific and global filters in dynamic filter dimensions tracking
            // Skip global filters if globalFilterInsensitive is true
            const allFilters = [
              ...(config.filters || []),
              ...(config.globalFilterInsensitive ? [] : globalFilterConfigs),
            ];

            allFilters.forEach((filterConfig) => {
              const cardCubeName =
                dataSource.cubeQuery!.measures[0].split(".")[0];
              const dim = getFilterDimension(filterConfig, cardCubeName);
              if (dim) dynamicFilterDimensions.add(dim);
            });

            // Remove any existing dynamic filters
            const filteredAppliedFilters = appliedFilters.filter(
              (filter) => !dynamicFilterDimensions.has(filter.member),
            );
            appliedFilters.length = 0;
            appliedFilters.push(...filteredAppliedFilters);

            // Now apply only the filters that have actual values
            Object.entries(effectiveSelectedFilterValues).forEach(
              ([filterLabel, filterValue]) => {
                // Get available options for this filter
                const availableOptions = globalFilterOptions[filterLabel] || [];

                // If filter value is empty or "all", use all available options
                // This ensures "All" means applying all available options, not leaving filters empty
                let filterValuesToApply: string[] = [];
                if (
                  !filterValue ||
                  filterValue.toString().trim() === "" ||
                  filterValue.toLowerCase() === "all"
                ) {
                  // When "All" is selected or filter is empty, apply all available options
                  if (availableOptions.length > 0) {
                    filterValuesToApply = availableOptions.map(
                      (opt) => opt.value,
                    );
                  } else {
                    // If no options available, skip this filter
                    return;
                  }
                } else {
                  // Use the selected specific value (handles JSON array strings e.g. "[\"walmart\"]")
                  filterValuesToApply = parseMultiSelectValues(
                    filterValue as string,
                  );
                }

                // First try to find in chart-specific filters
                let filterConfig = config.filters?.find(
                  (f) => f.label === filterLabel,
                );

                // If not found, try global filters
                if (!filterConfig) {
                  filterConfig = globalFilterConfigs.find(
                    (f) => f.label === filterLabel,
                  );
                }

                const cardCubeName =
                  dataSource.cubeQuery!.measures[0].split(".")[0];
                const cardDimension = getFilterDimension(
                  filterConfig,
                  cardCubeName,
                );
                if (cardDimension) {
                  const existingFilter = appliedFilters.find(
                    (f) => f.member === cardDimension,
                  );
                  if (!existingFilter) {
                    appliedFilters.push({
                      member: cardDimension,
                      operator: "equals",
                      values: filterValuesToApply,
                    });
                  } else {
                    existingFilter.values = filterValuesToApply;
                  }
                }
              },
            );

            // Replace placeholders in filters with actual filter values
            const processedFilters = appliedFilters
              .map((filter: any) => {
                if (filter.values && Array.isArray(filter.values)) {
                  const processedValues = filter.values.map((value: any) => {
                    // Handle any filter placeholder dynamically
                    if (
                      typeof value === "string" &&
                      value.startsWith("{{") &&
                      value.endsWith("}}")
                    ) {
                      const filterKey = value.slice(2, -2); // Remove {{ and }}
                      // Map placeholder names to filter labels
                      const filterLabelMap: Record<string, string> = {
                        productionUnit: "Production Unit",
                        productType: "Product Type",
                        sku: "SKU",
                      };
                      const mappedFilterLabel = filterLabelMap[filterKey];
                      const filterValue = mappedFilterLabel
                        ? filterValuesRef.current[mappedFilterLabel] ||
                          effectiveSelectedFilterValues[mappedFilterLabel] ||
                          ""
                        : filterValuesRef.current[filterKey] ||
                          effectiveSelectedFilterValues[filterKey] ||
                          "";

                      // Only return filter value if it's not empty
                      return filterValue && filterValue.toString().trim() !== ""
                        ? filterValue
                        : "";
                    }
                    return value;
                  });

                  // Filter out empty values and return null if all values are empty
                  const nonEmptyValues = processedValues.filter(
                    (value: any) =>
                      value !== "" && value !== null && value !== undefined,
                  );

                  if (nonEmptyValues.length === 0) {
                    return null; // Mark this filter for removal
                  }

                  return { ...filter, values: nonEmptyValues };
                }
                return filter;
              })
              .filter(Boolean); // Remove null filters

            appliedFilters.length = 0;
            appliedFilters.push(...processedFilters);
          }

          // For data tables, ensure filter dimensions are added to the main query dimensions
          if (config.chartType === "data-table" && config.filters) {
            const appliedDimensions = [...dataSource.cubeQuery!.dimensions];
            const cardCubeName =
              dataSource.cubeQuery!.measures[0].split(".")[0];

            config.filters.forEach((filterConfig) => {
              const cardDimension = getFilterDimension(
                filterConfig,
                cardCubeName,
              );
              if (cardDimension && !appliedDimensions.includes(cardDimension)) {
                appliedDimensions.push(cardDimension);
              }
            });

            return {
              measures: dataSource.cubeQuery!.measures,
              dimensions: appliedDimensions,
              filters: appliedFilters,
              timeDimensions: dataSource.cubeQuery!.timeDimensions,
              order: dataSource.cubeQuery!.order,
              limit: dataSource.cubeQuery!.limit,
              dataElement: dataSource.cubeQuery!.dataElement,
            };
          }

          return {
            measures: dataSource.cubeQuery!.measures,
            dimensions: dataSource.cubeQuery!.dimensions,
            filters: appliedFilters,
            timeDimensions: dataSource.cubeQuery!.timeDimensions,
            order: dataSource.cubeQuery!.order,
            limit: dataSource.cubeQuery!.limit,
            dataElement: dataSource.cubeQuery!.dataElement,
          };
        });
    } else if (config.chartType === "lifecycle" && config.lifecycleConfig) {
      return config.lifecycleConfig.cards
        .filter(
          (card) =>
            card.data && card.data.some((ds: any) => ds.source === "cube"),
        )
        .flatMap((card) => {
          return card
            .data!.filter((ds: any) => ds.source === "cube" && ds.cubeQuery)
            .map((ds: any) => {
              // Use the member values from the card query filters directly
              // Don't append additional filter queries - just use what's already defined
              const appliedFilters = [...(ds.cubeQuery!.filters || [])];

              // Replace placeholders in filters with actual filter values
              const processedFilters = appliedFilters
                .map((filter: any) => {
                  if (filter.values && Array.isArray(filter.values)) {
                    const processedValues = filter.values.map((value: any) => {
                      // Handle any filter placeholder dynamically
                      if (
                        typeof value === "string" &&
                        value.startsWith("{{") &&
                        value.endsWith("}}")
                      ) {
                        const filterKey = value.slice(2, -2); // Remove {{ and }}
                        // Map placeholder names to filter labels
                        const filterLabelMap: Record<string, string> = {
                          lotNumber: "Lot Number",
                          customerPO: "Customer PO",
                          sku: "SKU",
                        };
                        const mappedFilterLabel = filterLabelMap[filterKey];
                        const filterValue = mappedFilterLabel
                          ? filterValuesRef.current[mappedFilterLabel] ||
                            effectiveSelectedFilterValues[mappedFilterLabel] ||
                            ""
                          : filterValuesRef.current[filterKey] ||
                            effectiveSelectedFilterValues[filterKey] ||
                            "";

                        // Only return filter value if it's not empty
                        return filterValue &&
                          filterValue.toString().trim() !== ""
                          ? filterValue
                          : "";
                      }
                      return value;
                    });

                    // Filter out empty values and return null if all values are empty
                    const nonEmptyValues = processedValues.filter(
                      (value: any) =>
                        value !== "" && value !== null && value !== undefined,
                    );

                    if (nonEmptyValues.length === 0) {
                      return null; // Mark this filter for removal
                    }

                    return { ...filter, values: nonEmptyValues };
                  }
                  return filter;
                })
                .filter(Boolean); // Remove null filters

              // Apply global filters directly to lifecycle chart queries
              Object.entries(effectiveSelectedFilterValues).forEach(
                ([filterLabel, filterValue]) => {
                  // Only apply filter if user has explicitly selected a value
                  if (!filterValue || filterValue.toString().trim() === "") {
                    return; // Skip this filter - no selection made
                  }

                  // First try to find in chart-specific filters
                  let filterConfig = config.lifecycleConfig?.filters?.find(
                    (f) => f.label === filterLabel,
                  );

                  // If not found, try global filters
                  if (!filterConfig) {
                    filterConfig = globalFilterConfigs.find(
                      (f) => f.label === filterLabel,
                    );
                  }

                  const cardCubeName = ds.cubeQuery!.measures[0].split(".")[0];
                  const cardDimension = getFilterDimension(
                    filterConfig,
                    cardCubeName,
                  );
                  if (cardDimension) {
                    const existingFilter = processedFilters.find(
                      (f: any) => f.member === cardDimension,
                    );
                    if (!existingFilter) {
                      processedFilters.push({
                        member: cardDimension,
                        operator: "equals",
                        values: Array.isArray(filterValue)
                          ? filterValue
                          : [filterValue],
                      });
                    } else {
                      existingFilter.values = Array.isArray(filterValue)
                        ? filterValue
                        : [filterValue];
                    }
                  }
                },
              );

              const queryConfig = {
                measures: ds.cubeQuery!.measures,
                dimensions: ds.cubeQuery!.dimensions,
                filters: processedFilters,
                timeDimensions: ds.cubeQuery!.timeDimensions,
                order: ds.cubeQuery!.order,
                limit: ds.cubeQuery!.limit,
                dataElement: undefined, // Lifecycle cards don't use dataElement
              };

              return queryConfig;
            });
        });
    } else if (config.chartType === "data-table" && config.dataTableConfig) {
      // Handle data table cube queries - create a single consolidated query
      if (config.data && Array.isArray(config.data)) {
        // Type assertion to help TypeScript understand config.data is an array
        const dataSources = config.data as Array<{
          source: "cube" | "api" | "static";
          cubeQuery?: any;
        }>;

        // Find the main data source for the table
        const mainDataSource = dataSources.find(
          (dataSource) => dataSource.source === "cube" && dataSource.cubeQuery,
        );

        if (mainDataSource) {
          // Apply column filters to the main data table query
          const baseFilters = mainDataSource.cubeQuery!.filters || [];
          const appliedFilters = [...baseFilters];

          // Apply global filters and filter panel values as additional filters for data tables
          Object.entries(effectiveSelectedFilterValues).forEach(
            ([filterLabel, filterValue]) => {
              // Get available options for this filter
              const availableOptions = globalFilterOptions[filterLabel] || [];

              // If filter value is empty or "All", use all available options
              // This ensures "All" means applying all available options, not leaving filters empty
              let filterValuesToApply: string[] = [];
              if (
                !filterValue ||
                filterValue.toString().trim() === "" ||
                filterValue.toLowerCase() === "all"
              ) {
                // When "All" is selected or filter is empty, apply all available options
                if (availableOptions.length > 0) {
                  filterValuesToApply = availableOptions.map(
                    (opt) => opt.value,
                  );
                } else {
                  // If no options available, skip this filter
                  return;
                }
              } else {
                // Use the selected specific value (handles JSON array strings e.g. "[\"walmart\"]")
                filterValuesToApply = parseMultiSelectValues(
                  filterValue as string,
                );
              }

              // First try to find in chart-specific filters
              let filterConfig = config.filters?.find(
                (f) => f.label === filterLabel,
              );

              // If not found, try global filters
              if (!filterConfig) {
                filterConfig = globalFilterConfigs.find(
                  (f) => f.label === filterLabel,
                );
              }

              const firstDimension = mainDataSource.cubeQuery!.dimensions[0];
              const cubeName = firstDimension
                ? firstDimension.split(".")[0]
                : mainDataSource.cubeQuery!.measures[0]?.split(".")[0] ||
                  "FARMER_RANK";
              const mainTableDimension = getFilterDimension(
                filterConfig,
                cubeName,
              );
              if (mainTableDimension) {
                const existingFilter = appliedFilters.find(
                  (f) => f.member === mainTableDimension,
                );
                if (!existingFilter) {
                  appliedFilters.push({
                    member: mainTableDimension,
                    operator: "equals",
                    values: filterValuesToApply,
                  });
                } else {
                  existingFilter.values = filterValuesToApply;
                }
              }
            },
          );

          // Add column filters as additional filters
          Object.entries(columnFilters).forEach(([columnKey, filterValue]) => {
            if (
              filterValue !== null &&
              filterValue !== undefined &&
              filterValue !== "" &&
              !(Array.isArray(filterValue) && filterValue.length === 0)
            ) {
              // Find the corresponding column to get the Cube.js dimension
              const column = config.dataTableConfig!.columns.find(
                (col) => col.key === columnKey,
              );

              if (column) {
                let cubeDimension: string;

                if (column.filterQuery?.cubeQuery?.dimensions?.[0]) {
                  // Use the dimension from the column's filter query configuration
                  const filterDimension =
                    column.filterQuery.cubeQuery.dimensions[0];

                  // Extract the field name from the filter dimension
                  const fieldName = filterDimension.split(".")[1];

                  // Get the cube name from the main query
                  const firstDimension =
                    mainDataSource.cubeQuery!.dimensions[0];
                  const cubeName = firstDimension
                    ? firstDimension.split(".")[0]
                    : mainDataSource.cubeQuery!.measures[0]?.split(".")[0] ||
                      "FARMER_RANK";

                  // Create the Cube.js dimension key using the correct field name
                  cubeDimension = `${cubeName}.${fieldName}`;
                } else {
                  // Fallback: use column key directly
                  const firstDimension =
                    mainDataSource.cubeQuery!.dimensions[0];
                  const cubeName = firstDimension
                    ? firstDimension.split(".")[0]
                    : mainDataSource.cubeQuery!.measures[0]?.split(".")[0] ||
                      "FARMER_RANK";

                  cubeDimension = `${cubeName}.${columnKey}`;
                }

                // Check if this filter already exists
                const existingFilter = appliedFilters.find(
                  (f) => f.member === cubeDimension,
                );

                if (existingFilter) {
                  // Update existing filter
                  if (Array.isArray(filterValue)) {
                    existingFilter.operator = "in";
                    existingFilter.values = filterValue.map((v) => String(v));
                  } else {
                    existingFilter.operator = "equals";
                    existingFilter.values = [String(filterValue)];
                  }
                } else {
                  // Add new filter
                  if (Array.isArray(filterValue)) {
                    appliedFilters.push({
                      member: cubeDimension,
                      operator: "in",
                      values: filterValue.map((v) => String(v)), // Convert to strings
                    });
                  } else {
                    appliedFilters.push({
                      member: cubeDimension,
                      operator: "equals",
                      values: [String(filterValue)], // Convert to string and wrap in array
                    });
                  }
                }
              }
            }
          });

          // Add filter dimensions to the main table query dimensions
          const appliedDimensions = [...mainDataSource.cubeQuery!.dimensions];

          if (config.filters) {
            const cubeNameForFilters =
              mainDataSource.cubeQuery!.measures[0]?.split(".")[0] ||
              "FARMER_RANK";
            config.filters.forEach((filterConfig) => {
              const filterDimensionKey = getFilterDimension(
                filterConfig,
                cubeNameForFilters,
              );
              if (
                filterDimensionKey &&
                !appliedDimensions.includes(filterDimensionKey)
              ) {
                appliedDimensions.push(filterDimensionKey);
              }
            });
          }

          // Get cube name from first dimension or measure
          const firstDimension = appliedDimensions[0];
          const cubeName = firstDimension
            ? firstDimension.split(".")[0]
            : mainDataSource.cubeQuery!.measures[0]?.split(".")[0] || "";

          // Create count query with total_records measure
          const countQueryConfig = {
            measures: [`${cubeName}.total_records`],
            dimensions: [],
            segments: [],
            filters: appliedFilters.filter((filter) => {
              // Validate filter values to ensure they're properly formatted
              if (!filter.values || !Array.isArray(filter.values)) {
                return false;
              }
              // Filter out empty values
              const validValues = filter.values.filter(
                (v: any) => v !== null && v !== undefined && v !== "",
              );
              if (validValues.length === 0) {
                return false;
              }
              // Update filter with valid values
              filter.values = validValues;
              return true;
            }),
            timeDimensions: mainDataSource.cubeQuery!.timeDimensions,
            order: {},
            dataElement: "count",
            // Add a unique identifier to force query re-execution when column filters change
            columnFiltersHash: JSON.stringify(columnFilters),
            // Add a unique identifier to force query re-execution when filter panel values change
            filterPanelHash: JSON.stringify(effectiveSelectedFilterValues),
          };

          // Create main data query with pagination
          const queryConfig = {
            measures: mainDataSource.cubeQuery!.measures,
            dimensions: appliedDimensions,
            segments: [],
            filters: appliedFilters.filter((filter) => {
              // Validate filter values to ensure they're properly formatted
              if (!filter.values || !Array.isArray(filter.values)) {
                return false;
              }
              // Filter out empty values
              const validValues = filter.values.filter(
                (v: any) => v !== null && v !== undefined && v !== "",
              );
              if (validValues.length === 0) {
                return false;
              }
              // Update filter with valid values
              filter.values = validValues;
              return true;
            }),
            timeDimensions: mainDataSource.cubeQuery!.timeDimensions,
            order: mainDataSource.cubeQuery!.order,
            limit: dataTablePageSize,
            offset: (dataTablePage - 1) * dataTablePageSize,
            dataElement: mainDataSource.cubeQuery!.dataElement,
            // Add a unique identifier to force query re-execution when column filters change
            columnFiltersHash: JSON.stringify(columnFilters),
            // Add a unique identifier to force query re-execution when filter panel values change
            filterPanelHash: JSON.stringify(effectiveSelectedFilterValues),
            // Add pagination key to force re-execution when page changes
            _paginationKey: `${dataTablePage}-${dataTablePageSize}`,
          };
          return [countQueryConfig, queryConfig];
        }
      }
    }

    // Handle forecasting table case
    if (
      config.chartType === "forecasting-table" &&
      config.forecastingTableConfig
    ) {
      // Check if the forecasting table has queries configuration
      const forecastingConfig = config.forecastingTableConfig as any;

      const cubeQueries = [];

      // Apply global filters to mainDataQuery (like Unit filter in aqua-supply)
      if (forecastingConfig.queries?.mainDataQuery?.source === "cube") {
        const mainDataQuery = forecastingConfig.queries.mainDataQuery;
        if (mainDataQuery.cubeQuery) {
          const cq = mainDataQuery.cubeQuery;
          const cubeName =
            cq.dimensions?.[0]?.split(".")[0] ||
            cq.measures?.[0]?.split(".")[0] ||
            "WEEKWISE_CAL";
          console.log("mainDataQuery.cubeQuery", mainDataQuery.cubeQuery);
          const appliedFilters = applyGlobalFiltersToFilters(
            cq.filters || [],
            effectiveSelectedFilterValues,
            globalFilterConfigs,
            globalFilterOptions,
            cubeName,
          );
          cubeQueries.push({
            ...cq,
            filters: appliedFilters,
          });
        }
      }

      // NOTE: Do NOT add expandedDataQuery to initial queries!
      // The expanded data query should only be executed when a row is expanded,
      // not on initial page load. It contains placeholders like {{itemNumber}}
      // that need to be replaced with actual values from the clicked row.
      // The expandedDataQuery will be executed in handleRowExpand

      return cubeQueries;
    }

    return [];
  }, [
    config.data,
    config.chartType,
    config.lifecycleConfig,
    config.dataTableConfig,
    config.forecastingTableConfig,
    effectiveSelectedFilterValues, // Use merged values to trigger re-renders
    config.filters,
    columnFilters, // Add columnFilters dependency
    globalFilterValues, // Include globalFilterValues explicitly to trigger re-queries
    globalFilterConfigs, // Include globalFilterConfigs to trigger re-queries when configs change
    dataTablePage, // Add pagination state to trigger re-queries when page changes
    dataTablePageSize, // Add page size to trigger re-queries when page size changes
  ]);

  // Helper function to determine if a cube query should be enabled
  const shouldEnableCubeQuery = React.useCallback(
    (queryConfig: any) => {
      // Wait for global filters to complete before enabling queries
      // Skip this check if chart is globalFilterInsensitive
      if (!config.globalFilterInsensitive && globalFiltersLoading) {
        return false;
      }

      if (
        (config.chartType === "lifecycle" && config.lifecycleConfig?.filters) ||
        (config.chartType === "number" && config.filters)
      ) {
        // Check if filters are loaded and have options
        const currentFilters =
          config.chartType === "lifecycle"
            ? config.lifecycleConfig?.filters
            : config.filters;

        if (!currentFilters) return !!queryConfig;

        const filtersLoaded = Object.keys(filterOptions).length > 0;
        if (!filtersLoaded) {
          return false;
        }

        // Allow card queries to run even without filter selections
        // Only apply filters when user explicitly selects values

        // For number charts, also check if this is a card query (not a filter query)
        if (config.chartType === "number") {
          const isCardQuery =
            queryConfig?.measures && queryConfig.measures.length > 0;
          return isCardQuery; // Allow card queries regardless of filter selection
        }

        return !!queryConfig; // Allow all queries when filters are loaded
      }

      // For data tables, always enable queries and ensure they respond to column filter changes
      if (config.chartType === "data-table") {
        return !!queryConfig;
      }

      return !!queryConfig; // For charts without filters, allow immediate loading
    },
    [
      config.chartType,
      config.lifecycleConfig?.filters,
      config.filters,
      config.globalFilterInsensitive,
      filterOptions,
      globalFiltersLoading,
    ],
  );

  // Execute filter queries first (for charts with filters) - call hooks at top level
  // Use the new useFilterQueries hook for dynamic filter queries
  const filterQueryConfigsWithLabels =
    filterQueryConfigs?.map((config, index) => ({
      config,
      filterLabel: config?.filterLabel || `Filter ${index}`,
    })) || [];

  const { results: filterQueryResults } = useFilterQueries(
    filterQueryConfigsWithLabels,
    config.chartType,
    filterQueryConfigsWithLabels.length > 0,
    [
      config.chartType,
      config.lifecycleConfig?.filters,
      config.filters,
      refreshTrigger,
    ],
    undefined, // Use default retry config
    isRefreshing,
  );

  // Execute main chart Cube.js queries only after filters are loaded
  // Use the new useCubeQueries hook for dynamic cube queries
  const cubeQueryConfigsWithEnable = React.useMemo(() => {
    console.log(
      `[DynamicChartRenderer ${config.chartType}] Recalculating cubeQueryConfigsWithEnable due to refreshTrigger: ${refreshTrigger}`,
    );
    return cubeQueryConfigs.map((config) => {
      const shouldEnable = shouldEnableCubeQuery(config);
      return {
        config,
        shouldEnable,
      };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    cubeQueryConfigs,
    shouldEnableCubeQuery,
    effectiveSelectedFilterValues,
    refreshTrigger,
  ]);

  const {
    results: cubeQueryResults,
    allLoading: cubeQueriesLoading,
    allError: cubeQueriesError,
    allResponses: allResponses,
  } = useCubeQueries(
    cubeQueryConfigsWithEnable,
    config.chartType,
    [
      effectiveSelectedFilterValues,
      filtersLoaded,
      columnFilters, // Add columnFilters dependency to trigger re-queries
      globalFilterValues, // Include globalFilterValues explicitly to trigger re-queries
      globalFiltersLoading, // Include globalFiltersLoading to retrigger when filters complete
      // Add a more explicit dependency to ensure the hook detects changes
      JSON.stringify(columnFilters), // Stringify to ensure reference changes are detected
      // Add a more explicit dependency for filter panel values to ensure the hook detects changes
      JSON.stringify(effectiveSelectedFilterValues), // Stringify to ensure reference changes are detected
      // Add a more explicit dependency for the cubeQueryConfigs to ensure the hook detects changes
      JSON.stringify(cubeQueryConfigs), // Stringify to ensure reference changes are detected
      refreshTrigger, // Add refreshTrigger to trigger silent refresh
    ],
    undefined, // Use default retry config
    isRefreshing,
  );

  // Debug logging for hook dependencies

  // Reset filter state when chart type or config changes
  useEffect(() => {
    if (
      (config.chartType === "lifecycle" && config.lifecycleConfig?.filters) ||
      (config.chartType === "number" && config.filters)
    ) {
      setFilterOptions({});
      setFiltersLoaded(false);
      setSelectedFilterValues({});
    } else {
      // For charts without filters, mark filters as loaded immediately
      setFiltersLoaded(true);
    }
  }, [config.chartType, config.lifecycleConfig, config.filters]);

  // Fetch recommendations when lifecycle chart config changes or filter values change
  useEffect(() => {
    if (
      config.chartType === "lifecycle" &&
      config.lifecycleConfig?.recommendations
    ) {
      fetchRecommendations();
    }
  }, [
    config.chartType,
    config.lifecycleConfig?.recommendations,
    fetchRecommendations,
    selectedFilterValues, // Trigger when filter values change
  ]);

  // Process filter results when they change - simple approach
  useEffect(() => {
    if (filtersLoaded) {
      return;
    }

    if (
      (config.chartType === "lifecycle" && config.lifecycleConfig?.filters) ||
      (config.chartType === "number" && config.filters)
    ) {
      const newFilterOptions: Record<
        string,
        Array<{ label: string; value: string }>
      > = {};

      // Get the current filters for the chart type
      const currentFilters =
        config.chartType === "lifecycle"
          ? config.lifecycleConfig?.filters
          : config.filters;

      if (!currentFilters) return;

      // Process each filter query result
      filterQueryResults.forEach((result) => {
        if (!result || result.loading || result.error) {
          return; // Skip if null, still loading or has error
        }

        if (result.data && result.data.length > 0) {
          // Get the dimension from the filter configuration
          const filter = currentFilters.find(
            (f) => f.label === result.filterLabel,
          );

          if (filter?.data?.[0]?.cubeQuery?.dimensions?.[0]) {
            const dimensionKey = filter.data[0].cubeQuery.dimensions[0];

            // Extract unique values from the response data
            const uniqueValues = new Set<string>();
            const options: Array<{ label: string; value: string }> = [];

            result.data.forEach((row: any) => {
              const value = row[dimensionKey];
              if (value !== undefined && value !== null && value !== "") {
                const stringValue = String(value);
                if (!uniqueValues.has(stringValue)) {
                  uniqueValues.add(stringValue);
                  options.push({
                    label: stringValue,
                    value: stringValue,
                  });
                }
              }
            });

            if (options.length > 0) {
              newFilterOptions[result.filterLabel] = options.sort((a, b) =>
                a.value.localeCompare(b.value),
              );
            }
          }
        }
      });

      // If we have options for all filters, mark as loaded
      const expectedFilterCount = currentFilters.length;
      const successfulFilterCount = Object.keys(newFilterOptions).length;

      if (successfulFilterCount === expectedFilterCount) {
        // Don't set any default filter values - let user choose

        setFilterOptions(newFilterOptions);
        // Don't set selectedFilterValues - start with empty selection
        // setSelectedFilterValues({});

        // Don't update the ref - start with empty filter values
        // filterValuesRef.current = {};

        setFiltersLoaded(true);
      }
    }
  }, [
    filterQueryResults,
    config.chartType,
    config.lifecycleConfig?.filters,
    config.filters,
    filtersLoaded,
  ]);

  // Results are now combined from the hooks above
  // Include global filters loading state - don't show data until global filters are ready
  const isLoading =
    cubeQueriesLoading ||
    (!config.globalFilterInsensitive && globalFiltersLoading);
  const hasError = cubeQueriesError;

  // Use the first response for morphing (or combine them if needed)
  const primaryResponse = allResponses[0];

  // Effect for theme changes
  useEffect(() => {
    if (containerRef.current) {
      // Handle theme-specific styling if needed
      const container = containerRef.current;
      if (theme === "dark") {
        container.classList.add("dark");
      } else {
        container.classList.remove("dark");
      }
    }
  }, [theme]);

  const renderChart = () => {
    // If no responses available, show empty state (except for lifecycle charts, data tables, number charts, po-assignment, and forecasting-table which handle their own data)
    if (
      !primaryResponse &&
      config.chartType !== "lifecycle" &&
      config.chartType !== "data-table" &&
      config.chartType !== "number" &&
      config.chartType !== "po-assignment" &&
      config.chartType !== "forecasting-table"
    ) {
      return (
        <div className="flex items-center justify-center w-full h-full min-h-[200px] text-gray-500 bg-background  rounded-lg border border-gray-200 dark:border-gray-700">
          No data available
        </div>
      );
    }

    // For lifecycle charts, process data through DataMorphingLayer
    if (config.chartType === "lifecycle") {
      if (!config.lifecycleConfig) {
        return (
          <div className="flex items-center justify-center w-full h-full min-h-[200px] text-gray-500 bg-background  rounded-lg border border-gray-200 dark:border-gray-700">
            Missing lifecycle chart configuration
          </div>
        );
      }

      // Process lifecycle cards with their data sources
      const lifecycleConfig = config.lifecycleConfig!;
      const processedCards = lifecycleConfig.cards.map((cardConfig) => {
        const cardData: any = {
          id: cardConfig.id,
          title: cardConfig.title,
          values: {},
          metadata: {
            ...cardConfig.metadata,
            lotId: `Lot: ${lifecycleConfig.lotNumber || "Unknown"}`,
          },
        };

        // Process each data source for this card
        if (cardConfig.data) {
          for (const dataSource of cardConfig.data) {
            switch (dataSource.source) {
              case "cube":
                if (dataSource.cubeQuery) {
                  // Find corresponding cube query result
                  const cubeResult = cubeQueryResults.find((result, index) => {
                    const queryConfig = cubeQueryConfigs[index];
                    return (
                      queryConfig &&
                      queryConfig.measures.join(",") ===
                        dataSource.cubeQuery!.measures.join(",") &&
                      queryConfig.dimensions.join(",") ===
                        dataSource.cubeQuery!.dimensions.join(",")
                    );
                  });

                  if (
                    cubeResult &&
                    cubeResult?.data &&
                    cubeResult.data.length > 0
                  ) {
                    // Process cube data and extract measure names for labels
                    if (
                      cubeResult.response?.data &&
                      cubeResult.response.data.length > 0
                    ) {
                      const firstRecord = cubeResult.response.data[0];
                      const measures =
                        cubeResult.response.query?.measures || [];

                      // Convert measure names to human-readable labels using data-morphing layer
                      const baseMeasureLabels = processMeasureLabels(measures);

                      // Apply label overrides if available
                      const measureLabels: Record<string, string> = {};
                      const measureUnits: Record<string, string> = {};

                      measures.forEach((measure: string) => {
                        // Check if there's a label override for this measure
                        if (
                          cardConfig.labelOverrides &&
                          cardConfig.labelOverrides[measure]
                        ) {
                          measureLabels[measure] =
                            cardConfig.labelOverrides[measure];
                        } else {
                          // Use the processed label from data-morphing layer
                          measureLabels[measure] = baseMeasureLabels[measure];
                        }

                        // Check if there's a unit override for this measure
                        if (
                          cardConfig.unitOverrides &&
                          cardConfig.unitOverrides[measure]
                        ) {
                          measureUnits[measure] =
                            cardConfig.unitOverrides[measure];
                        } else {
                          // Try to extract unit from measure name or use default
                          const unit = extractUnitFromMeasure(measure);
                          measureUnits[measure] = unit;
                        }
                      });

                      // Extract values from the cube response (don't format here - lifecycle chart will handle formatting)
                      const values: Record<string, any> = {};
                      measures.forEach((measure: string) => {
                        if (firstRecord[measure] !== undefined) {
                          values[measure] = firstRecord[measure];
                        }
                      });

                      // Store the data with proper structure
                      cardData.values = values;
                      cardData.metadata = {
                        ...cardConfig.metadata, // Preserve original metadata including cardStyle
                        lotId: `Lot: ${lifecycleConfig.lotNumber || "Unknown"}`,
                        measureLabels, // Store the measure labels for display
                        measureUnits, // Store the measure units for display
                      };
                      cardData.anomalies = [];

                      // Set status from the data if available
                      if (firstRecord.status !== undefined) {
                        cardData.status = firstRecord.status;
                      }

                      // Calculate yield direction if yield value exists
                      const yieldMeasure = measures.find((m: string) =>
                        m.includes("yield"),
                      );
                      if (
                        yieldMeasure &&
                        typeof firstRecord[yieldMeasure] === "number"
                      ) {
                        const yieldValue = firstRecord[yieldMeasure];
                        cardData.yieldDirection =
                          yieldValue > 0
                            ? "up"
                            : yieldValue < 0
                              ? "down"
                              : "neutral";
                      }
                    }
                  }
                }
                break;

              case "api":
                if (dataSource.apiEndpoint) {
                  // Handle API calls (for future implementation)
                  // For now, skip API calls as they're not implemented
                  break;
                }
                break;

              case "static":
                if (dataSource.staticData) {
                  // Merge static data into the generic values structure
                  if (dataSource.staticData.weight && !cardData.values.value1) {
                    cardData.values.value1 = dataSource.staticData.weight;
                  }
                  if (
                    dataSource.staticData.yield !== undefined &&
                    !cardData.values.value2
                  ) {
                    cardData.values.value2 = dataSource.staticData.yield;
                  }
                  if (dataSource.staticData.status && !cardData.values.value4) {
                    cardData.values.value4 = dataSource.staticData.status;
                    cardData.status = dataSource.staticData.status;
                  }
                  if (
                    dataSource.staticData.lastUpdated &&
                    !cardData.metadata.lastUpdated
                  ) {
                    cardData.metadata.lastUpdated =
                      dataSource.staticData.lastUpdated;
                  }
                  if (dataSource.staticData.anomalies) {
                    cardData.anomalies = dataSource.staticData.anomalies;
                  }
                }
                break;
            }
          }
        }

        // Calculate yield direction
        const yieldValue = cardData.values.value2;
        if (yieldValue !== undefined) {
          cardData.yieldDirection =
            yieldValue > 0 ? "up" : yieldValue < 0 ? "down" : "neutral";
        }

        return cardData;
      });

      // Create processed config with morphed data and filter options

      const processedConfig = {
        ...config.lifecycleConfig,
        cards: processedCards,
        // Add filter options to the config so the component can use them
        filterOptions: filterOptions,
        // Add callback for filter value changes
        onFilterChange: handleFilterValueChange,

        // Add lazy loading callbacks
        onLoadMoreFilterOptions: loadMoreFilterOptions,
        onFilterOptionsUpdate: handleFilterOptionsUpdate,
        // Add recommendations data and loading state
        recommendationsData: recommendationsData,
        recommendationsLoading: recommendationsLoading,
        // Don't set default filter values - let user choose
        filters: config.lifecycleConfig?.filters?.map((filter) => ({
          ...filter,
          value: selectedFilterValues[filter.label] || "", // Start with empty value
        })),
        // Loading flags for skeletons
        filtersLoading: !filtersLoaded,
        cardsLoading: cubeQueriesLoading || !filtersLoaded,
        // Individual filter loading states
        filterLoadingStates: filterLoadingStates,
        // Pass infoTag for documentation panel
        infoTag: config.infoTag,
      };

      return (
        <LifecycleChart
          config={processedConfig}
          className={className}
          style={style}
        />
      );
    }

    // For number charts, process data through their own logic (similar to lifecycle charts)
    if (config.chartType === "number") {
      if (!config.numberConfig) {
        console.warn(
          "Number chart type specified but no numberConfig provided",
        );
        return (
          <div className="flex items-center justify-center w-full h-full min-h-[200px] text-gray-500 bg-background rounded-lg border border-gray-200 dark:border-gray-700">
            Missing number chart configuration
          </div>
        );
      }

      // Use morphed data from DataMorphingLayer as the base if we have a response
      let mainValue = 0; // Default value
      const descriptionValues: { [key: string]: any } = {};
      let dynamicTrendValue: number | undefined =
        config.numberConfig.trendValue;
      let dynamicTrendDirection: "up" | "down" | "neutral" | undefined =
        config.numberConfig.trendDirection;

      // If we have a primary response, try to morph it
      if (primaryResponse) {
        try {
          const morphedData = DataMorphingLayer.morphUnified(primaryResponse, {
            chartType: "number" as any,
            chartConfig: {
              fieldMappings: {
                value: {
                  measurePattern: /.*/,
                  unit: "",
                  displayName: "Value",
                },
              },
            },
          });
          mainValue = morphedData.data;
        } catch (error) {
          console.warn("Failed to morph number chart data:", error);
          // Continue with default values
        }
      }

      // Process each cube query result based on its dataElement
      cubeQueryResults.forEach((result, index) => {
        if (!result) return; // Skip if result is null

        const queryConfig = cubeQueryConfigs[index];
        if (queryConfig?.dataElement && result.data && result.data.length > 0) {
          try {
            // Use the morphed data from DataMorphingLayer, not raw cube data
            const morphedData = DataMorphingLayer.morphUnified(
              result.response,
              {
                chartType: "number" as any,
                chartConfig: {
                  fieldMappings: {
                    value: {
                      measurePattern: /.*/,
                      unit: "",
                      displayName: "Value",
                    },
                  },
                },
              },
            );
            const value = morphedData.data;

            switch (queryConfig.dataElement) {
              case "mainValue":
                mainValue = value;
                break;
              case "descriptionValue":
                // Extract placeholder key from description
                const placeholderKey = `value${index + 1}`;
                descriptionValues[placeholderKey] = value;
                break;
              case "trendValue":
                dynamicTrendValue = value;
                // Determine trend direction based on value
                if (typeof value === "number") {
                  dynamicTrendDirection =
                    value > 0 ? "up" : value < 0 ? "down" : "neutral";
                }
                break;
            }
          } catch (error) {
            console.warn(
              `Failed to process cube query result ${index}:`,
              error,
            );
            // Continue with other results
          }
        }
      });

      // Replace placeholders in description
      let processedSubtitle = config.numberConfig.subtitle;
      if (processedSubtitle && Object.keys(descriptionValues).length > 0) {
        Object.entries(descriptionValues).forEach(([key, value]) => {
          const placeholder = `{{${key}}}`;
          processedSubtitle = processedSubtitle?.replace(
            placeholder,
            String(value),
          );
        });
      }

      // Merge dynamic data with config
      const dynamicConfig = {
        ...config.numberConfig,
        subtitle: processedSubtitle,
        trendValue: dynamicTrendValue,
        trendDirection: dynamicTrendDirection,
        // Pass filter configuration to the number chart
        filters: config.filters,
        filterOptions: filterOptions,
        onFilterChange: handleFilterValueChange,
        onLoadMoreFilterOptions: loadMoreFilterOptions,
        onFilterOptionsUpdate: handleFilterOptionsUpdate,
        filtersLoading: false, // Don't show filter loading once filters are loaded
        // Individual filter loading states
        filterLoadingStates: filterLoadingStates,
        // Pass drilldown configuration
        drilldownConfig: config.drilldownConfig,
        // Pass tooltip configuration
        tooltip: config.tooltip || config.numberConfig?.tooltip,
        // Pass infoTag for documentation panel
        infoTag: config.infoTag,
      };

      // Check if any card queries are loading
      // For charts with filters, show data element-wise loading
      // For charts without filters, show entire component skeleton
      const cardQueriesLoading = cubeQueryResults.some((r) => r?.loading);
      const hasFilters = config.filters && config.filters.length > 0;

      // If no filters and queries are loading, show skeleton in parent component
      // If has filters, let the chart handle individual loading states
      if (!hasFilters && cardQueriesLoading) {
        return (
          <div className="w-full h-full min-h-[200px] bg-background rounded-lg">
            <div className="p-4">
              <div className="h-6 bg-muted rounded w-1/3 mb-4" />
              <div className="space-y-3">
                <div className="h-4 bg-muted rounded w-full" />
                <div className="h-4 bg-muted rounded w-5/6" />
                <div className="h-4 bg-muted rounded w-2/3" />
              </div>
            </div>
          </div>
        );
      }

      return (
        <DynamicNumberChart
          data={mainValue}
          config={dynamicConfig}
          onValueClick={config.onNumberChartClick}
          onDrilldown={onDrilldown}
          className={className}
          style={style}
          loading={hasFilters ? cardQueriesLoading : false}
          filterOptions={filterOptions}
          filterValues={selectedFilterValues}
          onFilterChange={handleFilterValueChange}
          onLoadMoreFilterOptions={loadMoreFilterOptions}
          onFilterOptionsUpdate={handleFilterOptionsUpdate}
        />
      );
    }

    // Handle data table case separately since it doesn't use morphedResult
    if (config.chartType === "data-table") {
      if (!config.dataTableConfig) {
        console.warn(
          "Data table type specified but no dataTableConfig provided",
        );
        return (
          <div className="flex items-center justify-center w-full h-full min-h-[200px] text-gray-500 bg-background rounded-lg border border-gray-200 dark:border-gray-700">
            Missing data table configuration
          </div>
        );
      }

      // For data tables, use the data from the config or Cube.js results
      let tableData = config.dataTableConfig.data || [];
      let totalCount = 0;

      // Extract count from first query result (count query) and data from second query result (data query)
      if (cubeQueryResults.length >= 2) {
        // First result is the count query
        const countResult = cubeQueryResults[0];
        if (countResult?.data && countResult.data.length > 0) {
          // Extract total_records from the count query result
          const countKey = Object.keys(countResult.data[0]).find((key) =>
            key.includes("total_records"),
          );
          if (countKey) {
            totalCount = parseInt(countResult.data[0][countKey] || "0", 10);
          }
        }

        // Second result is the data query
        const dataResult = cubeQueryResults[1];
        if (dataResult?.data && dataResult.data.length > 0) {
          // Transform Cube.js data to match expected column keys
          const cubeData = dataResult.data;
          tableData = cubeData.map((row: any) => {
            const transformedRow: any = {};

            // Map Cube.js keys (e.g., "FARMER_RANK.farmer") to column keys (e.g., "farmer")
            config.dataTableConfig!.columns.forEach((column) => {
              // Try to find the corresponding Cube.js key
              const cubeKey = Object.keys(row).find(
                (key) => key.endsWith(`.${column.key}`) || key === column.key,
              );

              if (cubeKey) {
                transformedRow[column.key] = row[cubeKey];
              } else {
                transformedRow[column.key] = null; // Set to null if key not found
              }
            });

            return transformedRow;
          });
        }
      } else if (
        cubeQueryResults.length > 0 &&
        cubeQueryResults[0]?.data &&
        cubeQueryResults[0].data.length > 0
      ) {
        // Fallback: if only one result, check if it's count or data
        const firstResult = cubeQueryResults[0];
        const firstKey = Object.keys(firstResult.data[0] || {})[0];
        if (firstKey && firstKey.includes("total_records")) {
          // This is a count query
          totalCount = parseInt(firstResult.data[0][firstKey] || "0", 10);
        } else {
          // This is a data query (legacy behavior)
          const cubeData = firstResult.data;
          tableData = cubeData.map((row: any) => {
            const transformedRow: any = {};

            config.dataTableConfig!.columns.forEach((column) => {
              const cubeKey = Object.keys(row).find(
                (key) => key.endsWith(`.${column.key}`) || key === column.key,
              );

              if (cubeKey) {
                transformedRow[column.key] = row[cubeKey];
              } else {
                transformedRow[column.key] = null;
              }
            });

            return transformedRow;
          });
        }
      } else if (Array.isArray(config.data) && config.data.length > 0) {
        // Use data from config (for drilldown dialogs)
        tableData = config.data;
        totalCount = config.data.length;
      } else if (config.dataTableConfig.data.length > 0) {
        // Use fallback data if Cube.js query fails
        tableData = config.dataTableConfig.data;
        totalCount = config.dataTableConfig.data.length;
      }

      // Server-side filtering is now handled in cubeQueryConfigs
      const filteredData = tableData;

      // Handle column filter queries
      const handleColumnFilterQuery = async (
        columnKey: string,
        page: number,
        limit: number,
        searchTerm?: string,
      ): Promise<{
        options: Array<{ label: string; value: string | number }>;
        hasMore: boolean;
        total?: number;
      }> => {
        try {
          // Find the column configuration
          const column = config.dataTableConfig!.columns.find(
            (col) => col.key === columnKey,
          );
          if (!column?.filterQuery) {
            return { options: [], hasMore: false, total: 0 };
          }

          // Execute the filter query
          if (
            column.filterQuery.source === "cube" &&
            column.filterQuery.cubeQuery
          ) {
            // Build search filters based on column type and search term
            const searchFilters: Array<{
              member: string;
              operator: string;
              values?: string[];
            }> = [];

            // Apply existing column filters to the filter query context
            // This ensures filter options reflect the current filtered data context
            Object.entries(columnFilters).forEach(
              ([filterColumnKey, filterValue]) => {
                if (
                  filterColumnKey !== columnKey && // Don't apply the current column's filter to itself
                  filterValue !== null &&
                  filterValue !== undefined &&
                  filterValue !== "" &&
                  !(Array.isArray(filterValue) && filterValue.length === 0)
                ) {
                  // Find the corresponding column to get the Cube.js dimension
                  const filterColumn = config.dataTableConfig!.columns.find(
                    (col) => col.key === filterColumnKey,
                  );

                  if (filterColumn && column.filterQuery?.cubeQuery) {
                    // Get the cube name from the first dimension or measure
                    const firstDimension =
                      column.filterQuery.cubeQuery.dimensions[0];
                    const cubeName = firstDimension
                      ? firstDimension.split(".")[0]
                      : "FARMER_RANK";

                    // Create the Cube.js dimension key
                    const cubeDimension = `${cubeName}.${filterColumnKey}`;

                    // Add the filter to the filter query context
                    searchFilters.push({
                      member: cubeDimension,
                      operator: Array.isArray(filterValue) ? "in" : "equals",
                      values: Array.isArray(filterValue)
                        ? filterValue.map((v) => String(v))
                        : [String(filterValue)],
                    });
                  }
                }
              },
            );

            if (searchTerm && searchTerm.trim() !== "") {
              const dimensionKey = column.filterQuery.cubeQuery.dimensions[0];

              // Determine the appropriate search operator based on the column type
              const columnType = column.type || "text";

              if (
                columnType === "number" ||
                columnType === "percentage" ||
                columnType === "rank"
              ) {
                // For numeric columns, only allow numeric search terms
                if (searchTerm.match(/^\d+$/)) {
                  // If search term is purely numeric, use equals for exact match
                  searchFilters.push({
                    member: dimensionKey,
                    operator: "equals",
                    values: [searchTerm],
                  });
                }
                // If search term is not numeric, don't add any filter (no results)
              } else {
                // For text columns (text, status, badge, date), use contains
                searchFilters.push({
                  member: dimensionKey,
                  operator: "contains",
                  values: [searchTerm],
                });
              }
            }
            const query: CubeQuery = {
              measures: column.filterQuery.cubeQuery.measures || [],
              dimensions: column.filterQuery.cubeQuery.dimensions || [],
              segments: [],
              filters: [
                ...(column.filterQuery.cubeQuery.filters || []),
                // Add global filters from the data source
                ...(config.data?.[0]?.cubeQuery?.filters || []),
                ...searchFilters,
              ].filter((filter) => {
                // Validate filter structure to prevent malformed queries
                return (
                  filter &&
                  filter.member &&
                  filter.operator &&
                  Array.isArray(filter.values) &&
                  filter.values.length > 0 &&
                  filter.values.every(
                    (v) => v !== null && v !== undefined && v !== "",
                  )
                );
              }),
              timeDimensions: column.filterQuery.cubeQuery.timeDimensions || [],
              order: column.filterQuery.cubeQuery.order || {},
              limit: limit, // Use the limit parameter for pagination
              offset: (page - 1) * limit, // Add offset for pagination
            };

            const result = await executeCubeQuery(query);

            if (result.data && result.data.length > 0) {
              const options = result.data.map((row: any) => {
                const dimensionKey =
                  column.filterQuery!.cubeQuery!.dimensions[0];
                const value = row[dimensionKey];
                return {
                  label: String(value),
                  value: value,
                };
              });

              // Server-side pagination is handled by the query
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
          }

          return { options: [], hasMore: false, total: 0 };
        } catch (error) {
          console.error(
            `Failed to execute column filter query for ${columnKey}:`,
            error,
          );
          return { options: [], hasMore: false, total: 0 };
        }
      };

      // Use static data if available, otherwise use Cube.js data
      const tableConfig: DataTableConfig = {
        ...config.dataTableConfig,
        columns: config.dataTableConfig.columns,
        data: filteredData,
        loading:
          cubeQueryResults.length > 0 &&
          (cubeQueryResults[0]?.loading || cubeQueryResults[1]?.loading),
        error: hasError ? "One or more queries failed" : null,
        onLoadMoreFilterOptions: handleColumnFilterQuery,
        columnFilters,
        onColumnFilterChange: (
          filters: Record<
            string,
            string | number | Array<string | number> | null
          >,
        ) => {
          // Update column filters state - this will trigger useCubeQueries to re-run
          setColumnFilters(filters);
          // Reset to page 1 when filters change
          setDataTablePage(1);
        },
        cubeQueryConfigs,
        // Pass infoTag for documentation panel
        infoTag: config.infoTag,
        // Add server-side pagination configuration
        pagination: {
          enabled: true,
          pageSize: dataTablePageSize,
          pageSizeOptions: [10, 25, 50, 100],
        },
      };

      return (
        <DataTable
          config={tableConfig}
          className={className}
          style={style}
          dataSources={config.data || []}
          // Pass pagination props for server-side pagination
          serverSidePaginationEnabled={true}
          totalCount={totalCount}
          currentPage={dataTablePage}
          pageSize={dataTablePageSize}
          onPageChange={(page: number) => {
            setDataTablePage(page);
          }}
          cubeQueryConfigs={cubeQueryConfigs}
        />
      );
    }

    // Handle PO Assignment case
    if (config.chartType === "po-assignment") {
      if (!config.poAssignmentConfig) {
        console.warn(
          "PO Assignment type specified but no poAssignmentConfig provided",
        );
        return (
          <div className="flex items-center justify-center w-full h-full min-h-[200px] text-gray-500 bg-background rounded-lg border border-gray-200 dark:border-gray-700">
            Missing PO Assignment configuration
          </div>
        );
      }

      return (
        <POAssignment
          config={config.poAssignmentConfig}
          className={className}
          style={style}
        />
      );
    }

    // Handle Forecasting Table case
    if (config.chartType === "forecasting-table") {
      if (!config.forecastingTableConfig) {
        console.warn(
          "Forecasting table type specified but no forecastingTableConfig provided",
        );
        return (
          <div className="flex items-center justify-center w-full h-full min-h-[200px] text-gray-500 bg-background rounded-lg border border-gray-200 dark:border-gray-700">
            Missing Forecasting Table configuration
          </div>
        );
      }

      // Process cube query results for forecasting table
      let processedData = config.forecastingTableConfig.data || [];
      let expandedData: any[] = [];

      // Process main data query (first result)
      if (
        cubeQueryResults.length > 0 &&
        cubeQueryResults[0]?.data &&
        cubeQueryResults[0].data.length > 0
      ) {
        // Transform Cube.js data to match expected column keys
        const cubeData = cubeQueryResults[0].data;

        // Check if we need to pivot the data (if week dimension is present)
        const hasWeekDimension = cubeData.some(
          (row: any) => row["WEEKWISE_CAL.wm_yr_wk_nbr"] || row["wm_yr_wk_nbr"],
        );

        if (hasWeekDimension) {
          // PIVOT MODE: Group by main columns and spread weeks as columns
          // Group data by the main column (e.g., item_type)
          const groupedData = new Map<string, any[]>();

          cubeData.forEach((row: any) => {
            // Extract the grouping key (first main column value)
            const firstMainColumn =
              config.forecastingTableConfig!.mainColumns[0];
            const groupKey = Object.keys(row).find(
              (key) =>
                key.endsWith(`.${firstMainColumn.key}`) ||
                key === firstMainColumn.key,
            );
            const groupValue = groupKey ? row[groupKey] : null;

            if (groupValue) {
              if (!groupedData.has(groupValue)) {
                groupedData.set(groupValue, []);
              }
              groupedData.get(groupValue)!.push(row);
            }
          });

          // Transform grouped data into rows
          processedData = Array.from(groupedData.entries()).map(
            ([groupValue, groupRows]) => {
              const mainData: any = {};
              const monthData: any = {};

              // Set the main column value
              config.forecastingTableConfig!.mainColumns.forEach(
                (column, idx) => {
                  if (idx === 0) {
                    mainData[column.key] = groupValue;
                  } else {
                    // For other columns, try to get from first row in group
                    const cubeKey = Object.keys(groupRows[0]).find(
                      (key) =>
                        key.endsWith(`.${column.key}`) || key === column.key,
                    );
                    mainData[column.key] = cubeKey
                      ? groupRows[0][cubeKey]
                      : null;
                  }
                },
              );

              // Create expandedData with all week rows for this group
              const expandedData = groupRows.map((weekRow: any) => {
                const weekNumber =
                  weekRow["WEEKWISE_CAL.wm_yr_wk_nbr"] ||
                  weekRow["wm_yr_wk_nbr"];

                // Check for different measure types
                const weeklyReceiptsMeasure =
                  weekRow[
                    "WEEKWISE_CAL.total_container_weekly_receipts_measure"
                  ];
                const onWaterMeasure =
                  weekRow[
                    "WEEKWISE_CAL.total_container_on_water_receipts_measure"
                  ];
                const incomingRecommendationMeasure =
                  weekRow[
                    "WEEKWISE_CAL.total_container_incoming_recommendation_measure"
                  ];

                const result: any = {
                  "WEEKWISE_CAL.wm_yr_wk_nbr": weekNumber,
                };

                // Add weekly receipts measure if present
                if (weeklyReceiptsMeasure !== undefined) {
                  result[
                    "WEEKWISE_CAL.total_container_weekly_receipts_measure"
                  ] = weeklyReceiptsMeasure;
                  result["WEEKWISE_CAL.total_container_weekly_receipts"] =
                    weeklyReceiptsMeasure;
                }

                // Add on-water measure if present
                if (onWaterMeasure !== undefined) {
                  result[
                    "WEEKWISE_CAL.total_container_on_water_receipts_measure"
                  ] = onWaterMeasure;
                  result["WEEKWISE_CAL.total_container_on_water_receipts"] =
                    onWaterMeasure;
                }

                // Add incoming recommendation measure if present
                if (incomingRecommendationMeasure !== undefined) {
                  result[
                    "WEEKWISE_CAL.total_container_incoming_recommendation_measure"
                  ] = incomingRecommendationMeasure;
                  result[
                    "WEEKWISE_CAL.total_container_incoming_recommendation"
                  ] = incomingRecommendationMeasure;
                }

                return result;
              });

              const transformedRow = {
                mainData,
                monthData,
                weekData: {}, // Empty for now
                weekNumbers: [],
                isExpanded: false,
                expandedData, // Pre-populate with week data
                isLoadingExpanded: false,
                rowId: groupValue,
                metadata: {},
              };

              return transformedRow;
            },
          );
        } else {
          // NORMAL MODE: Group by item number and collect suppliers
          processedData = groupForecastingDataByItem(
            cubeData,
            config.forecastingTableConfig!.mainColumns,
          );
        }
      } else if (
        config.forecastingTableConfig.data &&
        config.forecastingTableConfig.data.length > 0
      ) {
        // Use fallback data if Cube.js query fails
        processedData = config.forecastingTableConfig.data;
      }

      // Process expanded data query (second result if available)
      if (
        cubeQueryResults.length > 1 &&
        cubeQueryResults[1]?.data &&
        cubeQueryResults[1].data.length > 0
      ) {
        expandedData = cubeQueryResults[1].data;

        // Extract unique week numbers for dynamic columns
        const weekNumbers = [
          ...new Set(
            expandedData.map((row: any) => row["WEEKWISE_CAL.wm_yr_wk_nbr"]),
          ),
        ].sort();

        // Update the processed data with expanded data for each main row
        processedData = processedData.map((row: any) => {
          const itemNumber = row.mainData.customer_item_number;
          const vendorId = row.mainData.vendor_id;

          // Filter by both item number and vendor_id (if vendor_id is available)
          const itemExpandedData = expandedData.filter((expRow: any) => {
            const matchesItem =
              expRow["WEEKWISE_CAL.wm_item_nbr"] === itemNumber;
            const matchesVendor =
              !vendorId || expRow["WEEKWISE_CAL.vendor_id"] === vendorId;
            return matchesItem && matchesVendor;
          });

          // Create week data mapping
          const weekData: any = {};
          itemExpandedData.forEach((expRow: any) => {
            const weekNumber = expRow["WEEKWISE_CAL.wm_yr_wk_nbr"];
            weekData[weekNumber] = {
              forecast: expRow["WEEKWISE_CAL.forecast"],
              open_order_quantity: expRow["WEEKWISE_CAL.open_order_quantity"],
              whi_quantity: expRow["WEEKWISE_CAL.whi_quantity"],
              weekly_receipts: expRow["WEEKWISE_CAL.weekly_receipts"],
              on_water_receipts: expRow["WEEKWISE_CAL.on_water_receipts"],
              net_quantity: expRow["WEEKWISE_CAL.net_quantity"],
              wos: expRow["WEEKWISE_CAL.wos"],
              wos_status: expRow["WEEKWISE_CAL.wos_status"],
              total_container_on_water_receipts:
                expRow["WEEKWISE_CAL.total_container_on_water_receipts"],
              total_container_weekly_receipts:
                expRow["WEEKWISE_CAL.total_container_weekly_receipts"],
              incoming_recommendation:
                expRow["WEEKWISE_CAL.incoming_recommendation"],
              total_container_incoming_recommendation:
                expRow["WEEKWISE_CAL.total_container_incoming_recommendation"],
            };
          });

          // Transform expanded data to match main column keys for display
          const transformedExpandedData = itemExpandedData.map(
            (expRow: any) => {
              const transformedRow: any = {};

              // Map Cube.js keys to main column keys
              config.forecastingTableConfig!.mainColumns.forEach((column) => {
                // Try to find the corresponding Cube.js key
                const cubeKey = Object.keys(expRow).find(
                  (key) => key.endsWith(`.${column.key}`) || key === column.key,
                );

                if (cubeKey) {
                  transformedRow[column.key] = expRow[cubeKey];
                } else {
                  // For week-specific data, use the week number as the value
                  if (column.key === "wm_yr_wk_nbr") {
                    transformedRow[column.key] =
                      expRow["WEEKWISE_CAL.wm_yr_wk_nbr"];
                  } else {
                    transformedRow[column.key] = null;
                  }
                }
              });

              // Add week-specific data for the WeekDataCell component
              transformedRow.forecast = expRow["WEEKWISE_CAL.forecast"];
              transformedRow.open_order_quantity =
                expRow["WEEKWISE_CAL.open_order_quantity"];
              transformedRow.whi_quantity = expRow["WEEKWISE_CAL.whi_quantity"];
              transformedRow.weekly_receipts =
                expRow["WEEKWISE_CAL.weekly_receipts"];
              transformedRow.on_water_receipts =
                expRow["WEEKWISE_CAL.on_water_receipts"];
              transformedRow.net_quantity = expRow["WEEKWISE_CAL.net_quantity"];
              transformedRow.wos = expRow["WEEKWISE_CAL.wos"];
              transformedRow.wos_status = expRow["WEEKWISE_CAL.wos_status"];
              transformedRow.total_container_on_water_receipts =
                expRow["WEEKWISE_CAL.total_container_on_water_receipts"];
              transformedRow.total_container_weekly_receipts =
                expRow["WEEKWISE_CAL.total_container_weekly_receipts"];
              transformedRow.incoming_recommendation =
                expRow["WEEKWISE_CAL.incoming_recommendation"];
              transformedRow.total_container_incoming_recommendation =
                expRow["WEEKWISE_CAL.total_container_incoming_recommendation"];

              return transformedRow;
            },
          );

          const updatedRow = {
            ...row,
            expandedData: transformedExpandedData,
            weekData: weekData,
            weekNumbers: weekNumbers,
          };

          return updatedRow;
        });
      }

      // Extract item number from a row
      const extractItemNumber = (row: any): number | null => {
        const rawItemNumber =
          row.mainData?.customer_item_number ||
          row.mainData?.sku ||
          row.mainData?.itemNumber ||
          row.mainData?.wm_item_nbr ||
          row.mainData?.item_nbr ||
          row.itemNumber ||
          row.wm_item_nbr;

        if (!rawItemNumber) {
          return null;
        }

        // Convert item number to integer as required by the API
        let itemNumber: number;

        if (typeof rawItemNumber === "number") {
          itemNumber = Math.floor(rawItemNumber);
        } else if (typeof rawItemNumber === "string") {
          const cleanNumber = rawItemNumber.replace(/[^\d-]/g, "");
          itemNumber = parseInt(cleanNumber, 10);
        } else {
          itemNumber = parseInt(String(rawItemNumber), 10);
        }

        if (isNaN(itemNumber) || itemNumber <= 0) {
          return null;
        }

        return itemNumber;
      };

      // Execute expanded data query for a specific item number
      const fetchExpandedDataForItem = async (
        itemNumber: number,
        vendorId?: string,
        bypassCache: boolean = false,
      ) => {
        const expandedDataQuery =
          config.forecastingTableConfig?.queries?.expandedDataQuery;

        if (!expandedDataQuery || expandedDataQuery.source !== "cube") {
          return null;
        }

        try {
          // Create a dynamic query by replacing the placeholder with the actual item number
          const baseFilters =
            expandedDataQuery.cubeQuery?.filters?.map((filter: any) => {
              if (filter.member === "WEEKWISE_CAL.wm_item_nbr") {
                return { ...filter, values: [itemNumber] };
              }
              return filter;
            }) || [];

          // Apply global filters (demand_source_id etc.) like Unit filter in aqua-supply
          const appliedFilters = applyGlobalFiltersToFilters(
            baseFilters,
            effectiveSelectedFilterValues,
            globalFilterConfigs,
            globalFilterOptions,
            "WEEKWISE_CAL",
          );
          console.log(
            "appliedFilters",
            appliedFilters,
            baseFilters,
            effectiveSelectedFilterValues,
            globalFilterConfigs,
            globalFilterOptions,
          ); // Build the final query object
          const finalQuery: any = {
            measures: expandedDataQuery.cubeQuery?.measures || [],
            dimensions: expandedDataQuery.cubeQuery?.dimensions || [],
            segments: [],
            filters: appliedFilters,
            timeDimensions: expandedDataQuery.cubeQuery?.timeDimensions || [],
            order: expandedDataQuery.cubeQuery?.order || {},
            limit: expandedDataQuery.cubeQuery?.limit,
          };

          // Add vendor_id as context if provided
          if (vendorId) {
            finalQuery.context = {
              vendor_id: vendorId,
            };
          }

          // Execute the cube query with caching enabled (unless bypassing)
          const queryResponse = await executeCubeQuery(
            finalQuery,
            "forecastingTable",
            !bypassCache, // Enable caching unless bypassing
          );

          // Process the response data
          if (queryResponse.data && queryResponse.data.length > 0) {
            const processedExpandedData = queryResponse.data.map(
              (item: any) => {
                const weekNumber = item["WEEKWISE_CAL.wm_yr_wk_nbr"];

                return {
                  // Keep WEEKWISE_CAL prefix for compatibility
                  "WEEKWISE_CAL.wm_item_nbr": item["WEEKWISE_CAL.wm_item_nbr"],
                  "WEEKWISE_CAL.wm_yr_wk_nbr": weekNumber,
                  "WEEKWISE_CAL.forecast": item["WEEKWISE_CAL.forecast"],
                  "WEEKWISE_CAL.open_order_quantity":
                    item["WEEKWISE_CAL.open_order_quantity"],
                  "WEEKWISE_CAL.whi_quantity":
                    item["WEEKWISE_CAL.whi_quantity"],
                  "WEEKWISE_CAL.weekly_receipts":
                    item["WEEKWISE_CAL.weekly_receipts"],
                  "WEEKWISE_CAL.on_water_receipts":
                    item["WEEKWISE_CAL.on_water_receipts"],
                  "WEEKWISE_CAL.on_hold_quantity":
                    item["WEEKWISE_CAL.on_hold_quantity"],
                  "WEEKWISE_CAL.vendor_id": item["WEEKWISE_CAL.vendor_id"],
                  "WEEKWISE_CAL.total_container_on_water_receipts":
                    item["WEEKWISE_CAL.total_container_on_water_receipts"],
                  "WEEKWISE_CAL.total_container_weekly_receipts":
                    item["WEEKWISE_CAL.total_container_weekly_receipts"],
                  "WEEKWISE_CAL.incoming_recommendation":
                    item["WEEKWISE_CAL.incoming_recommendation"],
                  "WEEKWISE_CAL.total_container_incoming_recommendation":
                    item[
                      "WEEKWISE_CAL.total_container_incoming_recommendation"
                    ],
                  "WEEKWISE_CAL.net_quantity":
                    item["WEEKWISE_CAL.net_quantity"],
                  "WEEKWISE_CAL.wos": item["WEEKWISE_CAL.wos"],
                  "WEEKWISE_CAL.wos_status": item["WEEKWISE_CAL.wos_status"],
                  // Also add without prefix for backward compatibility
                  wm_item_nbr: item["WEEKWISE_CAL.wm_item_nbr"],
                  wm_yr_wk_nbr: weekNumber,
                  forecast: item["WEEKWISE_CAL.forecast"],
                  open_order_quantity: item["WEEKWISE_CAL.open_order_quantity"],
                  whi_quantity: item["WEEKWISE_CAL.whi_quantity"],
                  weekly_receipts: item["WEEKWISE_CAL.weekly_receipts"],
                  on_water_receipts: item["WEEKWISE_CAL.on_water_receipts"],
                  on_hold_quantity: item["WEEKWISE_CAL.on_hold_quantity"],
                  vendor_id: item["WEEKWISE_CAL.vendor_id"],
                  total_container_on_water_receipts:
                    item["WEEKWISE_CAL.total_container_on_water_receipts"],
                  total_container_weekly_receipts:
                    item["WEEKWISE_CAL.total_container_weekly_receipts"],
                  incoming_recommendation:
                    item["WEEKWISE_CAL.incoming_recommendation"],
                  total_container_incoming_recommendation:
                    item[
                      "WEEKWISE_CAL.total_container_incoming_recommendation"
                    ],
                  net_quantity: item["WEEKWISE_CAL.net_quantity"],
                  wos: item["WEEKWISE_CAL.wos"],
                  wos_status: item["WEEKWISE_CAL.wos_status"],
                };
              },
            );

            return processedExpandedData;
          }

          return null;
        } catch (error) {
          console.error(
            "Error fetching expanded data for item:",
            itemNumber,
            error,
          );
          return null;
        }
      };

      // Handle row expansion - execute dynamic query for the specific row
      const handleRowExpand = async (row: any, index: number) => {
        // If expanded data already exists, don't re-fetch
        if (row.expandedData && row.expandedData.length > 0) {
          return;
        }

        const itemNumber = extractItemNumber(row);
        if (!itemNumber) {
          console.error("No item number found for row:", row, index);
          return;
        }

        // Get vendor_id from the row if available
        const vendorId = row.mainData?.vendor_id;

        // Create cache key for this item+vendor combination
        const cacheKey = `${itemNumber}-${vendorId || "default"}`;

        // Check local cache first
        if (expandedDataCache.current.has(cacheKey)) {
          const cachedData = expandedDataCache.current.get(cacheKey);
          row.expandedData = cachedData;
          return;
        }

        // Get the expanded data query configuration
        const expandedDataQuery =
          config.forecastingTableConfig?.queries?.expandedDataQuery;

        if (!expandedDataQuery || expandedDataQuery.source !== "cube") {
          console.error("No valid expanded data query configuration found");
          return;
        }

        try {
          const expandedData = await fetchExpandedDataForItem(
            itemNumber,
            vendorId,
          );

          if (expandedData) {
            // Cache the result
            expandedDataCache.current.set(cacheKey, expandedData);

            // Store the expanded data in the row object
            row.expandedData = expandedData;

            // Push to copilot store so AI can see this item's detail data
            // Only the main forecasting table should manage copilot store data
            if (isMainForecastingTable) {
              const allExpandedData: Record<string, any> = {};
              expandedDataCache.current.forEach((data, key) => {
                allExpandedData[key] = data;
              });
              useCopilotDataStore.getState().setResponse(
                "forecasting-expanded-data",
                {
                  queryKey: ["forecasting-expanded-data"],
                  data: allExpandedData,
                  endpoint: "forecasting-expanded-data",
                  capturedAt: Date.now(),
                },
              );
            }
          }
        } catch (error) {
          console.error("Error executing expanded data query:", error);
        }
      };

      // Handle visible rows change - pre-fetch expanded data for current page
      const handleVisibleRowsChange = async (visibleRows: any[]) => {
        // Fetch expanded data for all visible rows in parallel
        const fetchPromises = visibleRows.map(async (row: any) => {
          // Skip if already has expanded data
          if (row.expandedData && row.expandedData.length > 0) {
            return null;
          }

          const itemNumber = extractItemNumber(row);
          if (!itemNumber) {
            return null;
          }

          // Set loading flag on row
          row.isLoadingExpanded = true;

          // Get vendor_id from the row if available
          const vendorId = row.mainData?.vendor_id;

          // Create cache key for this item+vendor combination
          const cacheKey = `${itemNumber}-${vendorId || "default"}`;

          // Check local cache first
          if (expandedDataCache.current.has(cacheKey)) {
            const cachedData = expandedDataCache.current.get(cacheKey);
            row.expandedData = cachedData;
            return { itemNumber, vendorId, data: cachedData };
          }

          // Set loading flag on row
          row.isLoadingExpanded = true;

          const expandedData = await fetchExpandedDataForItem(
            itemNumber,
            vendorId,
          );

          if (expandedData) {
            // Cache the result
            expandedDataCache.current.set(cacheKey, expandedData);

            // Update the row with expanded data
            row.expandedData = expandedData;
            row.isLoadingExpanded = false;
            return { itemNumber, vendorId, data: expandedData };
          }

          row.isLoadingExpanded = false;
          return null;
        });

        // Wait for all queries to complete
        await Promise.all(fetchPromises);

        // Push pre-fetched expanded data to the copilot store so the AI
        // assistant can answer questions about collapsed/minimized rows too.
        // Only the main forecasting table should manage copilot store data
        if (isMainForecastingTable) {
          const allExpandedData: Record<string, any> = {};
          expandedDataCache.current.forEach((data, key) => {
            allExpandedData[key] = data;
          });
          if (Object.keys(allExpandedData).length > 0) {
            useCopilotDataStore.getState().setResponse(
              "forecasting-expanded-data",
              {
                queryKey: ["forecasting-expanded-data"],
                data: allExpandedData,
                endpoint: "forecasting-expanded-data",
                capturedAt: Date.now(),
              },
            );
          }
        }

        // Background pre-fetch ALL items (across all pages) so the copilot
        // can answer questions about any SKU, not just the current page.
        if (!bgFetchInitiatedRef.current && processedData.length > 0) {
          bgFetchInitiatedRef.current = true;
          const allItems = processedData
            .map((row: any) => ({
              itemNumber: extractItemNumber(row),
              vendorId: row.mainData?.vendor_id,
            }))
            .filter((item: any) => item.itemNumber);

          const uncachedItems = allItems.filter((item: any) => {
            const cacheKey = `${item.itemNumber}-${item.vendorId || "default"}`;
            return !expandedDataCache.current.has(cacheKey);
          });

          if (uncachedItems.length > 0) {
            // Fire-and-forget background fetch in batches of 5
            (async () => {
              for (let i = 0; i < uncachedItems.length; i += 5) {
                const batch = uncachedItems.slice(i, i + 5);
                await Promise.all(
                  batch.map(async (item: any) => {
                    try {
                      const data = await fetchExpandedDataForItem(
                        item.itemNumber,
                        item.vendorId,
                      );
                      if (data) {
                        const cacheKey = `${item.itemNumber}-${item.vendorId || "default"}`;
                        expandedDataCache.current.set(cacheKey, data);
                      }
                    } catch {
                      // Silently skip failed items
                    }
                  }),
                );
              }
              // Update the copilot store with all fetched data
              // Only the main forecasting table should manage copilot store data
              if (isMainForecastingTable) {
                const bgExpandedData: Record<string, any> = {};
                expandedDataCache.current.forEach((data, key) => {
                  bgExpandedData[key] = data;
                });
                if (Object.keys(bgExpandedData).length > 0) {
                  useCopilotDataStore.getState().setResponse(
                    "forecasting-expanded-data",
                    {
                      queryKey: ["forecasting-expanded-data"],
                      data: bgExpandedData,
                      endpoint: "forecasting-expanded-data",
                      capturedAt: Date.now(),
                    },
                  );
                }
              }
            })();
          }
        }
      };

      // Week columns generation removed - weeks section is no longer displayed

      // Handler for supplier change - re-fetch expanded data for the row
      const handleSupplierChange = async (
        row: any,
        index: number,
        supplier: { name: string; vendor_id: string; moq?: number },
      ) => {
        // Store the old vendor_id before updating
        const oldVendorId = row.mainData?.vendor_id;

        // Update the row data with new supplier info including MOQ
        row.mainData.vendor = supplier.name;
        row.mainData.vendor_id = supplier.vendor_id;
        if (supplier.moq !== undefined) {
          row.mainData.moq = supplier.moq;
        }

        // Get item number before clearing cache
        const itemNumber = extractItemNumber(row);

        // Clear cache entries for this item (both old and new vendor)
        if (itemNumber) {
          const oldCacheKey = `${itemNumber}-${oldVendorId || "default"}`;
          const newCacheKey = `${itemNumber}-${supplier.vendor_id}`;

          expandedDataCache.current.delete(oldCacheKey);
          expandedDataCache.current.delete(newCacheKey);

          // Also clear any cache entries that start with this item number to be extra sure
          for (const key of expandedDataCache.current.keys()) {
            if (key.startsWith(`${itemNumber}-`)) {
              expandedDataCache.current.delete(key);
            }
          }
        }

        // Clear expanded data to force re-fetch (use undefined instead of empty array)
        row.expandedData = undefined;

        // Set loading flag
        row.isLoadingExpanded = true;

        // Directly fetch the expanded data with the new vendor_id
        // Don't use handleRowExpand as it has its own cache check logic
        if (itemNumber) {
          const newVendorId = supplier.vendor_id;

          const expandedData = await fetchExpandedDataForItem(
            itemNumber,
            newVendorId,
            true, // Bypass cache for supplier changes
          );

          if (expandedData) {
            // Cache the new data with the new vendor context
            const newCacheKey = `${itemNumber}-${newVendorId}`;
            expandedDataCache.current.set(newCacheKey, expandedData);

            // Update the row with new expanded data
            row.expandedData = expandedData;
          }
        }

        // Clear loading flag
        row.isLoadingExpanded = false;
      };

      // Use the forecasting table config with processed data and default pagination
      const processedConfig: ForecastingTableConfig = {
        ...config.forecastingTableConfig,
        infoTag: config.infoTag || config.forecastingTableConfig?.infoTag, // Pass infoTag from config
        data: processedData,
        expandedData: expandedData, // Add expanded data to config
        weekColumns: [], // No week columns - weeks section removed
        loading: cubeQueriesLoading,
        error: cubeQueriesError ? String(cubeQueriesError) : null,
        onRowExpand: handleRowExpand, // Add the row expand handler
        onVisibleRowsChange: handleVisibleRowsChange, // Pre-fetch data for visible rows
        onSupplierChange: handleSupplierChange, // Add the supplier change handler
        pagination: config.forecastingTableConfig?.pagination || {
          enabled: true,
          pageSize: 10,
          pageSizeOptions: [10, 25, 50, 100, 500, 1000],
        },
      };

      // Push main table data (summary rows) to copilot store
      // Only the Enhanced Forecasting Table (weekly-planning-matrix) has full SKU data;
      // other forecasting tables (shipment, on-water, recommendations) have different
      // data structures and would overwrite the copilot store with incompatible data.
      const tableInfoTag = config.infoTag || config.forecastingTableConfig?.infoTag;
      if (processedData.length > 0 && tableInfoTag === "weekly-planning-matrix") {
        const summaryRows = processedData.map((row: any) => ({
          itemNumber: row.mainData?.customer_item_number || row.title,
          sku: row.mainData?.sku,
          itemName: row.mainData?.item_name,
          type: row.mainData?.item_type,
          moq: row.mainData?.moq,
          vendor: row.mainData?.vendor,
          vendorId: row.mainData?.vendor_id,
        }));
        console.log("[CopilotStore] Setting forecasting-main-data with", summaryRows.length, "items from", tableInfoTag);
        useCopilotDataStore.getState().setResponse(
          "forecasting-main-data",
          {
            queryKey: ["forecasting-main-data"],
            data: summaryRows,
            endpoint: "forecasting-main-data",
            capturedAt: Date.now(),
          },
        );
      }

      // Push matrix table data (shipment, on-water, recommendations) to copilot store
      // These are small datasets (~4 item types × 15 weeks) that help the copilot
      // answer questions like "what are Fish shipments in week 10?"
      const matrixTitle = config.forecastingTableConfig?.title || "";
      const matrixTitleToKey: Record<string, string> = {
        "Weekly Shipment Matrix": "matrix-weekly-shipment",
        "On Water Container Matrix": "matrix-on-water",
        "Total Container (Recommendations)": "matrix-recommendations",
      };
      const matrixStoreKey = matrixTitleToKey[matrixTitle];
      if (processedData.length > 0 && matrixStoreKey) {
        const compactMatrix = processedData.map((row: any) => {
          const itemType = row.mainData?.item_type || row.title || row.rowId;
          const weeks = (row.expandedData || []).map((w: any) => ({
            wk: w.wm_yr_wk_nbr ?? w["WEEKWISE_CAL.wm_yr_wk_nbr"],
            v: w.total_container_weekly_receipts_measure
              ?? w["WEEKWISE_CAL.total_container_weekly_receipts_measure"]
              ?? w.total_container_on_water_receipts_measure
              ?? w["WEEKWISE_CAL.total_container_on_water_receipts_measure"]
              ?? w.total_container_incoming_recommendation_measure
              ?? w["WEEKWISE_CAL.total_container_incoming_recommendation_measure"]
              ?? w.value
              ?? null,
          }));
          return { t: itemType, weeks };
        });
        console.log("[CopilotStore] Setting", matrixStoreKey, "with", compactMatrix.length, "item types");
        useCopilotDataStore.getState().setResponse(matrixStoreKey, {
          queryKey: [matrixStoreKey],
          data: compactMatrix,
          endpoint: matrixStoreKey,
          capturedAt: Date.now(),
        });
      }

      return (
        <ForecastingTable
          config={processedConfig}
          className={className}
          style={style}
          onDrilldown={onDrilldown}
        />
      );
    }
  };

  // Show error state if any Cube.js query failed (this should rarely happen now due to mock fallback)
  // Skip error state for data tables if they have fallback data
  if (hasError && config.chartType !== "data-table") {
    return (
      <div
        ref={containerRef}
        className="w-full h-full flex items-center justify-center"
        // style={{
        //   backgroundColor:
        //     theme === "dark" ? "hsl(var(--background))" : "#ffffff",
        //   ...style,
        // }}
      >
        <div className="text-sm text-gray-500">
          <div className="mb-2">Unable to load data</div>
        </div>
      </div>
    );
  }

  // Show skeleton loader if global filters are loading (unless chart is globalFilterInsensitive)
  // This prevents showing unfiltered data before filters are applied
  if (!config.globalFilterInsensitive && globalFiltersLoading) {
    return (
      <div
        ref={containerRef}
        className="w-full h-full flex-1 flex flex-col"
        // style={{
        //   backgroundColor:
        //     theme === "dark" ? "hsl(var(--background))" : "#ffffff",
        //   ...style,
        // }}
      >
        <div className="w-full h-full min-h-[200px] bg-background rounded-lg">
          <div className="p-4">
            <div className="h-6 bg-muted rounded w-1/3 mb-4" />
            <div className="space-y-3">
              <div className="h-4 bg-muted rounded w-full" />
              <div className="h-4 bg-muted rounded w-5/6" />
              <div className="h-4 bg-muted rounded w-2/3" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Show loading state for charts with filters when filters are not yet populated
  if (
    (config.chartType === "lifecycle" && config.lifecycleConfig?.filters) ||
    (config.chartType === "number" && config.filters)
  ) {
    // Check if we have filter options available for independent filters
    const hasFilterOptions = Object.keys(filterOptions).length > 0;

    // Only show main skeleton if we don't have ANY filter options yet
    // This means the initial independent filters haven't loaded
    // Once we have some filter options, let the chart handle individual loading states
    if (!hasFilterOptions) {
      return (
        <div
          ref={containerRef}
          className="w-full h-full flex-1 flex flex-col"
          // style={{
          //   backgroundColor:
          //     theme === "dark" ? "hsl(var(--background))" : "#ffffff",
          //   ...style,
          // }}
        >
          <div className="w-full h-full min-h-[200px] bg-background rounded-lg">
            <div className="p-4">
              <div className="h-6 bg-muted rounded w-1/3 mb-4" />
              <div className="space-y-3">
                <div className="h-4 bg-muted rounded w-full" />
                <div className="h-4 bg-muted rounded w-5/6" />
                <div className="h-4 bg-muted rounded w-2/3" />
              </div>
            </div>
          </div>
        </div>
      );
    }

    // Once we have filter options, don't show main skeleton
    // Let the chart handle individual filter loading states
  }

  // Show main skeleton while any queries are loading
  // For charts with filters, data-tables, and po-assignment, let them handle their own loading states
  // For charts without filters, show the main skeleton
  if (isLoading) {
    // Check if this chart has filters or is a data-table or po-assignment
    const hasFilters =
      (config.chartType === "lifecycle" && config.lifecycleConfig?.filters) ||
      (config.chartType === "number" && config.filters);
    const isDataTable = config.chartType === "data-table";
    const isPOAssignment = config.chartType === "po-assignment";

    // If chart has filters, is a data-table, or is po-assignment, don't show main skeleton - let chart handle loading
    if (hasFilters || isDataTable || isPOAssignment) {
      // Continue to renderChart() which will handle data element-wise loading
    } else {
      // For charts without filters, show the main skeleton
      return (
        <div
          ref={containerRef}
          className="w-full h-full flex-1 flex flex-col"
          // style={{
          //   backgroundColor:
          //     theme === "dark" ? "hsl(var(--background))" : "#ffffff",
          //   ...style,
          // }}
        >
          <div className="w-full h-full min-h-[200px] bg-background rounded-lg">
            <div className="p-4">
              <div className="h-6 bg-muted rounded w-1/3 mb-4" />
              <div className="space-y-3">
                <div className="h-4 bg-muted rounded w-full" />
                <div className="h-4 bg-muted rounded w-5/6" />
                <div className="h-4 bg-muted rounded w-2/3" />
              </div>
            </div>
          </div>
        </div>
      );
    }
  }

  return (
    <div
      ref={containerRef}
      className="w-full h-full flex-1 flex flex-col"
      // style={{
      //   backgroundColor:
      //     theme === "dark" ? "hsl(var(--background))" : "#ffffff",
      //   ...style,
      // }}
    >
      {renderChart()}
    </div>
  );
};

export default DynamicChartRenderer;
