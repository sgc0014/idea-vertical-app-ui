import React, { useEffect, useRef, useState } from "react";
import { useTheme } from "next-themes";
import { mergeWith } from "lodash";
import {
  DynamicNumberChart,
  type NumberChartConfig,
} from "./charts/dynamic-number-chart";
import {
  AdvancedMetricsChart,
  type AdvancedMetricsConfig,
} from "./charts/advanced-metrics-chart";
import { DataTable, type DataTableConfig } from "./charts/data-table";
import { LifecycleChart } from "./charts/lifecycle-chart";
import { useCubeQuery } from "../../hooks/data-fetching/useCubeQuery";
import {
  DataMorphingLayer,
  processMeasureLabels,
  extractUnitFromMeasure,
} from "../../lib/data-morphing-layer";
import { smartFormat } from "../../lib/value-formatting-service";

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
  filters?: Array<{
    label: string;
    value: string;
    onChange?: (value: string) => void;
    options?: Array<{ label: string; value: string }>;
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
      };
      apiEndpoint?: string;
      staticData?: Array<{ label: string; value: string }>;
    }>;
  }>;
  // Filter options populated from dynamic-chart-renderer
  filterOptions?: Record<string, Array<{ label: string; value: string }>>;
  // Callback for filter value changes
  onFilterChange?: (filterLabel: string, newValue: string) => void;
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
    dataSources: Array<{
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

  // Advanced metrics specific
  advancedMetricsConfig?: AdvancedMetricsConfig;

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
  onAdvancedMetricsClick?: (config: AdvancedMetricsConfig) => void;
  onDataTableRowClick?: (row: any, index: number) => void;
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
  const [forceUpdate, setForceUpdate] = useState(0); // Force re-calculation of queries
  const filterValuesRef = useRef<Record<string, string>>({});

  // Handle filter value changes from lifecycle chart
  const handleFilterValueChange = (filterLabel: string, newValue: string) => {
    console.log(`🔍 Filter value changed: ${filterLabel} = ${newValue}`);
    console.log(`🔍 Previous filter values:`, selectedFilterValues);
    console.log(`🔍 Previous ref values:`, filterValuesRef.current);

    setSelectedFilterValues((prev) => {
      const newValues = {
        ...prev,
        [filterLabel]: newValue,
      };
      console.log(`🔍 New filter values:`, newValues);
      return newValues;
    });

    // Also update the ref for immediate access
    filterValuesRef.current[filterLabel] = newValue;
    console.log(`🔍 Updated ref values:`, filterValuesRef.current);

    // Always trigger refresh of all card queries when any filter changes
    // This ensures all lifecycle chart cards are updated with new filter values
    if (config.chartType === "lifecycle" && config.lifecycleConfig?.cards) {
      console.log(
        `🔍 Retriggering all card queries due to ${filterLabel} change`
      );
      console.log(
        `🔍 Total cards to refresh:`,
        config.lifecycleConfig.cards.length
      );
      console.log(`🔍 Total cube queries to reset:`, cubeQueryResults.length);

      // Force re-calculation of cubeQueryConfigs by incrementing forceUpdate
      setForceUpdate((prev) => prev + 1);
      console.log(`🔍 Force update counter incremented`);

      // Reset query keys for all cube queries to force re-execution
      cubeQueryResults.forEach((result, index) => {
        console.log(`🔍 Resetting query ${index}:`, {
          hasResetKey: !!result.resetQueryKey,
          isCardQuery: result.isCardQuery,
        });
        if (result.resetQueryKey) {
          result.resetQueryKey();
          console.log(`🔍 Query ${index} reset successfully`);
        }
      });

      // The cubeQueryConfigs useMemo will automatically recalculate with new filter values
      // and the useCubeQuery hooks will re-execute due to the dependencies array
    }
  };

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

  // Extract filter queries first (for lifecycle charts)
  const filterQueryConfigs =
    config.chartType === "lifecycle" && config.lifecycleConfig?.filters
      ? config.lifecycleConfig.filters
          .filter((filter) => filter.data && filter.data.length > 0)
          .flatMap((filter) => {
            console.log(`🔍 Processing filter ${filter.label}:`, {
              hasData: !!filter.data,
              dataLength: filter.data?.length || 0,
              hasCubeQuery: filter.data?.some(
                (ds) => ds.source === "cube" && ds.cubeQuery
              ),
            });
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
                  dataElement: dataSource.cubeQuery!.dimensions[0], // Use the first dimension as dataElement
                  filterLabel: filter.label, // Store filter label for reference
                };
                console.log(
                  `🔍 Generated filter query config for ${filter.label}:`,
                  config
                );
                return config;
              });
          })
      : [];

  console.log(`🔍 Final filterQueryConfigs:`, {
    count: filterQueryConfigs.length,
    configs: filterQueryConfigs.map((c) => ({
      filterLabel: c.filterLabel,
      measures: c.measures,
      dimensions: c.dimensions,
    })),
  });

  // Extract main chart cube queries (excluding filter queries)
  const cubeQueryConfigs = React.useMemo(() => {
    console.log(`🔍 cubeQueryConfigs useMemo recalculating:`, {
      chartType: config.chartType,
      hasLifecycleConfig: !!config.lifecycleConfig,
      selectedFilterValues,
      forceUpdate,
    });

    if (config.data && Array.isArray(config.data)) {
      return config.data
        .filter(
          (dataSource) => dataSource.source === "cube" && dataSource.cubeQuery
        )
        .map((dataSource) => ({
          measures: dataSource.cubeQuery!.measures,
          dimensions: dataSource.cubeQuery!.dimensions,
          filters: dataSource.cubeQuery!.filters,
          timeDimensions: dataSource.cubeQuery!.timeDimensions,
          order: dataSource.cubeQuery!.order,
          limit: dataSource.cubeQuery!.limit,
          dataElement: dataSource.cubeQuery!.dataElement,
        }));
    } else if (config.chartType === "lifecycle" && config.lifecycleConfig) {
      console.log(
        `🔍 Generating lifecycle card queries with filters:`,
        selectedFilterValues
      );

      return config.lifecycleConfig.cards
        .filter(
          (card) =>
            card.dataSources &&
            card.dataSources.some((ds: any) => ds.source === "cube")
        )
        .flatMap((card) => {
          console.log(`🔍 Processing card ${card.id}:`, card.title);

          return card
            .dataSources!.filter(
              (ds: any) => ds.source === "cube" && ds.cubeQuery
            )
            .map((ds: any) => {
              // Apply selected filter values to the query
              const baseFilters = ds.cubeQuery!.filters || [];
              const appliedFilters = [...baseFilters];

              console.log(`🔍 Processing card ${card.id}:`, card.title, {
                baseFilters,
                appliedFilters,
              });

              // Add selected filter values as additional filters
              Object.entries(filterValuesRef.current).forEach(
                ([filterLabel, filterValue]) => {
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

                    console.log(`🔍 Mapping filter dimension:`, {
                      filterLabel,
                      originalDimension: filterDimension,
                      fieldName,
                      cardCubeName,
                      cardDimension,
                      filterValue,
                    });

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
                  console.log(
                    `🔍 Processing filter ${filter.member} for card ${card.id}:`,
                    filter.values
                  );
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
                      };
                      const mappedFilterLabel = filterLabelMap[filterKey];
                      const filterValue = mappedFilterLabel
                        ? filterValuesRef.current[mappedFilterLabel] ||
                          selectedFilterValues[mappedFilterLabel] ||
                          ""
                        : filterValuesRef.current[filterKey] ||
                          selectedFilterValues[filterKey] ||
                          "";

                      console.log(`🔍 Processing filter placeholder:`, {
                        originalValue: value,
                        filterKey,
                        mappedFilterLabel,
                        filterValue,
                        filterValuesRef: filterValuesRef.current,
                        selectedFilterValues,
                        finalValue: filterValue,
                      });

                      return filterValue;
                    }
                    return value;
                  });

                  console.log(
                    `🔍 Processed values for card ${card.id}:`,
                    processedValues
                  );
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

              console.log(
                `🔍 Generated cube query config for card ${card.id}:`,
                queryConfig
              );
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
    forceUpdate, // Add forceUpdate to dependencies
  ]);

  // Execute filter queries first (for lifecycle charts) - call hooks at top level
  console.log("🚀 Executing filter queries:", {
    count: filterQueryConfigs.length,
    configs: filterQueryConfigs,
    chartType: config.chartType,
    hasLifecycleConfig: !!config.lifecycleConfig,
  });

  const filterQueryResults = filterQueryConfigs.map((queryConfig, index) => {
    // Filter queries should always be enabled - they need to run to populate filter options
    const shouldEnableFilterQuery = React.useMemo(() => {
      const enabled = !!queryConfig;
      console.log(
        `🔍 Filter query ${index} (${queryConfig.filterLabel}) - enabled: ${enabled} to populate options`
      );
      return enabled; // Always enable filter queries
    }, [queryConfig, index]);

    console.log(
      `🔍 Calling useCubeQuery for filter ${index} with enabled: ${shouldEnableFilterQuery}`
    );

    const {
      data: filterData,
      loading: filterLoading,
      error: filterError,
      response: filterResponse,
    } = useCubeQuery(
      queryConfig,
      config.chartType,
      shouldEnableFilterQuery,
      []
    ); // Always enable filter queries to populate options

    console.log(`🔍 Filter query ${index} (${queryConfig.filterLabel}):`, {
      loading: filterLoading,
      hasData: !!filterData,
      dataLength: filterData?.length || 0,
      hasError: !!filterError,
      hasResponse: !!filterResponse,
      queryConfig,
    });

    const result = {
      data: filterData,
      loading: filterLoading,
      error: filterError,
      response: filterResponse,
      index,
      filterLabel: queryConfig.filterLabel,
      isFilterQuery: true, // Mark this as a filter query
    };

    return result;
  });

  // Execute main chart Cube.js queries only after filters are loaded
  const cubeQueryResults = cubeQueryConfigs.map((queryConfig, index) => {
    // Check if all required filters have valid values for lifecycle charts
    const shouldEnableQuery = React.useMemo(() => {
      if (config.chartType === "lifecycle" && config.lifecycleConfig?.filters) {
        // Check if all filters have non-empty values
        const allFiltersHaveValues = config.lifecycleConfig.filters.every(
          (filter) => {
            const filterValue =
              selectedFilterValues[filter.label] || filter.value;
            return Boolean(filterValue && filterValue.toString().trim() !== "");
          }
        );

        console.log(`🔍 Card query ${index} filter validation:`, {
          allFiltersHaveValues,
          filterValues: selectedFilterValues,
          shouldEnable: allFiltersHaveValues && !!queryConfig,
        });

        return allFiltersHaveValues && !!queryConfig;
      }
      return !!queryConfig; // For non-lifecycle charts, allow immediate loading
    }, [
      config.chartType,
      config.lifecycleConfig?.filters,
      selectedFilterValues,
      queryConfig,
      index,
    ]);

    const {
      data: cubeData,
      previousPeriodData,
      loading: cubeLoading,
      error: cubeError,
      response: cubeResponse,
      resetQueryKey,
    } = useCubeQuery(
      queryConfig,
      config.chartType,
      shouldEnableQuery, // Only enable when all filters have valid values
      [selectedFilterValues, JSON.stringify(selectedFilterValues), forceUpdate] // Add dependencies to force re-execution when filters change
    );

    console.log(`🔍 Card query ${index} dependencies changed:`, {
      selectedFilterValues,
      stringified: JSON.stringify(selectedFilterValues),
      hasResetKey: !!resetQueryKey,
    });

    return {
      data: cubeData,
      previousPeriodData,
      loading: cubeLoading,
      error: cubeError,
      response: cubeResponse,
      resetQueryKey,
      index,
      isCardQuery: true, // Mark this as a card query
    };
  });

  // Reset filter state when chart type or config changes
  useEffect(() => {
    if (config.chartType === "lifecycle" && config.lifecycleConfig?.filters) {
      setFilterOptions({});
      setFiltersLoaded(false);
      setSelectedFilterValues({});
    } else {
      // For non-lifecycle charts, mark filters as loaded immediately
      setFiltersLoaded(true);
    }
  }, [config.chartType, config.lifecycleConfig]);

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

    console.log("🔍 Processing filter results...");

    if (config.chartType === "lifecycle" && config.lifecycleConfig?.filters) {
      const newFilterOptions: Record<
        string,
        Array<{ label: string; value: string }>
      > = {};

      // Process each filter query result
      filterQueryResults.forEach((result) => {
        if (result.loading || result.error) {
          return; // Skip if still loading or has error
        }

        if (result.data && result.data.length > 0) {
          console.log(
            `✅ Processing filter ${result.filterLabel}:`,
            result.data
          );

          // Get the dimension from the filter configuration
          const filter = config.lifecycleConfig!.filters!.find(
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
              console.log(
                `✅ Added ${options.length} options for ${result.filterLabel}`
              );
            }
          }
        }
      });

      // If we have options for all filters, mark as loaded
      const expectedFilterCount = config.lifecycleConfig!.filters!.length;
      const successfulFilterCount = Object.keys(newFilterOptions).length;

      if (successfulFilterCount === expectedFilterCount) {
        console.log(
          "✅ All filters processed, setting options:",
          newFilterOptions
        );

        // Set the first option as selected for each filter
        const initialFilterValues: Record<string, string> = {};
        Object.entries(newFilterOptions).forEach(([filterLabel, options]) => {
          if (options.length > 0) {
            initialFilterValues[filterLabel] = options[0].value;
          }
        });

        setFilterOptions(newFilterOptions);
        setSelectedFilterValues(initialFilterValues);

        // Also update the ref for immediate access
        Object.entries(initialFilterValues).forEach(([key, value]) => {
          filterValuesRef.current[key] = value;
        });

        setFiltersLoaded(true);
      }
    }
  }, [filterQueryResults, config.lifecycleConfig?.filters, filtersLoaded]);

  // Combine results from all queries
  const allCubeData = cubeQueryResults.flatMap((result) => result.data);
  const allPreviousPeriodData = cubeQueryResults.flatMap(
    (result) => result.previousPeriodData
  );
  const isLoading = cubeQueryResults.some(
    (result) => result.loading && result.isCardQuery
  );
  const hasError = cubeQueryResults.some(
    (result) => result.error && result.isCardQuery
  );
  const allResponses = cubeQueryResults
    .map((result) => result.response)
    .filter(Boolean);

  // Use the first response for morphing (or combine them if needed)
  const primaryResponse = allResponses[0];

  function mergeConfigs(base: any, override: any) {
    return mergeWith({}, base, override, (objValue: any, srcValue: any) => {
      if (Array.isArray(objValue) && Array.isArray(srcValue)) {
        const mergedArray = [...objValue];
        srcValue.forEach((item, idx) => {
          if (
            idx < mergedArray.length &&
            typeof item === "object" &&
            typeof objValue[idx] === "object"
          ) {
            mergedArray[idx] = mergeWith({}, objValue[idx], item); // deep merge individual items
          } else {
            mergedArray[idx] = item;
          }
        });
        return mergedArray;
      }
      return undefined;
    });
  }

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
    // If no responses available, show empty state (except for lifecycle charts which handle their own data)
    if (!primaryResponse && config.chartType !== "lifecycle") {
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
        if (cardConfig.dataSources) {
          for (const dataSource of cardConfig.dataSources) {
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

                  if (cubeResult && cubeResult.data.length > 0) {
                    // Use the field mappings from the configuration if available
                    const fieldMappings = dataSource.fieldMappings || {
                      value1: {
                        measurePattern: /total_.*_quantity/,
                        unit: "kg",
                        displayName: "Weight",
                      },
                      value2: {
                        measurePattern: /avg_.*_yield/,
                        unit: "%",
                        displayName: "Yield",
                      },
                    };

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
                          console.log(
                            `🔍 Applied label override for ${measure}: "${cardConfig.labelOverrides[measure]}"`
                          );
                        } else {
                          // Use the processed label from data-morphing layer
                          measureLabels[measure] = baseMeasureLabels[measure];
                          console.log(
                            `🔍 Using processed label for ${measure}: "${baseMeasureLabels[measure]}"`
                          );
                        }

                        // Check if there's a unit override for this measure
                        if (
                          cardConfig.unitOverrides &&
                          cardConfig.unitOverrides[measure]
                        ) {
                          measureUnits[measure] =
                            cardConfig.unitOverrides[measure];
                          console.log(
                            `🔍 Applied unit override for ${measure}: "${cardConfig.unitOverrides[measure]}"`
                          );
                        } else {
                          // Try to extract unit from measure name or use default
                          const unit = extractUnitFromMeasure(measure);
                          measureUnits[measure] = unit;
                          console.log(
                            `🔍 Using extracted unit for ${measure}: "${unit}"`
                          );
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

                      console.log(
                        `🔍 Processed cube data for card ${cardConfig.id}:`,
                        {
                          measures,
                          measureLabels,
                          measureUnits,
                          values,
                          firstRecord,
                          cardData: {
                            values: cardData.values,
                            metadata: cardData.metadata,
                          },
                        }
                      );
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
        // Add recommendations data and loading state
        recommendationsData: recommendationsData,
        recommendationsLoading: recommendationsLoading,
        // Update filter values with the selected initial values
        filters: config.lifecycleConfig?.filters?.map((filter) => ({
          ...filter,
          value: selectedFilterValues[filter.label] || filter.value,
        })),
        // Loading flags for skeletons
        filtersLoading: !filtersLoaded,
        cardsLoading: cubeQueryResults.some((r) => r.loading && r.isCardQuery),
      };

      return (
        <LifecycleChart
          config={processedConfig}
          className={className}
          style={style}
        />
      );
    }

    // Use unified data morphing layer to transform Cube.js response
    const morphedResult = DataMorphingLayer.morphUnified(primaryResponse, {
      chartType: config.chartType as any,
      chartConfig: {
        fieldMappings: {
          weight: {
            measurePattern: /Weight/i,
            unit: "kg",
            displayName: "Weight",
          },
          count: { measurePattern: /Count/i, unit: "", displayName: "Count" },
          yield: { measurePattern: /Yield/i, unit: "%", displayName: "Yield" },
          status: {
            measurePattern: /Status/i,
            unit: "",
            displayName: "Status",
          },
          lastUpdated: {
            measurePattern: /LastUpdated/i,
            unit: "",
            displayName: "Last Updated",
          },
        },
      },
    });

    // Calculate trend if we have previous period data
    let trendValue: number | undefined;
    let trendDirection: "up" | "down" | "neutral" | undefined;

    if (allPreviousPeriodData.length > 0 && allCubeData.length > 0) {
      const previousResponse = {
        ...primaryResponse,
        data: allPreviousPeriodData,
      };
      const trendResult = DataMorphingLayer.calculateTrend(
        primaryResponse,
        previousResponse
      );
      trendValue = trendResult.trendValue;
      trendDirection = trendResult.trendDirection;
    }

    switch (morphedResult.chartType) {
      case "number":
        if (!config.numberConfig) {
          console.warn(
            "Number chart type specified but no numberConfig provided"
          );
          return (
            <div className="flex items-center justify-center w-full h-full min-h-[200px] text-gray-500 bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
              Missing number chart configuration
            </div>
          );
        }

        // Use morphed data from DataMorphingLayer as the base
        let mainValue = morphedResult.data;
        let descriptionValues: { [key: string]: any } = {};
        let dynamicTrendValue: number | undefined =
          trendValue ?? config.numberConfig.trendValue;
        let dynamicTrendDirection: "up" | "down" | "neutral" | undefined =
          trendDirection ?? config.numberConfig.trendDirection;

        // Process each cube query result based on its dataElement
        cubeQueryResults.forEach((result, index) => {
          const queryConfig = cubeQueryConfigs[index];
          if (queryConfig?.dataElement && result.data.length > 0) {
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
        };

        return (
          <DynamicNumberChart
            data={mainValue}
            config={dynamicConfig}
            onValueClick={config.onNumberChartClick}
            className={className}
            style={style}
            loading={cubeQueryResults.some((r) => r.loading)}
          />
        );

      case "advanced-metrics":
        if (!config.advancedMetricsConfig) {
          console.warn(
            "Advanced metrics chart type specified but no advancedMetricsConfig provided"
          );
          return (
            <div className="flex items-center justify-center w-full h-full min-h-[200px] text-gray-500 bg-background  rounded-lg border border-gray-200 dark:border-gray-700">
              Missing advanced metrics configuration
            </div>
          );
        }

        // Merge morphed data with existing config
        const metricsConfig = {
          ...config.advancedMetricsConfig,
          metrics: morphedResult.data,
        };

        return (
          <AdvancedMetricsChart
            config={metricsConfig}
            onClick={config.onAdvancedMetricsClick}
            className={className}
            style={style}
            loading={cubeQueryResults.some((r) => r.loading)}
          />
        );

      case "data-table":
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

        // Use static data if available, otherwise use morphed data
        const tableConfig = {
          ...config.dataTableConfig,
          columns: config.dataTableConfig.columns || morphedResult.data.columns,
          data: config.dataTableConfig.data || morphedResult.data.rows,
          loading: cubeQueryResults.some((r) => r.loading),
          error: hasError ? "One or more queries failed" : null,
        };

        return (
          <DataTable config={tableConfig} className={className} style={style} />
        );

      case "echarts" as any:
        return (
          <div className="flex items-center justify-center w-full h-full min-h-[200px] text-gray-500 bg-background  rounded-lg border border-gray-200 dark:border-gray-700">
            ECharts support coming soon
          </div>
        );

      default:
        return (
          <div className="flex items-center justify-center w-full h-full min-h-[200px] text-gray-500 bg-background  rounded-lg border border-gray-200 dark:border-gray-700">
            Unknown chart type: {config.chartType}
          </div>
        );
    }
  };

  // Show error state if any Cube.js query failed (this should rarely happen now due to mock fallback)
  if (hasError) {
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

  // Show loading state for lifecycle charts when filters are not yet populated
  if (config.chartType === "lifecycle" && config.lifecycleConfig?.filters) {
    // Check if filter queries are still loading
    const filterQueriesLoading = filterQueryResults.some(
      (result) => result.loading
    );

    // Check if we have filter options available
    const hasFilterOptions = Object.keys(filterOptions).length > 0;

    // Check if all filters have values selected
    const allFiltersHaveValues = config.lifecycleConfig.filters.every(
      (filter) => {
        const filterValue = selectedFilterValues[filter.label] || filter.value;
        return Boolean(filterValue && filterValue.toString().trim() !== "");
      }
    );

    // Show loading state if filters are still loading OR if we don't have filter options yet
    if (filterQueriesLoading || !hasFilterOptions) {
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
              <div className="mt-4 text-sm text-muted-foreground text-center">
                {filterQueriesLoading
                  ? "Loading filter options..."
                  : "Waiting for filter options..."}
              </div>
            </div>
          </div>
        </div>
      );
    }

    // If we have filter options but no values selected, show a different message
    if (!allFiltersHaveValues) {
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
              <div className="mt-4 text-sm text-muted-foreground text-center">
                Please select filter values to view chart data
              </div>
            </div>
          </div>
        </div>
      );
    }
  }

  // Show main skeleton while any queries are loading (but not for lifecycle charts)
  if (isLoading && config.chartType !== "lifecycle") {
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
