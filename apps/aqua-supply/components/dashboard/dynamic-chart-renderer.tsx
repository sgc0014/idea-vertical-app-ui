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
import { DataMorphingLayer } from "../../lib/data-morphing-layer";
import ChartLoadingSkeleton from "./chart-loading-skeleton";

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
  const processedFiltersRef = useRef<Set<string>>(new Set());
  const filterValuesRef = useRef<Record<string, string>>({});

  // Handle filter value changes from lifecycle chart
  const handleFilterValueChange = (filterLabel: string, newValue: string) => {
    setSelectedFilterValues((prev) => ({
      ...prev,
      [filterLabel]: newValue,
    }));
    // Also update the ref for immediate access
    filterValuesRef.current[filterLabel] = newValue;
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
          .flatMap((filter) =>
            filter
              .data!.filter(
                (dataSource) =>
                  dataSource.source === "cube" && dataSource.cubeQuery
              )
              .map((dataSource) => ({
                measures: dataSource.cubeQuery!.measures,
                dimensions: dataSource.cubeQuery!.dimensions,
                filters: dataSource.cubeQuery!.filters,
                timeDimensions: dataSource.cubeQuery!.timeDimensions,
                order: dataSource.cubeQuery!.order,
                limit: dataSource.cubeQuery!.limit,
                dataElement: "filter" as any, // Mark as filter query
                filterLabel: filter.label, // Store filter label for reference
              }))
          )
      : [];

  // Extract main chart cube queries (excluding filter queries)
  const cubeQueryConfigs = React.useMemo(() => {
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
      return config.lifecycleConfig.cards
        .filter(
          (card) =>
            card.dataSources &&
            card.dataSources.some((ds: any) => ds.source === "cube")
        )
        .flatMap((card) =>
          card
            .dataSources!.filter(
              (ds: any) => ds.source === "cube" && ds.cubeQuery
            )
            .map((ds: any) => {
              // Apply selected filter values to the query
              const baseFilters = ds.cubeQuery!.filters || [];
              const appliedFilters = [...baseFilters];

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

                    // Add the filter if it's not already present
                    const existingFilter = appliedFilters.find(
                      (f) => f.member === filterDimension
                    );

                    if (!existingFilter) {
                      appliedFilters.push({
                        member: filterDimension,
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

              return {
                measures: ds.cubeQuery!.measures,
                dimensions: ds.cubeQuery!.dimensions,
                filters: appliedFilters,
                timeDimensions: ds.cubeQuery!.timeDimensions,
                order: ds.cubeQuery!.order,
                limit: ds.cubeQuery!.limit,
                dataElement: undefined, // Lifecycle cards don't use dataElement
              };
            })
        );
    }
    return [];
  }, [
    config.data,
    config.chartType,
    config.lifecycleConfig,
    filterValuesRef.current,
  ]);

  // Execute filter queries first (for lifecycle charts)
  const filterQueryResults = filterQueryConfigs.map((queryConfig, index) => {
    const {
      data: filterData,
      loading: filterLoading,
      error: filterError,
      response: filterResponse,
    } = useCubeQuery(queryConfig, config.chartType, !!queryConfig);

    return {
      data: filterData,
      loading: filterLoading,
      error: filterError,
      response: filterResponse,
      index,
      filterLabel: queryConfig.filterLabel,
    };
  });

  // Execute main chart Cube.js queries only after filters are loaded
  const cubeQueryResults = cubeQueryConfigs.map((queryConfig, index) => {
    const {
      data: cubeData,
      previousPeriodData,
      loading: cubeLoading,
      error: cubeError,
      response: cubeResponse,
    } = useCubeQuery(
      queryConfig,
      config.chartType,
      filtersLoaded && !!queryConfig
    );

    return {
      data: cubeData,
      previousPeriodData,
      loading: cubeLoading,
      error: cubeError,
      response: cubeResponse,
      index,
    };
  });

  // Reset filter state when chart type or config changes
  useEffect(() => {
    if (config.chartType === "lifecycle" && config.lifecycleConfig?.filters) {
      // Reset processed filters when chart type or config changes
      processedFiltersRef.current.clear();
      setFilterOptions({});
      setFiltersLoaded(false);
      // Reset selected filter values when config changes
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

  // Process filter results when they change - using a more stable approach
  useEffect(() => {
    if (config.chartType === "lifecycle" && config.lifecycleConfig?.filters) {
      const newFilterOptions: Record<
        string,
        Array<{ label: string; value: string }>
      > = {};
      let allFiltersProcessed = true;

      filterQueryResults.forEach((result) => {
        // Skip if we've already processed this filter
        if (processedFiltersRef.current.has(result.filterLabel)) {
          return;
        }

        if (result.loading) {
          allFiltersProcessed = false;
          return;
        }

        if (result.error) {
          console.error(
            `Filter query failed for ${result.filterLabel}:`,
            result.error
          );
          // Fallback to predefined options if available
          const filter = config.lifecycleConfig!.filters!.find(
            (f) => f.label === result.filterLabel
          );
          if (filter?.options) {
            newFilterOptions[result.filterLabel] = filter.options;
          }
          // Mark as processed even if there was an error
          processedFiltersRef.current.add(result.filterLabel);
          return;
        }

        if (result.data && result.data.length > 0) {
          const options: Array<{ label: string; value: string }> = [];

          result.data.forEach((row: any) => {
            // Generic dimension processing - derive labels and values from actual dimensions
            const dimensions = result.response?.query?.dimensions || [];

            if (dimensions.length === 1) {
              // Single dimension - use the dimension name as prefix
              const dimensionKey = dimensions[0];
              const dimensionValue = row[dimensionKey];
              if (dimensionValue) {
                const dimensionName =
                  dimensionKey.split(".").pop() || dimensionKey;
                const prefix =
                  dimensionName.charAt(0).toUpperCase() +
                  dimensionName.slice(1);
                options.push({
                  label: `${prefix}: ${dimensionValue}`,
                  value: `${prefix}: ${dimensionValue}`,
                });
              }
            } else if (dimensions.length === 2) {
              // Two dimensions - combine them with separator
              const [dim1, dim2] = dimensions;
              const val1 = row[dim1] || "";
              const val2 = row[dim2] || "";

              if (val1 && val2) {
                const label = `${val1} - ${val2}`;
                options.push({ label, value: label });
              } else if (val1) {
                options.push({ label: val1, value: val1 });
              } else if (val2) {
                options.push({ label: val2, value: val2 });
              }
            } else if (dimensions.length > 2) {
              // Multiple dimensions - join all non-empty values
              const values = dimensions
                .map((dim: string) => row[dim])
                .filter((val: any) => val)
                .join(" - ");

              if (values) {
                options.push({ label: values, value: values });
              }
            }
          });

          newFilterOptions[result.filterLabel] = options;
          // Mark this filter as processed
          processedFiltersRef.current.add(result.filterLabel);
        } else {
          // Fallback to predefined options if available
          const filter = config.lifecycleConfig!.filters!.find(
            (f) => f.label === result.filterLabel
          );
          if (filter?.options) {
            newFilterOptions[result.filterLabel] = filter.options;
          }
          // Mark as processed
          processedFiltersRef.current.add(result.filterLabel);
        }
      });

      if (allFiltersProcessed) {
        setFilterOptions(newFilterOptions);
        setFiltersLoaded(true);
      }
    }
  }, [config.lifecycleConfig?.filters]);

  // Process filters once when they're ready - using a simpler approach
  useEffect(() => {
    if (
      config.chartType === "lifecycle" &&
      config.lifecycleConfig?.filters &&
      !filtersLoaded
    ) {
      // Only process if we haven't loaded filters yet
      const anyLoading = filterQueryResults.some((result) => result.loading);

      if (!anyLoading) {
        const newFilterOptions: Record<
          string,
          Array<{ label: string; value: string }>
        > = {};

        filterQueryResults.forEach((result) => {
          if (result.error) {
            console.error(
              `Filter query failed for ${result.filterLabel}:`,
              result.error
            );
            // Fallback to predefined options if available
            const filter = config.lifecycleConfig!.filters!.find(
              (f) => f.label === result.filterLabel
            );
            if (filter?.options) {
              newFilterOptions[result.filterLabel] = filter.options;
            }
          } else if (result.data && result.data.length > 0) {
            const options: Array<{ label: string; value: string }> = [];

            result.data.forEach((row: any) => {
              // Generic dimension processing - derive labels and values from actual dimensions
              const dimensions = result.response?.query?.dimensions || [];

              if (dimensions.length === 1) {
                // Single dimension - use the dimension name as prefix
                const dimensionKey = dimensions[0];
                const dimensionValue = row[dimensionKey];
                if (dimensionValue) {
                  const dimensionName =
                    dimensionKey.split(".").pop() || dimensionKey;
                  const prefix =
                    dimensionName.charAt(0).toUpperCase() +
                    dimensionName.slice(1);
                  options.push({
                    label: `${prefix}: ${dimensionValue}`,
                    value: `${prefix}: ${dimensionValue}`,
                  });
                }
              } else if (dimensions.length === 2) {
                // Two dimensions - combine them with separator
                const [dim1, dim2] = dimensions;
                const val1 = row[dim1] || "";
                const val2 = row[dim2] || "";

                if (val1 && val2) {
                  const label = `${val1} - ${val2}`;
                  options.push({ label, value: label });
                } else if (val1) {
                  options.push({ label: val1, value: val1 });
                } else if (val2) {
                  options.push({ label: val2, value: val2 });
                }
              } else if (dimensions.length > 2) {
                // Multiple dimensions - join all non-empty values
                const values = dimensions
                  .map((dim: string) => row[dim])
                  .filter((val: any) => val)
                  .join(" - ");

                if (values) {
                  options.push({ label: values, value: values });
                }
              }
            });

            newFilterOptions[result.filterLabel] = options;
          } else {
            // Fallback to predefined options if available
            const filter = config.lifecycleConfig!.filters!.find(
              (f) => f.label === result.filterLabel
            );
            if (filter?.options) {
              newFilterOptions[result.filterLabel] = filter.options;
            }
          }
        });

        // Update filter options and mark as loaded
        if (Object.keys(newFilterOptions).length > 0) {
          setFilterOptions(newFilterOptions);
        }
        setFiltersLoaded(true);
      }
    }
  }, [config.chartType, config.lifecycleConfig?.filters, filtersLoaded]);

  // Combine results from all queries
  const allCubeData = cubeQueryResults.flatMap((result) => result.data);
  const allPreviousPeriodData = cubeQueryResults.flatMap(
    (result) => result.previousPeriodData
  );
  const isLoading =
    cubeQueryResults.some((result) => result.loading) ||
    filterQueryResults.some((result) => result.loading);
  const hasError =
    cubeQueryResults.some((result) => result.error) ||
    filterQueryResults.some((result) => result.error);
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
    // If no cube responses yet, return skeleton loader
    if (isLoading) {
      return <ChartLoadingSkeleton chartType={config.chartType} />;
    }

    // If no responses available, show empty state (except for lifecycle charts which handle their own data)
    if (!primaryResponse && config.chartType !== "lifecycle") {
      return (
        <div className="flex items-center justify-center h-full text-gray-500">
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
          <div className="flex items-center justify-center h-full text-gray-500">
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
                    // Process cube data through DataMorphingLayer with generic field mappings
                    const morphedCubeData = DataMorphingLayer.morphUnified(
                      cubeResult.response,
                      {
                        chartType: "lifecycle" as any,
                        chartConfig: {
                          fieldMappings: {
                            value1: {
                              measurePattern: /Weight/i,
                              unit: "kg",
                              displayName: "Weight",
                            },
                            value2: {
                              measurePattern: /Count/i,
                              unit: "",
                              displayName: "Count",
                            },
                            value3: {
                              measurePattern: /Yield/i,
                              unit: "%",
                              displayName: "Yield",
                            },
                            value4: {
                              measurePattern: /Status/i,
                              unit: "",
                              displayName: "Status",
                            },
                            value5: {
                              measurePattern: /LastUpdated/i,
                              unit: "",
                              displayName: "Last Updated",
                            },
                          },
                          cardConfig: {
                            id: cardConfig.id,
                            title: cardConfig.title,
                            metadata: {
                              lotId: `Lot: ${lifecycleConfig.lotNumber || "Unknown"}`,
                            },
                          },
                        },
                      }
                    );

                    // Extract data from morphed result
                    if (
                      morphedCubeData.data &&
                      Array.isArray(morphedCubeData.data)
                    ) {
                      const firstRecord = morphedCubeData.data[0];
                      if (firstRecord) {
                        // Use the generic structure from data morphing layer
                        cardData.values = firstRecord.values || {};
                        cardData.metadata = {
                          ...cardConfig.metadata, // Preserve original metadata including cardStyle
                          ...firstRecord.metadata,
                          lotId:
                            firstRecord.metadata?.lotId ||
                            `Lot: ${lifecycleConfig.lotNumber || "Unknown"}`,
                        };
                        cardData.anomalies = [];

                        // Set status from the data
                        if (firstRecord.values?.value4) {
                          cardData.status = firstRecord.values.value4;
                        }

                        // Calculate yield direction if yield value exists
                        const yieldValue = firstRecord.values?.value3;
                        if (typeof yieldValue === "number") {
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
                  if (dataSource.staticData.count && !cardData.values.value2) {
                    cardData.values.value2 = dataSource.staticData.count;
                  }
                  if (
                    dataSource.staticData.yield !== undefined &&
                    !cardData.values.value3
                  ) {
                    cardData.values.value3 = dataSource.staticData.yield;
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
        const yieldValue = cardData.values.value3;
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
            <div className="flex items-center justify-center h-full text-gray-500">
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
          />
        );

      case "advanced-metrics":
        if (!config.advancedMetricsConfig) {
          console.warn(
            "Advanced metrics chart type specified but no advancedMetricsConfig provided"
          );
          return (
            <div className="flex items-center justify-center h-full text-gray-500">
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
          />
        );

      case "data-table":
        if (!config.dataTableConfig) {
          console.warn(
            "Data table type specified but no dataTableConfig provided"
          );
          return (
            <div className="flex items-center justify-center h-full text-gray-500">
              Missing data table configuration
            </div>
          );
        }

        // Use static data if available, otherwise use morphed data
        const tableConfig = {
          ...config.dataTableConfig,
          columns: config.dataTableConfig.columns || morphedResult.data.columns,
          data: config.dataTableConfig.data || morphedResult.data.rows,
          loading: isLoading,
          error: hasError ? "One or more queries failed" : null,
        };

        return (
          <DataTable config={tableConfig} className={className} style={style} />
        );

      case "echarts" as any:
        return (
          <div className="flex items-center justify-center h-full text-gray-500">
            ECharts support coming soon
          </div>
        );

      default:
        return (
          <div className="flex items-center justify-center h-full text-gray-500">
            Unknown chart type: {config.chartType}
          </div>
        );
    }
  };

  // Show loading state if any Cube.js query is in progress
  if (isLoading) {
    return (
      <div
        ref={containerRef}
        className="w-full h-full"
        style={{
          backgroundColor:
            theme === "dark" ? "hsl(var(--background))" : "#ffffff",
          ...style,
        }}
      >
        <ChartLoadingSkeleton chartType={config.chartType} />
      </div>
    );
  }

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

  return (
    <div
      ref={containerRef}
      className="w-full h-full"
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
