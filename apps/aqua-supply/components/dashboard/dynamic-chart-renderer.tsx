import {
  DataTable,
  type DataTableConfig,
} from "@workspace/ui/components/dashboard/charts/data-table";
import {
  DynamicNumberChart,
  type NumberChartConfig,
} from "@workspace/ui/components/dashboard/charts/dynamic-number-chart";
import type { ForecastingTableConfig } from "@workspace/ui/components/dashboard/charts/forecasting-table";
import ForecastingTable from "@workspace/ui/components/dashboard/charts/forecasting-table";
import {
  POAssignment,
  type POAssignmentConfig,
} from "@workspace/ui/components/dashboard/charts/po-assignment";
import { useTheme } from "next-themes";
import React, { useEffect, useRef, useState } from "react";
import { LifecycleChart } from "./charts/lifecycle-chart";

import { FilterConfig } from "@workspace/ui/components/filter-panel";
import { useDashboardStore } from "@workspace/ui/context/dashboard-context";
import {
  useCubeQueries,
  useFilterQueries,
} from "@workspace/ui/hooks/data-fetching/useCubeQuery";
import { CubeQuery, executeCubeQuery } from "@workspace/ui/lib/api/cubeApi";
import {
  DataMorphingLayer,
  extractUnitFromMeasure,
  processMeasureLabels,
} from "@workspace/ui/lib/data-morphing-layer";
import { getDateRangeFromTimePeriod } from "@workspace/ui/utils/time-filter-utils";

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
    searchTerm?: string
  ) => Promise<{
    options: Array<{ label: string; value: string }>;
    hasMore: boolean;
    total?: number;
  }>;
  // Callback to update filter options (for lazy loading)
  onFilterOptionsUpdate?: (
    filterLabel: string,
    options: Array<{ label: string; value: string }>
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
        dateFilter?: string;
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
  // Tooltip configuration
  tooltip?: {
    enabled?: boolean;
    message: string;
    side?: "top" | "right" | "bottom" | "left";
  };
  globalFilterInsensitive?: boolean; // If true, this chart will not adhere to global filters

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
    dateFilter?: string; // Optional field name to apply global time filter (e.g., "CUBE.date_field")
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
      dataUnit?: string;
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
    searchTerm?: string
  ) => Promise<{
    options: Array<{ label: string; value: string }>;
    hasMore: boolean;
    total?: number;
  }>;
  // Callback to update filter options (for lazy loading)
  onFilterOptionsUpdate?: (
    filterLabel: string,
    options: Array<{ label: string; value: string }>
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
  globalTimePeriod?: string;
  lifecycleFilters?: Record<string, string>; // Filters from parent lifecycle chart
}

