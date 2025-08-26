import React, { useEffect, useRef, useState } from "react";
import { useTheme } from "next-themes";
import {
  DynamicNumberChart,
  type NumberChartConfig,
} from "./charts/dynamic-number-chart";
import { DataTable, type DataTableConfig } from "./charts/data-table";
import { LifecycleChart } from "./charts/lifecycle-chart";
import { FilterConfig } from "../ui/filter-panel";
import { FilterConfig } from "../ui/filter-panel";
import {
  useFilterQueries,
  useCubeQueries,
} from "../../hooks/data-fetching/useCubeQuery";
import {
  DataMorphingLayer,
  processMeasureLabels,
  extractUnitFromMeasure,
} from "../../lib/data-morphing-layer";
import { executeCubeQuery, CubeQuery } from "../../lib/cubeApi";

export type DynamicChartType =
  | "number"
  | "advanced-metrics"
  | "data-table"
  | "lifecycle"
  | "echarts";

// Lifecycle chart configuration interface
export interface LifecycleChartConfig {
  title?: string;
  subtitle?: string;
  lotNumber?: string;
  // Filters configuration - maximum of 3 filters
  filters?: FilterConfig[];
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
      source: "api";
      apiEndpoint: string;
      method?: "GET" | "POST";
      headers?: Record<string, string>;
      body?: any;
    };
  };
  // Recommendations data and loading state (populated by dynamic-chart-renderer)
  recommendationsData?: any;
  recommendationsLoading?: boolean;
}

export interface DynamicChartConfig {
  // Common configuration
  chartType: DynamicChartType;
  title?: string;
  description?: string;

  // Number chart specific
  numberConfig?: NumberChartConfig;

  // Data table specific
  dataTableConfig?: DataTableConfig;

  // Lifecycle chart specific
  lifecycleConfig?: LifecycleChartConfig;

  // Data source configuration
  data?: {
    source: "cube" | "api" | "static";
    cubeQuery?: Array<{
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
    }>;
  };

  // Styling
  style?: React.CSSProperties;
  className?: string;

  // Callbacks
  onNumberChartClick?: (value: number) => void;
  onDataTableRowClick?: (row: any, index: number) => void;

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
}

export interface DynamicChartRendererProps {
  config: DynamicChartConfig;
  className?: string;
  style?: React.CSSProperties;
}

export const DynamicChartRenderer: React.FC<DynamicChartRendererProps> = ({
  config,
  className,
  style,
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
  const [recommendationsData, setRecommendationsData] = useState<any>(null);
  const [recommendationsLoading, setRecommendationsLoading] = useState(false);
  // Individual filter loading states
  const [filterLoadingStates, setFilterLoadingStates] = useState<
    Record<string, boolean>
  >({});
  // Individual filter loading states
  const [filterLoadingStates, setFilterLoadingStates] = useState<
    Record<string, boolean>
  >({});
  // Removed forceUpdate to prevent infinite loops
  const filterValuesRef = useRef<Record<string, string>>({});

  // Handle filter value changes from lifecycle chart
  const handleFilterValueChange = (filterLabel: string, newValue: string) => {
    const isClearing = !newValue || newValue.toString().trim() === "";

    setSelectedFilterValues((prev) => {
      const newValues = {
        ...prev,
        [filterLabel]: newValue,
      };
      console.log("New selectedFilterValues:", newValues);
      return newValues;
    });

    // Also update the ref for immediate access
    filterValuesRef.current[filterLabel] = newValue;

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
  // Load initial filter options for charts with filters
  const loadInitialFilterOptions = React.useCallback(async () => {
    if (
      (config.chartType === "lifecycle" && config.lifecycleConfig?.filters) ||
      (config.chartType === "number" && config.filters)
    ) {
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

      for (const filter of independentFilters) {
        if (filter.data?.[0]?.cubeQuery) {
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
      setFiltersLoaded(true);
    }
  }, [
    config.chartType,
    config.lifecycleConfig?.filters,
    config.filters,
    config.filters,
    loadMoreFilterOptions,
  ]);

  // Load initial filter options when component mounts
  React.useEffect(() => {
    if (config.chartType === "lifecycle" || config.chartType === "number") {
    if (config.chartType === "lifecycle" || config.chartType === "number") {
      loadInitialFilterOptions();
    }
  }, [config.chartType, loadInitialFilterOptions]);

  // Fetch recommendations data
  const fetchRecommendations = React.useCallback(async () => {
    if (!config.lifecycleConfig?.recommendations?.dataSource) return;

    const { dataSource } = config.lifecycleConfig.recommendations;

    if (dataSource.source === "api") {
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
  }, [config.lifecycleConfig?.recommendations]);

  // Extract filter queries first (for charts with filters)
  // Extract filter queries first (for charts with filters)
  const filterQueryConfigs =
    (config.chartType === "lifecycle" && config.lifecycleConfig?.filters) ||
    (config.chartType === "number" && config.filters)
      ? (config.chartType === "lifecycle"
          ? config.lifecycleConfig?.filters
          : config.filters
        )
          ?.filter((filter) => filter.data && filter.data.length > 0)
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
    console.log("cubeQueryConfigs recalculating:", {
      configData: config.data,
      selectedFilterValues,
      chartType: config.chartType,
    });

    if (config.data && Array.isArray(config.data)) {
      return config.data
        .filter(
          (dataSource) => dataSource.source === "cube" && dataSource.cubeQuery
        )
        .map((dataSource) => {
          // Apply selected filter values to the query for number charts
          const baseFilters = dataSource.cubeQuery!.filters || [];
          const appliedFilters = [...baseFilters];

          // Add selected filter values as additional filters for number charts
          // Only apply filters when user has explicitly selected values
          if (config.chartType === "number" && config.filters) {
            // First, remove any existing dynamic filters that might have been applied previously
            // This ensures that when a filter is cleared, it's properly removed
            const dynamicFilterDimensions = new Set<string>();

            config.filters.forEach((filterConfig) => {
              if (filterConfig.data?.[0]?.cubeQuery?.dimensions) {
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

            // Now apply only the filters that have actual values
            Object.entries(filterValuesRef.current).forEach(
              ([filterLabel, filterValue]) => {
                // Only apply filter if user has explicitly selected a value
                if (!filterValue || filterValue.toString().trim() === "") {
                  return; // Skip this filter - no selection made
                }

                // Find the corresponding filter configuration to get the dimension
                const filterConfig = config.filters!.find(
                  (f) => f.label === filterLabel
                );

                if (filterConfig?.data?.[0]?.cubeQuery?.dimensions) {
                  // Get the dimension from the filter query
                  const filterDimension =
                    filterConfig.data[0].cubeQuery!.dimensions[0];

                  // Extract the field name without cube prefix (e.g., "unit_name" from "PRODUCTION_UNITS.unit_name")
                  const fieldName = filterDimension.split(".")[1];

                  // Get the cube name from the card's measures (e.g., "FILTERED_PRODUCTION" from "FILTERED_PRODUCTION.total_count")
                  const cardCubeName =
                    dataSource.cubeQuery!.measures[0].split(".")[0];

                  // Create the correct dimension for this card's cube
                  const cardDimension = `${cardCubeName}.${fieldName}`;

                  // Add the filter if it's not already present
                  const existingFilter = appliedFilters.find(
                    (f) => f.member === cardDimension
                  );

                  if (!existingFilter) {
                    appliedFilters.push({
                      member: cardDimension,
                      operator: "equals",
                      values: [filterValue],
                    });
                  } else {
                    // Update existing filter value
                    existingFilter.values = [filterValue];
                  }
                }
              }
            );

            // Replace placeholders in filters with actual filter values
            const processedFilters = appliedFilters.map((filter: any) => {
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

                return { ...filter, values: processedValues };
              }
              return filter;
            });

            appliedFilters.length = 0;
            appliedFilters.push(...processedFilters);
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
        .map((dataSource) => {
          // Apply selected filter values to the query for number charts
          const baseFilters = dataSource.cubeQuery!.filters || [];
          const appliedFilters = [...baseFilters];

          // Add selected filter values as additional filters for number charts
          // Only apply filters when user has explicitly selected values
          if (config.chartType === "number" && config.filters) {
            // First, remove any existing dynamic filters that might have been applied previously
            // This ensures that when a filter is cleared, it's properly removed
            const dynamicFilterDimensions = new Set<string>();

            config.filters.forEach((filterConfig) => {
              if (filterConfig.data?.[0]?.cubeQuery?.dimensions) {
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

            // Now apply only the filters that have actual values
            Object.entries(filterValuesRef.current).forEach(
              ([filterLabel, filterValue]) => {
                // Only apply filter if user has explicitly selected a value
                if (!filterValue || filterValue.toString().trim() === "") {
                  return; // Skip this filter - no selection made
                }

                // Find the corresponding filter configuration to get the dimension
                const filterConfig = config.filters!.find(
                  (f) => f.label === filterLabel
                );

                if (filterConfig?.data?.[0]?.cubeQuery?.dimensions) {
                  // Get the dimension from the filter query
                  const filterDimension =
                    filterConfig.data[0].cubeQuery!.dimensions[0];

                  // Extract the field name without cube prefix (e.g., "unit_name" from "PRODUCTION_UNITS.unit_name")
                  const fieldName = filterDimension.split(".")[1];

                  // Get the cube name from the card's measures (e.g., "FILTERED_PRODUCTION" from "FILTERED_PRODUCTION.total_count")
                  const cardCubeName =
                    dataSource.cubeQuery!.measures[0].split(".")[0];

                  // Create the correct dimension for this card's cube
                  const cardDimension = `${cardCubeName}.${fieldName}`;

                  // Add the filter if it's not already present
                  const existingFilter = appliedFilters.find(
                    (f) => f.member === cardDimension
                  );

                  if (!existingFilter) {
                    appliedFilters.push({
                      member: cardDimension,
                      operator: "equals",
                      values: [filterValue],
                    });
                  } else {
                    // Update existing filter value
                    existingFilter.values = [filterValue];
                  }
                }
              }
            );

            // Replace placeholders in filters with actual filter values
            const processedFilters = appliedFilters.map((filter: any) => {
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

                return { ...filter, values: processedValues };
              }
              return filter;
            });

            appliedFilters.length = 0;
            appliedFilters.push(...processedFilters);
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
            card.data && card.data.some((ds: any) => ds.source === "cube")
        )
        .flatMap((card) => {
          return card
            .data!.filter((ds: any) => ds.source === "cube" && ds.cubeQuery)
            .map((ds: any) => {
              // Apply selected filter values to the query
              const baseFilters = ds.cubeQuery!.filters || [];
              const appliedFilters = [...baseFilters];

              // Add selected filter values as additional filters
              // Only apply filters when user has explicitly selected values

              // First, remove any existing dynamic filters that might have been applied previously
              // This ensures that when a filter is cleared, it's properly removed
              const dynamicFilterDimensions = new Set<string>();

              config.lifecycleConfig!.filters!.forEach((filterConfig) => {
                if (filterConfig.data?.[0]?.cubeQuery?.dimensions) {
                  const filterDimension =
                    filterConfig.data[0].cubeQuery!.dimensions[0];
                  const fieldName = filterDimension.split(".")[1];
                  const cardCubeName = ds.cubeQuery!.measures[0].split(".")[0];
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

              // Now apply only the filters that have actual values
              // Only apply filters when user has explicitly selected values

              // First, remove any existing dynamic filters that might have been applied previously
              // This ensures that when a filter is cleared, it's properly removed
              const dynamicFilterDimensions = new Set<string>();

              config.lifecycleConfig!.filters!.forEach((filterConfig) => {
                if (filterConfig.data?.[0]?.cubeQuery?.dimensions) {
                  const filterDimension =
                    filterConfig.data[0].cubeQuery!.dimensions[0];
                  const fieldName = filterDimension.split(".")[1];
                  const cardCubeName = ds.cubeQuery!.measures[0].split(".")[0];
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

              // Now apply only the filters that have actual values
              Object.entries(filterValuesRef.current).forEach(
                ([filterLabel, filterValue]) => {
                  // Only apply filter if user has explicitly selected a value
                  if (!filterValue || filterValue.toString().trim() === "") {
                    return; // Skip this filter - no selection made
                  }

                  // Only apply filter if user has explicitly selected a value
                  if (!filterValue || filterValue.toString().trim() === "") {
                    return; // Skip this filter - no selection made
                  }

                  // Find the corresponding filter configuration to get the dimension
                  const filterConfig = config.lifecycleConfig!.filters!.find(
                    (f) => f.label === filterLabel
                  );

                  if (filterConfig?.data?.[0]?.cubeQuery?.dimensions) {
                    // Get the dimension from the filter query
                    const filterDimension =
                      filterConfig.data[0].cubeQuery!.dimensions[0];

                    // Extract the field name without cube prefix (e.g., "grading_sale_order" from "GRADING_SOAKING.grading_sale_order")
                    const fieldName = filterDimension.split(".")[1];

                    // Get the cube name from the card's measures (e.g., "INDENT_GRN" from "INDENT_GRN.total_indent_quantity")
                    const cardCubeName =
                      ds.cubeQuery!.measures[0].split(".")[0];

                    // Create the correct dimension for this card's cube
                    const cardDimension = `${cardCubeName}.${fieldName}`;

                    // Add the filter if it's not already present
                    const existingFilter = appliedFilters.find(
                      (f) => f.member === cardDimension
                    );

                    if (!existingFilter) {
                      appliedFilters.push({
                        member: cardDimension,
                        operator: "equals",
                        values: [filterValue],
                      });
                    } else {
                      // Update existing filter value
                      existingFilter.values = [filterValue];
                    }
                  }
                }
              );

              // Replace placeholders in filters with actual filter values
              const processedFilters = appliedFilters.map((filter: any) => {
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
                      // Only return filter value if it's not empty
                      return filterValue && filterValue.toString().trim() !== ""
                        ? filterValue
                        : "";
                    }
                    return value;
                  });

                  return { ...filter, values: processedValues };
                }
                return filter;
              });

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
    }
    return [];
  }, [
    config.data,
    config.chartType,
    config.lifecycleConfig,
    selectedFilterValues, // Use state instead of ref to trigger re-renders
    config.filters,
    config.filters,
  ]);

  // Helper function to determine if a cube query should be enabled
  const shouldEnableCubeQuery = (queryConfig: any) => {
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

      // For number charts, also check if this is a card query (not a filter query)
      if (config.chartType === "number") {
        const isCardQuery =
          queryConfig?.measures && queryConfig.measures.length > 0;
        return isCardQuery; // Allow card queries regardless of filter selection
      }

      return !!queryConfig; // Allow all queries when filters are loaded
    }
    return !!queryConfig; // For charts without filters, allow immediate loading
    return !!queryConfig; // For charts without filters, allow immediate loading
  };

  // Execute filter queries first (for charts with filters) - call hooks at top level
  // Execute filter queries first (for charts with filters) - call hooks at top level
  // Use the new useFilterQueries hook for dynamic filter queries
  const filterQueryConfigsWithLabels =
    filterQueryConfigs?.map((config, index) => ({
  const filterQueryConfigsWithLabels =
    filterQueryConfigs?.map((config, index) => ({
      config,
      filterLabel: config?.filterLabel || `Filter ${index}`,
    })) || [];
    })) || [];

  const { results: filterQueryResults } = useFilterQueries(
    filterQueryConfigsWithLabels,
    config.chartType,
    filterQueryConfigsWithLabels.length > 0,
    [config.chartType, config.lifecycleConfig?.filters, config.filters]
  );

  // Execute main chart Cube.js queries only after filters are loaded
  // Use the new useCubeQueries hook for dynamic cube queries
  const cubeQueryConfigsWithEnable = cubeQueryConfigs.map((config) => {
    const shouldEnable = shouldEnableCubeQuery(config);

    return {
      config,
      shouldEnable,
    };
  });

  const {
    results: cubeQueryResults,
    allLoading: cubeQueriesLoading,
    allError: cubeQueriesError,
    allResponses: allResponses,
  } = useCubeQueries(cubeQueryConfigsWithEnable, config.chartType, [
    selectedFilterValues,
    filtersLoaded,
  ]);

  // Debug when useCubeQueries is triggered
  React.useEffect(() => {
    console.log("useCubeQueries hook triggered:", {
      selectedFilterValues,
      filtersLoaded,
      cubeQueryConfigsWithEnable: cubeQueryConfigsWithEnable.map((c) => ({
        measures: c.config?.measures,
        shouldEnable: c.shouldEnable,
      })),
    });
  }, [selectedFilterValues, filtersLoaded, cubeQueryConfigsWithEnable]);
    filtersLoaded,
  ]);

  // Reset filter state when chart type or config changes
  useEffect(() => {
    if (
      (config.chartType === "lifecycle" && config.lifecycleConfig?.filters) ||
      (config.chartType === "number" && config.filters)
    ) {
    if (
      (config.chartType === "lifecycle" && config.lifecycleConfig?.filters) ||
      (config.chartType === "number" && config.filters)
    ) {
      setFilterOptions({});
      setFiltersLoaded(false);
      setSelectedFilterValues({});
    } else {
      // For charts without filters, mark filters as loaded immediately
      // For charts without filters, mark filters as loaded immediately
      setFiltersLoaded(true);
    }
  }, [config.chartType, config.lifecycleConfig, config.filters]);
  }, [config.chartType, config.lifecycleConfig, config.filters]);

  // Fetch recommendations when lifecycle chart config changes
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
  ]);

  // Process filter results when they change - simple approach
  useEffect(() => {
    if (filtersLoaded) {
      return;
    }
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
        if (result.data && result.data.length > 0) {
          // Get the dimension from the filter configuration
          const filter = currentFilters.find(
            (f) => f.label === result.filterLabel
          );

          if (filter?.data?.[0]?.cubeQuery?.dimensions?.[0]) {
            const dimensionKey = filter.data[0].cubeQuery.dimensions[0];
          if (filter?.data?.[0]?.cubeQuery?.dimensions?.[0]) {
            const dimensionKey = filter.data[0].cubeQuery.dimensions[0];

            // Extract unique values from the response data
            const uniqueValues = new Set<string>();
            const options: Array<{ label: string; value: string }> = [];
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
        setFilterOptions(newFilterOptions);
        // Don't set selectedFilterValues - start with empty selection
        // setSelectedFilterValues({});

        // Don't update the ref - start with empty filter values
        // filterValuesRef.current = {};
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
  const isLoading = cubeQueriesLoading;
  const hasError = cubeQueriesError;

  console.log("Loading states:", {
    filtersLoaded,
    filterQueriesLoading,
    cubeQueriesLoading,
    selectedFilterValues,
    filterOptions: Object.keys(filterOptions),
    cardQueriesEnabled: cubeQueryConfigsWithEnable.filter((c) => c.shouldEnable)
      .length,
    totalCardQueries: cubeQueryConfigsWithEnable.length,
  });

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
    // If no responses available, show empty state (except for lifecycle charts, data tables, and number charts which handle their own data)
    if (
      !primaryResponse &&
      config.chartType !== "lifecycle" &&
      config.chartType !== "data-table" &&
      config.chartType !== "number"
      config.chartType !== "data-table" &&
      config.chartType !== "number"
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
        console.warn(
          "Lifecycle chart type specified but no lifecycleConfig provided"
        );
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
        // Don't set default filter values - let user choose
        filters: config.lifecycleConfig?.filters?.map((filter) => ({
          ...filter,
          value: selectedFilterValues[filter.label] || "", // Start with empty value
          value: selectedFilterValues[filter.label] || "", // Start with empty value
        })),
        // Loading flags for skeletons
        filtersLoading: !filtersLoaded,
        cardsLoading: cubeQueriesLoading || !filtersLoaded,
        // Individual filter loading states
        filterLoadingStates: filterLoadingStates,
        cardsLoading: cubeQueriesLoading || !filtersLoaded,
        // Individual filter loading states
        filterLoadingStates: filterLoadingStates,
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
          "Number chart type specified but no numberConfig provided"
        );
        return (
          <div className="flex items-center justify-center w-full h-full min-h-[200px] text-gray-500 bg-background rounded-lg border border-gray-200 dark:border-gray-700">
            Missing number chart configuration
          </div>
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
      // Process each cube query result based on its dataElement
      cubeQueryResults.forEach((result, index) => {
        if (!result) return; // Skip if result is null

        const queryConfig = cubeQueryConfigs[index];
        if (queryConfig?.dataElement && result.data && result.data.length > 0) {
          try {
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
              error
            );
            // Continue with other results
          }
        }
      });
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
        <DynamicNumberChart
          data={mainValue}
          config={dynamicConfig}
          onValueClick={config.onNumberChartClick}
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
          <div className="flex items-center justify-center w-full h-full min-h-[200px] text-gray-500 bg-background rounded-lg border border-gray-200 dark:border-gray-700">
            Missing data table configuration
          </div>
        );
      }
      }

      // For data tables, use the data from the config or Cube.js results
      let tableData = config.dataTableConfig.data || [];

      // If we have Cube.js query results, use the first one's data
      if (
        cubeQueryResults.length > 0 &&
        cubeQueryResults[0]?.data &&
        cubeQueryResults[0].data.length > 0
      ) {
        tableData = cubeQueryResults[0].data;
      } else if (config.dataTableConfig.data.length > 0) {
        // Use fallback data if Cube.js query fails
        tableData = config.dataTableConfig.data;
      }

      // Use static data if available, otherwise use Cube.js data
      const tableConfig = {
        ...config.dataTableConfig,
        columns: config.dataTableConfig.columns,
        data: tableData,
        loading: cubeQueryResults.some((r) => r?.loading),
        error: hasError ? "One or more queries failed" : null,
      };

      return (
        <DataTable config={tableConfig} className={className} style={style} />
      );
      // For data tables, use the data from the config or Cube.js results
      let tableData = config.dataTableConfig.data || [];

      // If we have Cube.js query results, use the first one's data
      if (
        cubeQueryResults.length > 0 &&
        cubeQueryResults[0]?.data &&
        cubeQueryResults[0].data.length > 0
      ) {
        tableData = cubeQueryResults[0].data;
      } else if (config.dataTableConfig.data.length > 0) {
        // Use fallback data if Cube.js query fails
        tableData = config.dataTableConfig.data;
      }

      // Use static data if available, otherwise use Cube.js data
      const tableConfig = {
        ...config.dataTableConfig,
        columns: config.dataTableConfig.columns,
        data: tableData,
        loading: cubeQueryResults.some((r) => r?.loading),
        error: hasError ? "One or more queries failed" : null,
      };

      return (
        <DataTable config={tableConfig} className={className} style={style} />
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
        style={{
          backgroundColor:
            theme === "dark" ? "hsl(var(--background))" : "#ffffff",
          ...style,
        }}
      >
        <div className="text-sm text-gray-500">
          <div className="mb-2">Unable to load data</div>
          <div className="text-xs">Using mock data for demonstration</div>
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
    // Only show main skeleton if we don't have ANY filter options yet
    // This means the initial independent filters haven't loaded
    // Once we have some filter options, let the chart handle individual loading states
    if (!hasFilterOptions) {
      return (
        <div
          ref={containerRef}
          className="w-full h-full flex-1 flex flex-col"
          style={{
            backgroundColor:
              theme === "dark" ? "hsl(var(--background))" : "#ffffff",
            ...style,
          }}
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
  // For charts with filters, let them handle their own loading states
  // For charts without filters, show the main skeleton
  if (isLoading) {
    // Check if this chart has filters
    const hasFilters =
      (config.chartType === "lifecycle" && config.lifecycleConfig?.filters) ||
      (config.chartType === "number" && config.filters);

    // If chart has filters, don't show main skeleton - let chart handle loading
    if (hasFilters) {
      // Continue to renderChart() which will handle data element-wise loading
    } else {
      // For charts without filters, show the main skeleton
      return (
        <div
          ref={containerRef}
          className="w-full h-full flex-1 flex flex-col"
          style={{
            backgroundColor:
              theme === "dark" ? "hsl(var(--background))" : "#ffffff",
            ...style,
          }}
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
  // For charts with filters, let them handle their own loading states
  // For charts without filters, show the main skeleton
  if (isLoading) {
    // Check if this chart has filters
    const hasFilters =
      (config.chartType === "lifecycle" && config.lifecycleConfig?.filters) ||
      (config.chartType === "number" && config.filters);

    // If chart has filters, don't show main skeleton - let chart handle loading
    if (hasFilters) {
      // Continue to renderChart() which will handle data element-wise loading
    } else {
      // For charts without filters, show the main skeleton
      return (
        <div
          ref={containerRef}
          className="w-full h-full flex-1 flex flex-col"
          style={{
            backgroundColor:
              theme === "dark" ? "hsl(var(--background))" : "#ffffff",
            ...style,
          }}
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
      style={{
        backgroundColor:
          theme === "dark" ? "hsl(var(--background))" : "#ffffff",
        ...style,
      }}
    >
      {renderChart()}
    </div>
  );
};

export default DynamicChartRenderer;