export const DynamicChartRenderer: React.FC<DynamicChartRendererProps> = ({
  config,
  className,
  style,
  onDrilldown,
  globalTimePeriod,
  lifecycleFilters,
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
  console.log("globalFilterValues", globalFilterValues, globalFilterOptions);

  const effectiveSelectedFilterValues = React.useMemo(
    () =>
      config.globalFilterInsensitive
        ? { ...selectedFilterValues }
        : { ...globalFilterValues, ...selectedFilterValues },
    [globalFilterValues, selectedFilterValues, config.globalFilterInsensitive]
  );
  const [recommendationsData, setRecommendationsData] = useState<any>(null);
  const [recommendationsLoading, setRecommendationsLoading] = useState(false);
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
  // Sort state for data tables
  const [dataTableSort, setDataTableSort] = useState<{
    column: string;
    direction: "asc" | "desc";
  } | null>(null);

  // Removed forceUpdate to prevent infinite loops
  const filterValuesRef = useRef<Record<string, string>>({});

  // Debounce filter changes to prevent excessive API calls
  const debouncedFilterChange = React.useRef<NodeJS.Timeout | null>(null);

  // Handle filter value changes from lifecycle chart
  const handleFilterValueChange = (filterLabel: string, newValue: string) => {
    const isClearing = !newValue || newValue.toString().trim() === "";

    // Clear existing timeout
    if (debouncedFilterChange.current) {
      clearTimeout(debouncedFilterChange.current);
    }

    // Update ref immediately for immediate access
    filterValuesRef.current[filterLabel] = newValue;

    // For clearing/resetting filters, update state immediately to ensure cube queries are updated
    // For setting filters, debounce to prevent rapid API calls
    if (isClearing) {
      // Update state immediately when clearing to ensure filters are removed from cube queries
      setSelectedFilterValues((prev) => {
        const newValues = {
          ...prev,
          [filterLabel]: newValue,
        };
        return newValues;
      });
    } else {
      // Debounce the state update to prevent rapid API calls when setting filters
      debouncedFilterChange.current = setTimeout(() => {
        setSelectedFilterValues((prev) => {
          const newValues = {
            ...prev,
            [filterLabel]: newValue,
          };
          return newValues;
        });
      }, 300); // 300ms debounce
    }

    // Check if this filter change affects any dependent filters
    if (config.chartType === "lifecycle" && config.lifecycleConfig?.filters) {
      const dependentFilters = config.lifecycleConfig.filters.filter(
        (f) => f.dependsOn?.filterLabel === filterLabel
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
                  50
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
                  error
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
        (f: any) => f.label === filterLabel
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
      searchTerm?: string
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
                      dependentFilterValue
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
          error
        );
        return {
          options: [],
          hasMore: false,
          total: 0,
        };
      }
    },
    [config.chartType, config.lifecycleConfig?.filters, config.filters]
  );

  // Update filter options when new data is loaded
  const handleFilterOptionsUpdate = React.useCallback(
    (
      filterLabel: string,
      newOptions: Array<{ label: string; value: string }>
    ) => {
      setFilterOptions((prev) => {
        const updated = {
          ...prev,
          [filterLabel]: newOptions,
        };
        return updated;
      });
    },
    []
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
        (filter) => !filter.dependsOn
      );

      const initialFilterValues: Record<string, string> = {};

      for (const filter of independentFilters) {
        // Handle static data filters (e.g., time period filters)
        if (!!(filter.data?.[0]?.source === "static")) {
          initialOptions[filter.label] = filter.options || [];
          // Set default value for static filters
          if (filter.value) {
            initialFilterValues[filter.label] = filter.value;
          }
        } else if (filter.data?.[0]?.cubeQuery) {
          try {
            const result = await loadMoreFilterOptions(filter.label, 1, 50);
            initialOptions[filter.label] = result.options;
          } catch (error) {
            console.error(
              `Failed to load initial options for ${filter.label}:`,
              error
            );
            initialOptions[filter.label] = [];
          }
        }
      }

      // Initialize dependent filters with empty options
      const dependentFilters = currentFilters.filter(
        (filter) => filter.dependsOn
      );

      for (const filter of dependentFilters) {
        initialOptions[filter.label] = [];
      }

      setFilterOptions(initialOptions);
      setSelectedFilterValues(initialFilterValues);
      filterValuesRef.current = { ...initialFilterValues };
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

        // Add date filter if selected
        const dateFilter = config.lifecycleConfig?.filters?.find(
          (f) => f.type === "date"
        );

        if (dateFilter) {
          const dateFilterValue =
            filterValuesRef.current[dateFilter.label] ||
            selectedFilterValues[dateFilter.label];

          if (dateFilterValue && typeof dateFilterValue === "string") {
            // Parse the date range string (format: "ISO_DATE_1,ISO_DATE_2")
            const dateRange = dateFilterValue.split(",");

            if (dateRange.length === 2 && dateRange[0] && dateRange[1]) {
              // Get the member from the date filter configuration or use a default
              const dateFilterMember =
                dateFilter.data?.[0]?.staticData?.[0]?.value ||
                "ANOMALY_NUMBER.created_at"; // Default to anomaly created_at

              if (dateFilterMember) {
                // Convert ISO dates to YYYY-MM-DD format for Cube API
                const formatDateForCube = (isoDate: string) => {
                  if (
                    !isoDate ||
                    typeof isoDate !== "string" ||
                    isoDate.trim() === ""
                  ) {
                    return new Date().toISOString().split("T")[0];
                  }

                  const date = new Date(isoDate.trim());

                  if (isNaN(date.getTime())) {
                    return new Date().toISOString().split("T")[0];
                  }

                  const year = date.getFullYear();
                  const month = String(date.getMonth() + 1).padStart(2, "0");
                  const day = String(date.getDate()).padStart(2, "0");

                  return `${year}-${month}-${day}`;
                };

                // Add date filter to the recommendations query
                appliedFilters.push({
                  member: dateFilterMember,
                  operator: "inDateRange",
                  values: [
                    formatDateForCube(dateRange[0]),
                    formatDateForCube(dateRange[1]),
                  ],
                });
              }
            }
          }
        }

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
                      lifecycleFilters?.[mappedFilterLabel] || // Use lifecycle filters from parent
                      ""
                    : filterValuesRef.current[filterKey] ||
                      selectedFilterValues[filterKey] ||
                      lifecycleFilters?.[filterKey] || // Use lifecycle filters from parent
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
                  value !== "" && value !== null && value !== undefined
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
                  anomaly.ANOMALY_NUMBER?.anomaly_root_cause ||
                  anomaly.anomaly_root_cause ||
                  "Root cause analysis pending"
              ),
              recommendations: response.data.map(
                (anomaly: any) =>
                  anomaly.ANOMALY_NUMBER?.message ||
                  anomaly.message ||
                  "Review process parameters"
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
  }, [
    config.lifecycleConfig?.recommendations,
    config.lifecycleConfig?.filters,
    selectedFilterValues,
    lifecycleFilters,
  ]);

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
                  dataSource.source === "cube" && dataSource.cubeQuery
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
          (dataSource) => dataSource.source === "cube" && dataSource.cubeQuery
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
                    (opt) => opt.value
                  );
                } else {
                  // If no options available, skip this filter
                  return;
                }
              } else {
                // Use the selected specific value
                filterValuesToApply = Array.isArray(filterValue)
                  ? filterValue
                  : [filterValue];
              }

              // First try to find in chart-specific filters
              let filterConfig = config.filters?.find(
                (f) => f.label === filterLabel
              );

              // If not found, try global filters
              if (!filterConfig) {
                filterConfig = globalFilterConfigs.find(
                  (f) => f.label === filterLabel
                );
              }

              if (filterConfig?.data?.[0]?.cubeQuery?.dimensions) {
                // Get the dimension from the filter query
                const filterDimension =
                  filterConfig.data[0].cubeQuery!.dimensions[0];

                // Extract the field name from the filter dimension (e.g., "unit_name" from "UNIT_CODES.unit_name")
                const fieldName = filterDimension.split(".")[1];

                // Get the cube name from the main query (never change the cube name)
                const firstDimension = mainDataSource.cubeQuery!.dimensions[0];
                const cubeName = firstDimension
                  ? firstDimension.split(".")[0]
                  : mainDataSource.cubeQuery!.measures[0]?.split(".")[0] ||
                    "FARMER_RANK";

                // Always map to the main query's cube name (e.g., "PRODUCTION_UNITS.unit_name")
                const mainTableDimension = `${cubeName}.${fieldName}`;

                // Add the filter if it's not already present
                const existingFilter = appliedFilters.find(
                  (f) => f.member === mainTableDimension
                );

                if (!existingFilter) {
                  appliedFilters.push({
                    member: mainTableDimension,
                    operator: "equals",
                    values: filterValuesToApply,
                  });
                } else {
                  // Update existing filter value
                  existingFilter.values = filterValuesToApply;
                }
              }
            }
          );

          // Replace template placeholders in filters ({{globalTimePeriod}}, {{lotNumber}}, {{customerPO}}, {{sku}})
          const processedFiltersWithTemplates = appliedFilters
            .map((filter) => {
              if (filter.values && Array.isArray(filter.values)) {
                if (
                  filter.values &&
                  Array.isArray(filter.values) &&
                  filter.values.includes("{{globalTimePeriod}}") &&
                  globalTimePeriod
                ) {
                  if (globalTimePeriod === "all_time") {
                    // Skip this filter for "all_time"
                    return null;
                  } else {
                    const dateRange =
                      getDateRangeFromTimePeriod(globalTimePeriod);
                    if (dateRange) {
                      // Create new filter object with replaced values
                      return {
                        ...filter,
                        values: dateRange,
                      };
                    }
                  }
                }
                const processedValues = filter.values.flatMap((value: any) => {
                  // Handle lifecycle filter placeholders ({{lotNumber}}, {{customerPO}}, {{sku}}), {{timePeriod}}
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
                      timePeriod: "Date",
                    };
                    const mappedFilterLabel = filterLabelMap[filterKey];
                    // Use selectedFilterValues first (updated state), then fallback to lifecycleFilters prop
                    // This ensures Reset properly clears filters from cube queries
                    const filterValue = mappedFilterLabel
                      ? selectedFilterValues[mappedFilterLabel] ||
                        filterValuesRef.current[mappedFilterLabel] ||
                        lifecycleFilters?.[mappedFilterLabel] ||
                        ""
                      : selectedFilterValues[filterKey] ||
                        filterValuesRef.current[filterKey] ||
                        lifecycleFilters?.[filterKey] ||
                        "";
                    // Only return filter value if it's not empty
                    if (filterValue && filterValue.toString().trim() !== "") {
                      if (filterKey === "timePeriod") {
                        return filterValue.split(",");
                      }
                      return filterValue;
                    }
                    return null; // Mark for removal if empty
                  }

                  return value;
                });

                // Filter out null values
                const nonNullValues = processedValues.filter(
                  (val: any) => val !== null && val !== undefined
                );

                // If no valid values remain, mark filter for removal
                if (nonNullValues.length === 0) {
                  return null;
                }

                return {
                  ...filter,
                  values: nonNullValues,
                };
              }
              return filter;
            })
            .filter(Boolean) as any[];

          appliedFilters.length = 0;
          appliedFilters.push(...processedFiltersWithTemplates);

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
                (col) => col.key === columnKey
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
                  (f) => f.member === cubeDimension
                );

                if (existingFilter) {
                  // Update existing filter
                  if (Array.isArray(filterValue)) {
                    // Check if this is a date range filter (array with 2 date strings)
                    const isDateRange =
                      filterValue.length === 2 &&
                      typeof filterValue[0] === "string" &&
                      typeof filterValue[1] === "string" &&
                      /^\d{4}-\d{2}-\d{2}$/.test(filterValue[0]) &&
                      /^\d{4}-\d{2}-\d{2}$/.test(filterValue[1]);

                    existingFilter.operator = isDateRange
                      ? "inDateRange"
                      : "in";
                    existingFilter.values = filterValue.map((v) => String(v));
                  } else {
                    existingFilter.operator = "equals";
                    existingFilter.values = [String(filterValue)];
                  }
                } else {
                  // Add new filter
                  if (Array.isArray(filterValue)) {
                    // Check if this is a date range filter (array with 2 date strings)
                    const isDateRange =
                      filterValue.length === 2 &&
                      typeof filterValue[0] === "string" &&
                      typeof filterValue[1] === "string" &&
                      /^\d{4}-\d{2}-\d{2}$/.test(filterValue[0]) &&
                      /^\d{4}-\d{2}-\d{2}$/.test(filterValue[1]);

                    appliedFilters.push({
                      member: cubeDimension,
                      operator: isDateRange ? "inDateRange" : "in",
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
            config.filters.forEach((filterConfig) => {
              if (filterConfig.data?.[0]?.cubeQuery?.dimensions) {
                const filterDimension =
                  filterConfig.data[0].cubeQuery!.dimensions[0];
                const fieldName = filterDimension.split(".")[1];
                const cubeName =
                  mainDataSource.cubeQuery!.measures[0]?.split(".")[0] ||
                  "FARMER_RANK";
                const filterDimensionKey = `${cubeName}.${fieldName}`;

                // Add the filter dimension if it's not already present
                if (!appliedDimensions.includes(filterDimensionKey)) {
                  appliedDimensions.push(filterDimensionKey);
                }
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
                (v: any) => v !== null && v !== undefined && v !== ""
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

          // Build dynamic order based on sort state
          let dynamicOrder: Record<string, "asc" | "desc"> = {};
          if (dataTableSort && dataTableSort.column) {
            // Map column key to Cube.js dimension or measure format
            // Find the column configuration
            const sortColumn = config.dataTableConfig!.columns.find(
              (col) => col.key === dataTableSort.column
            );

            if (sortColumn) {
              // Try to find the corresponding dimension in appliedDimensions first
              // Column keys map to dimensions like "FARMER_RANK.farmer" where "farmer" is the column key
              let matchingKey = appliedDimensions.find((dim) => {
                // Check if dimension ends with .columnKey or equals columnKey
                return (
                  dim.endsWith(`.${dataTableSort.column}`) ||
                  dim === dataTableSort.column
                );
              });

              // If not found in dimensions, check measures
              if (!matchingKey) {
                matchingKey = mainDataSource.cubeQuery!.measures.find(
                  (measure: string) => {
                    return (
                      measure.endsWith(`.${dataTableSort.column}`) ||
                      measure === dataTableSort.column
                    );
                  }
                );
              }

              if (matchingKey) {
                // Use the full dimension/measure path for ordering
                dynamicOrder[matchingKey] = dataTableSort.direction;
              } else {
                // Fallback: construct key from cube name and column key
                const cubeName = firstDimension
                  ? firstDimension.split(".")[0]
                  : mainDataSource.cubeQuery!.measures[0]?.split(".")[0] || "";
                const key = `${cubeName}.${dataTableSort.column}`;
                dynamicOrder[key] = dataTableSort.direction;
              }
            }
          } else {
            // Use default order from config if no sort is set
            dynamicOrder = mainDataSource.cubeQuery!.order || {};
          }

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
                (v: any) => v !== null && v !== undefined && v !== ""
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
            order: dynamicOrder,
            limit: dataTablePageSize,
            offset: (dataTablePage - 1) * dataTablePageSize,
            dataElement: mainDataSource.cubeQuery!.dataElement,
            // Add a unique identifier to force query re-execution when column filters change
            columnFiltersHash: JSON.stringify(columnFilters),
            // Add a unique identifier to force query re-execution when filter panel values change
            filterPanelHash: JSON.stringify(effectiveSelectedFilterValues),
            // Add pagination key to force re-execution when page changes
            _paginationKey: `${dataTablePage}-${dataTablePageSize}`,
            // Add sort key to force re-execution when sort changes
            _sortKey: dataTableSort
              ? `${dataTableSort.column}-${dataTableSort.direction}`
              : "none",
          };

          return [countQueryConfig, queryConfig];
        }
      }
      return [];
    }

    if (config.data && Array.isArray(config.data)) {
      return config.data
        .filter(
          (dataSource) => dataSource.source === "cube" && dataSource.cubeQuery
        )
        .map((dataSource) => {
          // Apply selected filter values to the query for number charts
          const baseFilters = dataSource.cubeQuery!.filters || [];
          const appliedFilters = [...baseFilters];

          const allFilters = [
            ...(config.filters || []),
            ...(config.globalFilterInsensitive ? [] : globalFilterConfigs),
          ];

          // Add selected filter values as additional filters for number charts and data tables
          // Only apply filters when user has explicitly selected values
          if (
            (config.chartType === "number" ||
              config.chartType === "data-table") &&
            allFilters
          ) {
            // First, remove any existing dynamic filters that might have been applied previously
            // This ensures that when a filter is cleared, it's properly removed
            const dynamicFilterDimensions = new Set<string>();

            allFilters.forEach((filterConfig) => {
              // Handle date filters - use member from manifest or fallback to time dimension
              if (filterConfig.type === "date") {
                const dateFilterMember =
                  filterConfig.data?.[0]?.staticData?.[0]?.value ||
                  dataSource.cubeQuery!.timeDimensions?.[0]?.dimension;
                if (dateFilterMember) {
                  dynamicFilterDimensions.add(dateFilterMember);
                }
              } else if (filterConfig.data?.[0]?.cubeQuery?.dimensions) {
                const filterDimension =
                  filterConfig.data[0].cubeQuery!.dimensions[0];
                const fieldName = filterDimension.split(".")[1];
                const cardCubeName =
                  dataSource.cubeQuery!.measures[0].split(".")[0];
                const cardDimension = `${cardCubeName}.${fieldName}`;
                dynamicFilterDimensions.add(cardDimension);
              }
            });

            // Remove any existing dynamic filters
            const filteredAppliedFilters = appliedFilters.filter(
              (filter) => !dynamicFilterDimensions.has(filter.member)
            );
            appliedFilters.length = 0;
            appliedFilters.push(...filteredAppliedFilters);

            // Now apply filters - if empty or "all", apply all available options
            // Iterate over all global filters to ensure we apply filters even when they're not explicitly set
            const filtersToProcess = new Set<string>();

            // Add all global filter labels
            globalFilterConfigs.forEach((filterConfig) => {
              filtersToProcess.add(filterConfig.label);
            });

            // Add all filters from effectiveSelectedFilterValues
            Object.keys(effectiveSelectedFilterValues).forEach(
              (filterLabel) => {
                filtersToProcess.add(filterLabel);
              }
            );

            filtersToProcess.forEach((filterLabel) => {
              // Get the filter value, defaulting to empty if not set
              const filterValue =
                effectiveSelectedFilterValues[filterLabel] || "";

              // Get available options for this filter (already filtered by role)
              const availableOptions = globalFilterOptions[filterLabel] || [];

              // If filter value is empty or "All", use all available options (role-filtered)
              // This ensures "All" means applying all role-filtered options, not leaving filters empty
              let filterValuesToApply: string[] = [];
              if (
                !filterValue ||
                filterValue.toString().trim() === "" ||
                filterValue.toLowerCase() === "all"
              ) {
                // When "All" is selected or filter is empty, apply all available role-filtered options
                if (availableOptions.length > 0) {
                  filterValuesToApply = availableOptions.map(
                    (opt) => opt.value
                  );
                } else {
                  // If no options available, skip this filter (no role-filtered options to apply)
                  return;
                }
              } else {
                // Use the selected specific value
                filterValuesToApply = [filterValue];
              }

              // First try to find in chart-specific filters
              let filterConfig = config.filters?.find(
                (f) => f.label === filterLabel
              );

              // If not found, try global filters
              if (!filterConfig) {
                filterConfig = globalFilterConfigs.find(
                  (f) => f.label === filterLabel
                );
              }

              // Handle date filters
              if (filterConfig?.type === "date") {
                if (filterValue && typeof filterValue === "string") {
                  // Parse the date range string (format: "ISO_DATE_1,ISO_DATE_2")
                  const dateRange = filterValue.split(",");

                  if (dateRange.length === 2 && dateRange[0] && dateRange[1]) {
                    // Get the member from the date filter configuration in the manifest
                    // If no data is configured, fall back to using the time dimension from the data source
                    const dateFilterMember =
                      filterConfig.data?.[0]?.staticData?.[0]?.value ||
                      dataSource.cubeQuery!.timeDimensions?.[0]?.dimension;

                    if (dateFilterMember) {
                      // Convert ISO dates to YYYY-MM-DD format for Cube API
                      const formatDateForCube = (isoDate: string) => {
                        if (
                          !isoDate ||
                          typeof isoDate !== "string" ||
                          isoDate.trim() === ""
                        ) {
                          return new Date().toISOString().split("T")[0];
                        }

                        const date = new Date(isoDate.trim());

                        if (isNaN(date.getTime())) {
                          return new Date().toISOString().split("T")[0];
                        }

                        const year = date.getFullYear();
                        const month = String(date.getMonth() + 1).padStart(
                          2,
                          "0"
                        );
                        const day = String(date.getDate()).padStart(2, "0");

                        return `${year}-${month}-${day}`;
                      };

                      // Add date filter
                      appliedFilters.push({
                        member: dateFilterMember,
                        operator: "inDateRange",
                        values: [
                          formatDateForCube(dateRange[0]),
                          formatDateForCube(dateRange[1]),
                        ],
                      });
                    }
                  }
                }
                return; // Skip dimension-based processing for date filters
              }

              if (filterConfig?.data?.[0]?.cubeQuery?.dimensions) {
                // Get the dimension from the filter query
                const filterDimension =
                  filterConfig.data[0].cubeQuery!.dimensions[0];

                // Extract the field name from the filter dimension (e.g., "unit_name" from "UNIT_CODES.unit_name")
                const fieldName = filterDimension.split(".")[1];

                // Get the cube name from the card's measures (never change the cube name)
                const cardCubeName =
                  dataSource.cubeQuery!.measures[0].split(".")[0];

                // Always map to the card's cube name (e.g., "FILTERED_PRODUCTION.unit_name")
                const cardDimension = `${cardCubeName}.${fieldName}`;

                // Add the filter if it's not already present
                const existingFilter = appliedFilters.find(
                  (f) => f.member === cardDimension
                );

                if (!existingFilter) {
                  appliedFilters.push({
                    member: cardDimension,
                    operator: "equals",
                    values: filterValuesToApply,
                  });
                } else {
                  // Update existing filter value
                  existingFilter.values = filterValuesToApply;
                }
              }
            });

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
                        lotNumber: "Lot Number",
                        customerPO: "Customer PO",
                      };
                      const mappedFilterLabel = filterLabelMap[filterKey];
                      const filterValue = mappedFilterLabel
                        ? filterValuesRef.current[mappedFilterLabel] ||
                          selectedFilterValues[mappedFilterLabel] ||
                          lifecycleFilters?.[mappedFilterLabel] || // Use lifecycle filters from parent
                          ""
                        : filterValuesRef.current[filterKey] ||
                          selectedFilterValues[filterKey] ||
                          lifecycleFilters?.[filterKey] || // Use lifecycle filters from parent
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
                      value !== "" && value !== null && value !== undefined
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

            config.filters.forEach((filterConfig) => {
              if (filterConfig.data?.[0]?.cubeQuery?.dimensions) {
                const filterDimension =
                  filterConfig.data[0].cubeQuery!.dimensions[0];
                const fieldName = filterDimension.split(".")[1];
                const cardCubeName =
                  dataSource.cubeQuery!.measures[0].split(".")[0];
                const cardDimension = `${cardCubeName}.${fieldName}`;

                // Add the filter dimension if it's not already present
                if (!appliedDimensions.includes(cardDimension)) {
                  appliedDimensions.push(cardDimension);
                }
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
              dataUnit: dataSource.cubeQuery!.dataUnit,
            };
          }

          // Replace {{globalTimePeriod}} placeholder in filters with actual date range
          if (config.chartType === "number" && globalTimePeriod) {
            const processedFilters = appliedFilters
              .map((filter) => {
                if (
                  filter.values &&
                  Array.isArray(filter.values) &&
                  (filter.values.includes("{{globalTimePeriod}}") ||
                    filter.operator === "inDateRange")
                ) {
                  if (globalTimePeriod === "all_time") {
                    // Skip this filter for "all_time"
                    return null;
                  } else {
                    const dateRange =
                      getDateRangeFromTimePeriod(globalTimePeriod);
                    if (dateRange) {
                      // Create new filter object with replaced values
                      return {
                        ...filter,
                        values: dateRange,
                      };
                    }
                  }
                }
                return filter;
              })
              .filter(Boolean) as any[];

            appliedFilters.length = 0;
            appliedFilters.push(...processedFilters);
          }
          const timePeriodFilterWithUpdateDateValue = () => {
            const timePeriodFilter = baseFilters.find(
              (filter) =>
                filter.operator === "inDateRange" ||
                filter.values?.includes("{{globalTimePeriod}}")
            );
            if (timePeriodFilter && globalTimePeriod) {
              if (globalTimePeriod === "all_time") {
                // Skip this filter for "all_time"
                return timePeriodFilter;
              } else {
                const dateRange = getDateRangeFromTimePeriod(globalTimePeriod);
                appliedFilters.push({
                  member: timePeriodFilter.member,
                  operator: timePeriodFilter.operator,
                  values: dateRange ? dateRange : [],
                });
              }
            }
            return null;
          };
          timePeriodFilterWithUpdateDateValue();
          return {
            measures: dataSource.cubeQuery!.measures,
            dimensions: dataSource.cubeQuery!.dimensions,
            filters: appliedFilters,
            timeDimensions: dataSource.cubeQuery!.timeDimensions || [],
            order: dataSource.cubeQuery!.order,
            limit: dataSource.cubeQuery!.limit,
            dataElement: dataSource.cubeQuery!.dataElement,
            dataUnit: dataSource.cubeQuery!.dataUnit,
          };
        });
    } else if (config.chartType === "lifecycle" && config.lifecycleConfig) {
      return config.lifecycleConfig.cards
        .filter(
          (card) =>
            card.data && card.data.some((ds: any) => ds.source === "cube")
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
                            lifecycleFilters?.[mappedFilterLabel] || // Use lifecycle filters from parent
                            ""
                          : filterValuesRef.current[filterKey] ||
                            effectiveSelectedFilterValues[filterKey] ||
                            lifecycleFilters?.[filterKey] || // Use lifecycle filters from parent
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
                        value !== "" && value !== null && value !== undefined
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
                  // Get available options for this filter
                  const availableOptions =
                    globalFilterOptions[filterLabel] || [];

                  // If filter value is empty or "All", use all available options
                  let filterValuesToApply: string[] = [];
                  if (
                    !filterValue ||
                    filterValue.toString().trim() === "" ||
                    filterValue.toLowerCase() === "all"
                  ) {
                    // Apply all available options when empty or "All"
                    if (availableOptions.length > 0) {
                      filterValuesToApply = availableOptions.map(
                        (opt) => opt.value
                      );
                    } else {
                      return; // Skip if no options available
                    }
                  } else {
                    // Use the selected value
                    filterValuesToApply = [filterValue];
                  }

                  // First try to find in chart-specific filters
                  let filterConfig = null;

                  // If not found, try global filters
                  filterConfig = globalFilterConfigs.find(
                    (f) => f.label === filterLabel
                  );
                  if (filterConfig?.data?.[0]?.cubeQuery?.dimensions) {
                    // Get the dimension from the filter query
                    const filterDimension =
                      filterConfig.data[0].cubeQuery!.dimensions[0];

                    // Extract the field name from the filter dimension (e.g., "unit_name" from "UNIT_CODES.unit_name")
                    const fieldName = filterDimension.split(".")[1];

                    // Get the cube name from the card's measures (never change the cube name)
                    const cardCubeName =
                      ds.cubeQuery!.measures[0].split(".")[0];

                    // Always map to the card's cube name (e.g., "FILTERED_PRODUCTION.unit_name")
                    const cardDimension = `${cardCubeName}.${fieldName}`;

                    // Check if this filter already exists in processedFilters
                    const existingFilter = processedFilters.find(
                      (f: any) => f.member === cardDimension
                    );
                    if (existingFilter) {
                      // Update existing filter value with all options
                      existingFilter.values = filterValuesToApply;
                    } else if (filterValuesToApply.length > 0) {
                      // Add new filter if it doesn't exist
                      processedFilters.push({
                        member: cardDimension,
                        operator: "equals",
                        values: filterValuesToApply,
                      });
                    }
                  }
                }
              );

              // Apply date filter if selected
              const dateFilter = config.lifecycleConfig?.filters?.find(
                (f) => f.type === "date"
              );

              if (dateFilter) {
                const dateFilterValue =
                  filterValuesRef.current[dateFilter.label] ||
                  effectiveSelectedFilterValues[dateFilter.label];

                if (dateFilterValue && typeof dateFilterValue === "string") {
                  // Parse the date range string (format: "ISO_DATE_1,ISO_DATE_2")
                  const dateRange = dateFilterValue.split(",");

                  if (dateRange.length === 2 && dateRange[0] && dateRange[1]) {
                    // Get the member from the date filter configuration in the manifest
                    // If no data is configured, fall back to using the time dimension from the card
                    const dateFilterMember =
                      dateFilter.data?.[0]?.staticData?.[0]?.value ||
                      ds.cubeQuery!.timeDimensions?.[0]?.dimension;

                    if (dateFilterMember) {
                      // Convert ISO dates to YYYY-MM-DD format for Cube API
                      const formatDateForCube = (isoDate: string) => {
                        // Validate the input date string
                        if (
                          !isoDate ||
                          typeof isoDate !== "string" ||
                          isoDate.trim() === ""
                        ) {
                          console.warn(
                            "Invalid date string provided to formatDateForCube:",
                            isoDate
                          );
                          return new Date().toISOString().split("T")[0]; // Return current date as fallback
                        }

                        const date = new Date(isoDate.trim());

                        // Check if the date is valid
                        if (isNaN(date.getTime())) {
                          console.warn(
                            "Invalid date created from string:",
                            isoDate
                          );
                          return new Date().toISOString().split("T")[0]; // Return current date as fallback
                        }

                        // Use local date formatting to avoid timezone issues
                        // This ensures the date matches what the user selected in the UI
                        const year = date.getFullYear();
                        const month = String(date.getMonth() + 1).padStart(
                          2,
                          "0"
                        );
                        const day = String(date.getDate()).padStart(2, "0");

                        return `${year}-${month}-${day}`;
                      };

                      // Add date filter to filters array instead of timeDimensions
                      processedFilters.push({
                        member: dateFilterMember,
                        operator: "inDateRange",
                        values: [
                          formatDateForCube(dateRange[0]),
                          formatDateForCube(dateRange[1]),
                        ],
                      });
                    }
                  }
                }
              }

              const queryConfig = {
                measures: ds.cubeQuery!.measures,
                dimensions: ds.cubeQuery!.dimensions,
                filters: processedFilters,
                timeDimensions: [], // Date filtering is now handled via filters instead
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
          (dataSource) => dataSource.source === "cube" && dataSource.cubeQuery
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
                    (opt) => opt.value
                  );
                } else {
                  // If no options available, skip this filter
                  return;
                }
              } else {
                // Use the selected specific value
                filterValuesToApply = Array.isArray(filterValue)
                  ? filterValue
                  : [filterValue];
              }

              // First try to find in chart-specific filters
              let filterConfig = config.filters?.find(
                (f) => f.label === filterLabel
              );

              // If not found, try global filters
              if (!filterConfig) {
                filterConfig = globalFilterConfigs.find(
                  (f) => f.label === filterLabel
                );
              }

              if (filterConfig?.data?.[0]?.cubeQuery?.dimensions) {
                // Get the dimension from the filter query
                const filterDimension =
                  filterConfig.data[0].cubeQuery!.dimensions[0];

                // Extract the field name from the filter dimension (e.g., "unit_name" from "UNIT_CODES.unit_name")
                const fieldName = filterDimension.split(".")[1];

                // Get the cube name from the main query (never change the cube name)
                const firstDimension = mainDataSource.cubeQuery!.dimensions[0];
                const cubeName = firstDimension
                  ? firstDimension.split(".")[0]
                  : mainDataSource.cubeQuery!.measures[0]?.split(".")[0] ||
                    "FARMER_RANK";

                // Always map to the main query's cube name (e.g., "PRODUCTION_UNITS.unit_name")
                const mainTableDimension = `${cubeName}.${fieldName}`;

                // Add the filter if it's not already present
                const existingFilter = appliedFilters.find(
                  (f) => f.member === mainTableDimension
                );

                if (!existingFilter) {
                  appliedFilters.push({
                    member: mainTableDimension,
                    operator: "equals",
                    values: filterValuesToApply,
                  });
                } else {
                  // Update existing filter value
                  existingFilter.values = filterValuesToApply;
                }
              }
            }
          );

          // Replace template placeholders in filters ({{globalTimePeriod}}, {{lotNumber}}, {{customerPO}}, {{sku}})
          const processedFiltersWithTemplates = appliedFilters
            .map((filter) => {
              if (filter.values && Array.isArray(filter.values)) {
                const processedValues = filter.values.flatMap((value: any) => {
                  // Handle {{globalTimePeriod}} placeholder
                  if (
                    typeof value === "string" &&
                    value === "{{globalTimePeriod}}"
                  ) {
                    if (!globalTimePeriod || globalTimePeriod === "all_time") {
                      return null; // Skip this filter value
                    }
                    const dateRange =
                      getDateRangeFromTimePeriod(globalTimePeriod);
                    return dateRange || value;
                  }

                  // Handle lifecycle filter placeholders ({{lotNumber}}, {{customerPO}}, {{sku}})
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
                      ? lifecycleFilters?.[mappedFilterLabel] || ""
                      : lifecycleFilters?.[filterKey] || "";

                    // Only return filter value if it's not empty
                    if (filterValue && filterValue.toString().trim() !== "") {
                      return filterValue;
                    }
                    return null; // Mark for removal if empty
                  }

                  return value;
                });

                // Filter out null values
                const nonNullValues = processedValues.filter(
                  (val: any) => val !== null && val !== undefined
                );

                // If no valid values remain, mark filter for removal
                if (nonNullValues.length === 0) {
                  return null;
                }

                return {
                  ...filter,
                  values: nonNullValues,
                };
              }
              return filter;
            })
            .filter(Boolean) as any[];

          appliedFilters.length = 0;
          appliedFilters.push(...processedFiltersWithTemplates);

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
                (col) => col.key === columnKey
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
                  (f) => f.member === cubeDimension
                );

                if (existingFilter) {
                  // Update existing filter
                  if (Array.isArray(filterValue)) {
                    // Check if this is a date range filter (array with 2 date strings)
                    const isDateRange =
                      filterValue.length === 2 &&
                      typeof filterValue[0] === "string" &&
                      typeof filterValue[1] === "string" &&
                      /^\d{4}-\d{2}-\d{2}$/.test(filterValue[0]) &&
                      /^\d{4}-\d{2}-\d{2}$/.test(filterValue[1]);

                    existingFilter.operator = isDateRange
                      ? "inDateRange"
                      : "in";
                    existingFilter.values = filterValue.map((v) => String(v));
                  } else {
                    existingFilter.operator = "equals";
                    existingFilter.values = [String(filterValue)];
                  }
                } else {
                  // Add new filter
                  if (Array.isArray(filterValue)) {
                    // Check if this is a date range filter (array with 2 date strings)
                    const isDateRange =
                      filterValue.length === 2 &&
                      typeof filterValue[0] === "string" &&
                      typeof filterValue[1] === "string" &&
                      /^\d{4}-\d{2}-\d{2}$/.test(filterValue[0]) &&
                      /^\d{4}-\d{2}-\d{2}$/.test(filterValue[1]);

                    appliedFilters.push({
                      member: cubeDimension,
                      operator: isDateRange ? "inDateRange" : "in",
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
            config.filters.forEach((filterConfig) => {
              if (filterConfig.data?.[0]?.cubeQuery?.dimensions) {
                const filterDimension =
                  filterConfig.data[0].cubeQuery!.dimensions[0];
                const fieldName = filterDimension.split(".")[1];
                const cubeName =
                  mainDataSource.cubeQuery!.measures[0]?.split(".")[0] ||
                  "FARMER_RANK";
                const filterDimensionKey = `${cubeName}.${fieldName}`;

                // Add the filter dimension if it's not already present
                if (!appliedDimensions.includes(filterDimensionKey)) {
                  appliedDimensions.push(filterDimensionKey);
                }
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
                (v: any) => v !== null && v !== undefined && v !== ""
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
            dataUnit: mainDataSource.cubeQuery!.dataUnit,
            // Add a unique identifier to force query re-execution when column filters change
            columnFiltersHash: JSON.stringify(columnFilters),
            // Add a unique identifier to force query re-execution when filter panel values change
            filterPanelHash: JSON.stringify(effectiveSelectedFilterValues),
          };

          // Build dynamic order based on sort state
          let dynamicOrder: Record<string, "asc" | "desc"> = {};
          if (dataTableSort && dataTableSort.column) {
            // Map column key to Cube.js dimension or measure format
            // Find the column configuration
            const sortColumn = config.dataTableConfig!.columns.find(
              (col) => col.key === dataTableSort.column
            );

            if (sortColumn) {
              // Try to find the corresponding dimension in appliedDimensions first
              // Column keys map to dimensions like "FARMER_RANK.farmer" where "farmer" is the column key
              let matchingKey = appliedDimensions.find((dim) => {
                // Check if dimension ends with .columnKey or equals columnKey
                return (
                  dim.endsWith(`.${dataTableSort.column}`) ||
                  dim === dataTableSort.column
                );
              });

              // If not found in dimensions, check measures
              if (!matchingKey) {
                matchingKey = mainDataSource.cubeQuery!.measures.find(
                  (measure: string) => {
                    return (
                      measure.endsWith(`.${dataTableSort.column}`) ||
                      measure === dataTableSort.column
                    );
                  }
                );
              }

              if (matchingKey) {
                // Use the full dimension/measure path for ordering
                dynamicOrder[matchingKey] = dataTableSort.direction;
              } else {
                // Fallback: construct key from cube name and column key
                const cubeName = firstDimension
                  ? firstDimension.split(".")[0]
                  : mainDataSource.cubeQuery!.measures[0]?.split(".")[0] || "";
                const key = `${cubeName}.${dataTableSort.column}`;
                dynamicOrder[key] = dataTableSort.direction;
              }
            }
          } else {
            // Use default order from config if no sort is set
            dynamicOrder = mainDataSource.cubeQuery!.order || {};
          }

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
                (v: any) => v !== null && v !== undefined && v !== ""
              );
              if (validValues.length === 0) {
                return false;
              }
              // Update filter with valid values
              filter.values = validValues;
              return true;
            }),
            timeDimensions: mainDataSource.cubeQuery!.timeDimensions,
            order: dynamicOrder,
            limit: dataTablePageSize,
            offset: (dataTablePage - 1) * dataTablePageSize,
            dataElement: mainDataSource.cubeQuery!.dataElement,
            // Add a unique identifier to force query re-execution when column filters change
            columnFiltersHash: JSON.stringify(columnFilters),
            // Add a unique identifier to force query re-execution when filter panel values change
            filterPanelHash: JSON.stringify(effectiveSelectedFilterValues),
            // Add pagination key to force re-execution when page changes
            _paginationKey: `${dataTablePage}-${dataTablePageSize}`,
            // Add sort key to force re-execution when sort changes
            _sortKey: dataTableSort
              ? `${dataTableSort.column}-${dataTableSort.direction}`
              : "none",
          };
          return [countQueryConfig, queryConfig];
        }
      }
    }
    return [];
  }, [
    config.data,
    config.chartType,
    config.lifecycleConfig,
    config.dataTableConfig,
    config.globalFilterInsensitive, // Add globalFilterInsensitive dependency
    effectiveSelectedFilterValues, // Use effectiveSelectedFilterValues which includes global filters
    config.filters,
    columnFilters, // Add columnFilters dependency
    globalTimePeriod, // Add global time period to trigger re-queries
    lifecycleFilters, // Add lifecycle filters from parent to trigger re-queries
    globalFilterValues, // Include globalFilterValues explicitly to trigger re-queries
    globalFilterConfigs, // Include globalFilterConfigs to trigger re-queries when configs change
    globalFilterOptions, // Include globalFilterOptions to trigger re-queries when options change
    dataTablePage, // Add pagination state to trigger re-queries when page changes
    dataTablePageSize, // Add page size to trigger re-queries when page size changes
    dataTableSort, // Add sort state to trigger re-queries when sort changes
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
        !config.globalFilterInsensitive &&
        !(globalFilterOptions?.Unit?.length > 0)
      ) {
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
      globalFilterOptions?.Unit?.length,
    ]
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
    isRefreshing
  );

  // Execute main chart Cube.js queries only after filters are loaded
  // Use the new useCubeQueries hook for dynamic cube queries
  const cubeQueryConfigsWithEnable = React.useMemo(() => {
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

  // Memoize the dependencies to prevent unnecessary re-renders
  const cubeQueryDependencies = React.useMemo(
    () => [
      effectiveSelectedFilterValues,
      filtersLoaded,
      columnFilters,
      cubeQueryConfigs,
      globalFilterValues, // Include globalFilterValues explicitly to trigger re-queries
      globalFiltersLoading, // Include globalFiltersLoading to retrigger when filters complete
      refreshTrigger, // Add refreshTrigger to trigger silent refresh
    ],
    [
      effectiveSelectedFilterValues,
      filtersLoaded,
      columnFilters,
      cubeQueryConfigs,
      globalFilterValues,
      globalFiltersLoading,
      refreshTrigger,
    ]
  );

  const {
    results: cubeQueryResults,
    allLoading: cubeQueriesLoading,
    allError: cubeQueriesError,
    allResponses: allResponses,
  } = useCubeQueries(
    cubeQueryConfigsWithEnable,
    config.chartType,
    cubeQueryDependencies,
    undefined, // Use default retry config
    isRefreshing
  );

  // Debug logging for hook dependencies

  // Reset filter state only when chart type changes (not on every config change)
  const chartTypeRef = useRef(config.chartType);
  const hasFiltersRef = useRef(
    !!(
      (config.chartType === "lifecycle" && config.lifecycleConfig?.filters) ||
      (config.chartType === "number" && config.filters)
    )
  );

  useEffect(() => {
    const currentHasFilters = !!(
      (config.chartType === "lifecycle" && config.lifecycleConfig?.filters) ||
      (config.chartType === "number" && config.filters)
    );

    // Only reset if the chart type changed OR filter presence changed
    if (
      chartTypeRef.current !== config.chartType ||
      hasFiltersRef.current !== currentHasFilters
    ) {
      chartTypeRef.current = config.chartType;
      hasFiltersRef.current = currentHasFilters;

      if (currentHasFilters) {
        setFilterOptions({});
        setFiltersLoaded(false);
        setSelectedFilterValues({});
      } else {
        // For charts without filters, mark filters as loaded immediately
        setFiltersLoaded(true);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config.chartType]); // Only depend on chartType, check filters manually inside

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
    selectedFilterValues, // Trigger when filter values change
    fetchRecommendations, // Include fetchRecommendations as dependency
  ]);

  // Cleanup debounced filter changes on unmount
  useEffect(() => {
    return () => {
      if (debouncedFilterChange.current) {
        clearTimeout(debouncedFilterChange.current);
      }
    };
  }, []);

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
            (f) => f.label === result.filterLabel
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
                a.value.localeCompare(b.value)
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
          drilldownConfig: cardConfig.drilldownConfig, // Preserve drilldown configuration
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
                        m.includes("yield")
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
          config={{
            ...processedConfig,
            onDrilldown: onDrilldown,
          }}
          className={className}
          style={style}
        />
      );
    }

    // For number charts, process data through their own logic (similar to lifecycle charts)
    if (config.chartType === "number") {
      if (!config.numberConfig) {
        console.warn(
          "Number chart type specified but no numberConfig provided"
        );
        return (
          <div className="flex items-center justify-center w-full h-full min-h-[200px] text-gray-500 bg-background rounded-lg border border-gray-200 dark:border-gray-700">
            Missing number chart configuration
          </div>
        );
      }

      // Use morphed data from DataMorphingLayer as the base if we have a response
      let mainValue = 0; // Default value
      let percentValue = 0; // Default value
      let sumValue = 0; // Default value
      let sumUnit = ""; // Default value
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
              }
            );
            const value = morphedData.data;
            console.log("queryConfig", queryConfig);
            switch (queryConfig.dataElement) {
              case "mainValue":
                mainValue = value;
                break;

              case "percentValue":
                percentValue = value;
                break;
              case "sumValue":
                sumValue = value;
                sumUnit =
                  ("dataUnit" in queryConfig
                    ? queryConfig.dataUnit
                    : undefined) || "";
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
              error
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
            String(value)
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
          percentageValue={percentValue}
          sumValue={sumValue}
          sumUnit={sumUnit}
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
          "Data table type specified but no dataTableConfig provided"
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
            key.includes("total_records")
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
                (key) => key.endsWith(`.${column.key}`) || key === column.key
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
                (key) => key.endsWith(`.${column.key}`) || key === column.key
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
        searchTerm?: string
      ): Promise<{
        options: Array<{ label: string; value: string | number }>;
        hasMore: boolean;
        total?: number;
      }> => {
        try {
          // Find the column configuration
          const column = config.dataTableConfig!.columns.find(
            (col) => col.key === columnKey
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
                    (col) => col.key === filterColumnKey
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
              }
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
                    (v) => v !== null && v !== undefined && v !== ""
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
            error
          );
          return { options: [], hasMore: false, total: 0 };
        }
      };

      // Handle sort changes for server-side sorting
      const handleTableSort = (column: string, direction: "asc" | "desc") => {
        setDataTableSort({ column, direction });
        // Reset to page 1 when sort changes
        setDataTablePage(1);
        // Call the config callback if provided
        config.dataTableConfig?.onSort?.(column, direction);
      };

      // Use static data if available, otherwise use Cube.js data
      const tableConfig = {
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
            string | number | Array<string | number> | [string, string] | null
          >
        ) => {
          // Update column filters state - this will trigger useCubeQueries to re-run
          setColumnFilters(filters);
          // Reset to page 1 when filters change
          setDataTablePage(1);
        },
        onSort: handleTableSort, // Pass sort handler for server-side sorting
        globalTimePeriod,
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
          cubeQueryConfigs={cubeQueryConfigs as CubeQuery[]}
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
        />
      );
    }

    // Handle PO Assignment case
    if (config.chartType === "po-assignment") {
      if (!config.poAssignmentConfig) {
        console.warn(
          "PO Assignment type specified but no poAssignmentConfig provided"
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
          "Forecasting table type specified but no forecastingTableConfig provided"
        );
        return (
          <div className="flex items-center justify-center w-full h-full min-h-[200px] text-gray-500 bg-background rounded-lg border border-gray-200 dark:border-gray-700">
            Missing Forecasting Table configuration
          </div>
        );
      }

      // Execute forecasting table queries if configured
      const forecastingConfig = config.forecastingTableConfig;
      let processedData = forecastingConfig.data;
      let isLoading = false;
      let error = null;

      // Use the mock data from the config
      // In the future, this is where we would execute the actual queries
      processedData = forecastingConfig.data;
      isLoading = false;
      error = null;

      // Create the processed config with query results
      const processedConfig: ForecastingTableConfig = {
        ...forecastingConfig,
        infoTag: config.infoTag || forecastingConfig?.infoTag, // Pass infoTag from config
        data: processedData,
        loading: isLoading,
        error: error,
      };

      return (
        <ForecastingTable
          config={processedConfig}
          className={className}
          style={style}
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
          className="w-full h-full flex-1 flex flex-col rounded-2xl"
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

  // Show skeleton loader if global filters are loading (unless chart is globalFilterInsensitive)
  // This prevents showing unfiltered data before filters are applied
  if (!config.globalFilterInsensitive && globalFiltersLoading) {
    return (
      <div
        ref={containerRef}
        className="w-full h-full flex-1 flex flex-col rounded-2xl"
      >
        <div className="w-full h-full min-h-[180px] bg-background rounded-lg">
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
          className="w-full h-full flex-1 flex flex-col rounded-2xl"
          // style={{
          //   backgroundColor:
          //     theme === "dark" ? "hsl(var(--background))" : "#ffffff",
          //   ...style,
          // }}
        >
          <div className="w-full h-full min-h-[180px] bg-background rounded-lg">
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
      className="w-full h-full flex-1 flex flex-col rounded-2xl"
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
