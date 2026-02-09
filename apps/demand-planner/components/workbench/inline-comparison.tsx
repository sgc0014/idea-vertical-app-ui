import React, {
  useEffect,
  useRef,
  useMemo,
  useState,
  useCallback,
} from "react";
import * as echarts from "echarts";
import { useTheme } from "next-themes";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import {
  useComparisonData,
  ModelComparisonData,
} from "@/hooks/data-fetching/useComparisonData";
import { Award, Maximize2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface InlineComparisonProps {
  mlBuilderId: string;
  runIdentifierId: string;
  yrWkNb: string;
  aggregatedColumn: string;
}

interface ComparisonTableProps {
  models: ModelComparisonData[];
  tableDataByDate: Array<{
    date: string;
    actual: number | null;
    forecasts: (number | null)[];
  }>;
  height?: string;
  title?: string;
}

// Reusable table component
const ComparisonTable = ({
  models,
  tableDataByDate,
  height = "400px",
  title = "Forecast Data - All Models",
}: ComparisonTableProps) => {
  return (
    <div className="w-full">
      <div className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-2">
        {title}
      </div>
      <div
        className="w-full overflow-x-auto overflow-y-auto "
        style={{ height }}
      >
        <table className="w-full border-collapse">
          <thead className="sticky top-0 z-10">
            <tr className="border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 shadow-[0_2px_2px_-1px_rgba(0,0,0,0.1)] dark:shadow-[0_2px_2px_-1px_rgba(0,0,0,0.3)]">
              <th className="text-left py-2 px-3 text-xs font-semibold text-gray-700 dark:text-gray-300 border-r border-gray-200 dark:border-gray-700">
                Week
              </th>
              <th className="text-right py-2 px-3 text-xs font-semibold text-gray-700 dark:text-gray-300 border-r border-gray-200 dark:border-gray-700">
                Actual
              </th>
              <th
                colSpan={models.length}
                className="text-center py-2 px-3 text-xs font-semibold text-gray-700 dark:text-gray-300 border-b border-gray-200 dark:border-gray-700"
              >
                Forecast
              </th>
            </tr>
            <tr className="border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 shadow-[0_2px_2px_-1px_rgba(0,0,0,0.1)] dark:shadow-[0_2px_2px_-1px_rgba(0,0,0,0.3)]">
              <th className="text-left py-2 px-3 text-xs font-semibold text-gray-700 dark:text-gray-300 border-r border-gray-200 dark:border-gray-700"></th>
              <th className="text-right py-2 px-3 text-xs font-semibold text-gray-700 dark:text-gray-300 border-r border-gray-200 dark:border-gray-700"></th>
              {models.map((model) => (
                <th
                  key={model.model_name}
                  className="text-right py-2 px-3 text-xs font-semibold text-gray-700 dark:text-gray-300 border-r border-gray-200 dark:border-gray-700 last:border-r-0"
                >
                  <div className="flex items-center justify-end gap-1">
                    {model.model_name}
                    {model.is_best_model && (
                      <Award className="h-3 w-3 text-yellow-500" />
                    )}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {tableDataByDate.length > 0 ? (
              <>
                {tableDataByDate.map((row) => (
                  <tr
                    key={row.date}
                    className="border border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/50"
                  >
                    <td className="py-2 px-3 text-xs text-gray-600 dark:text-gray-400 border-r border-gray-200 dark:border-gray-700">
                      {row.date}
                    </td>
                    <td className="py-2 px-3 text-xs text-right text-gray-600 dark:text-gray-400 border-r border-gray-200 dark:border-gray-700">
                      {row.actual !== null ? row.actual.toLocaleString() : "-"}
                    </td>
                    {row.forecasts.map((forecast, modelIndex) => (
                      <td
                        key={`${row.date}-${modelIndex}`}
                        className="py-2 px-3 text-xs text-right text-gray-600 dark:text-gray-400 border-r border-gray-200 dark:border-gray-700 last:border-r-0"
                      >
                        {forecast !== null ? forecast.toLocaleString() : "-"}
                      </td>
                    ))}
                  </tr>
                ))}
                {/* Weighted Error Row */}
                <tr className="border border-gray-300 dark:border-gray-600 bg-gray-100 dark:bg-gray-900/50 font-semibold">
                  <td className="py-2 px-3 text-xs text-gray-700 dark:text-gray-300 border-r border-gray-200 dark:border-gray-700">
                    Weighted Error
                  </td>
                  <td className="py-2 px-3 text-xs text-right text-gray-700 dark:text-gray-300 border-r border-gray-200 dark:border-gray-700">
                    -
                  </td>
                  {models.map((model) => (
                    <td
                      key={`weighted-${model.model_name}`}
                      className="py-2 px-3 text-xs text-right text-gray-700 dark:text-gray-300 border-r border-gray-200 dark:border-gray-700 last:border-r-0"
                    >
                      {model.error_metrics?.weighted_score !== undefined
                        ? model.error_metrics.weighted_score.toFixed(1)
                        : "-"}
                    </td>
                  ))}
                </tr>
              </>
            ) : (
              <tr>
                <td
                  colSpan={2 + models.length}
                  className="py-8 text-center text-xs text-gray-500 dark:text-gray-400"
                >
                  No table data available
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default function InlineComparison({
  mlBuilderId,
  runIdentifierId,
  yrWkNb,
  aggregatedColumn,
}: InlineComparisonProps) {
  const chartRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const chartInstancesRef = useRef<Map<string, echarts.EChartsType>>(new Map());
  const { theme } = useTheme();

  const { data, isLoading, error } = useComparisonData({
    mlBuilderId,
    runIdentifierId,
    yrWkNb,
    aggregatedColumn,
    enabled: true,
  });

  const models = useMemo(() => {
    return data?.model_evaluations || [];
  }, [data]);

  const [selectedTab, setSelectedTab] = useState<string>("all");
  const [expandedDialogOpen, setExpandedDialogOpen] = useState(false);
  const expandedChartRef = useRef<HTMLDivElement>(null);
  const expandedChartInstanceRef = useRef<echarts.EChartsType | null>(null);

  // Update selected tab when data changes (default to best model)
  useEffect(() => {
    if (models && models.length > 0) {
      // Set to best model by default
      const bestIndex = models.findIndex((model) => model.is_best_model);
      const indexToSelect = bestIndex >= 0 ? bestIndex : 0;
      setSelectedTab(indexToSelect.toString());
    }
  }, [models]);

  // Get selected model data
  const selectedModel = useMemo(() => {
    if (!models || models.length === 0) return null;
    const index = parseInt(selectedTab);
    if (index < 0 || index >= models.length) return null;
    return models[index];
  }, [models, selectedTab]);

  // Prepare table data structure: dates as rows, models as columns
  const tableDataByDate = useMemo(() => {
    if (!models || models.length === 0) return [];

    // Get all unique dates from all models
    const allDates = new Set<string>();
    models.forEach((model) => {
      if (model.table_data) {
        model.table_data.forEach((row) => {
          allDates.add(row.date);
        });
      }
    });
    const sortedDates = Array.from(allDates).sort();

    // Create a map for each model: date -> {actual, forecast}
    const modelDataMaps = models.map((model) => {
      const map = new Map<string, { actual: number; forecast: number }>();
      if (model.table_data) {
        model.table_data.forEach((row) => {
          map.set(row.date, { actual: row.actual, forecast: row.forecast });
        });
      }
      return map;
    });

    // Build rows: for each date, get actual (same for all) and forecasts for each model
    return sortedDates.map((date) => {
      // Get actual from first model that has this date (all should have same actual)
      let actual: number | null = null;
      for (const map of modelDataMaps) {
        const data = map.get(date);
        if (data) {
          actual = data.actual;
          break;
        }
      }

      // Get forecasts for each model
      const forecasts = modelDataMaps.map((map) => {
        const data = map.get(date);
        return data ? data.forecast : null;
      });

      return {
        date,
        actual,
        forecasts,
      };
    });
  }, [models]);

  // Helper function to create line chart config for actual vs forecast (single model)
  const createBarChartConfig = useCallback(
    (model: ModelComparisonData) => {
      if (!model || !model.table_data || model.table_data.length === 0)
        return null;

      const dates = model.table_data.map((row) => row.date);
      const actualValues = model.table_data.map((row) => row.actual);
      const forecastValues = model.table_data.map((row) => row.forecast);

      const dataLength = dates.length;
      const hasManyDates = dataLength > 30;
      const hasVeryManyDates = dataLength > 100;

      // Calculate optimal label interval
      const calculateInterval = () => {
        if (dataLength <= 10) return 0; // Show all
        if (dataLength <= 30) return 1; // Show every other
        if (dataLength <= 60) return Math.floor(dataLength / 15); // Show ~15 labels
        if (dataLength <= 100) return Math.floor(dataLength / 20); // Show ~20 labels
        return Math.floor(dataLength / 25); // Show ~25 labels max
      };

      const labelInterval = calculateInterval();
      const shouldRotate = dataLength > 15;
      const showSymbols = !hasVeryManyDates; // Hide symbols for very large datasets

      // Build dataZoom configuration
      // Always enable inside zoom (for mouse wheel/drag and zoom buttons)
      // Only show slider for larger datasets
      const dataZoomConfig: any[] = [
        {
          type: "inside" as const,
          xAxisIndex: [0],
          start: hasManyDates
            ? Math.max(0, Math.floor(((dataLength - 50) / dataLength) * 100))
            : 0,
          end: 100,
        },
      ];

      // Add slider zoom for larger datasets
      if (hasManyDates) {
        dataZoomConfig.unshift({
          type: "slider" as const,
          show: true,
          xAxisIndex: [0],
          start: Math.max(
            0,
            Math.floor(((dataLength - 50) / dataLength) * 100)
          ),
          end: 100,
          height: 30,
          bottom: shouldRotate ? 10 : 5,
          handleStyle: {
            color: theme === "dark" ? "#6b7280" : "#9ca3af",
          },
          dataBackground: {
            areaStyle: {
              color:
                theme === "dark"
                  ? "rgba(75, 85, 99, 0.3)"
                  : "rgba(209, 213, 219, 0.3)",
            },
          },
          selectedDataBackground: {
            areaStyle: {
              color:
                theme === "dark"
                  ? "rgba(59, 130, 246, 0.5)"
                  : "rgba(59, 130, 246, 0.3)",
            },
          },
          textStyle: {
            color: theme === "dark" ? "#9ca3af" : "#6b7280",
          },
        });
      }

      const chartConfig: any = {
        tooltip: {
          trigger: "axis",
          axisPointer: {
            type: "line",
          },
          formatter: (params: any) => {
            let result = `<div style="margin-bottom: 4px;"><strong>${params[0].axisValue}</strong></div>`;
            params.forEach((param: any) => {
              const value = param.value.toLocaleString(undefined, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              });
              result += `<div style="margin-top: 4px;">
                <span style="display:inline-block;margin-right:5px;border-radius:10px;width:10px;height:10px;background-color:${param.color};"></span>
                ${param.seriesName}: <strong>${value}</strong>
              </div>`;
            });
            return result;
          },
        },
        legend: {
          data: ["Actual", "Forecast"],
          orient: "horizontal",
          top: 10,
          left: "center",
          itemGap: 20,
          textStyle: {
            color: theme === "dark" ? "#e5e7eb" : "#374151",
            fontSize: 12,
          },
        },
        grid: {
          left: "3%",
          right: "4%",
          bottom: hasManyDates ? (shouldRotate ? "20%" : "15%") : "10%",
          top: "15%",
          containLabel: true,
        },
        xAxis: {
          type: "category",
          data: dates,
          axisLabel: {
            color: theme === "dark" ? "#9ca3af" : "#6b7280",
            rotate: shouldRotate ? 45 : 0,
            interval: labelInterval,
            formatter: (value: string) => {
              // Truncate long date strings if needed
              if (value.length > 12 && shouldRotate) {
                return value.substring(0, 10) + "...";
              }
              return value;
            },
          },
          axisLine: {
            lineStyle: {
              color: theme === "dark" ? "#374151" : "#d1d5db",
            },
          },
        },
        yAxis: {
          type: "value",
          axisLabel: {
            color: theme === "dark" ? "#9ca3af" : "#6b7280",
            formatter: (value: number) => {
              return value.toLocaleString(undefined, {
                minimumFractionDigits: 0,
                maximumFractionDigits: 0,
              });
            },
          },
          axisLine: {
            lineStyle: {
              color: theme === "dark" ? "#374151" : "#d1d5db",
            },
          },
          splitLine: {
            lineStyle: {
              color: theme === "dark" ? "#374151" : "#e5e7eb",
              type: "dashed",
            },
          },
        },
        series: [
          {
            name: "Actual",
            type: "line",
            data: actualValues,
            itemStyle: {
              color: "#10b981", // green
            },
            lineStyle: {
              width: 2,
            },
            symbol: showSymbols ? "circle" : "none",
            symbolSize: 4,
            large: hasVeryManyDates, // Enable large mode for performance
            largeThreshold: 100,
          },
          {
            name: "Forecast",
            type: "line",
            data: forecastValues,
            itemStyle: {
              color: "#3b82f6", // blue
            },
            lineStyle: {
              width: 2,
            },
            symbol: showSymbols ? "circle" : "none",
            symbolSize: 4,
            large: hasVeryManyDates, // Enable large mode for performance
            largeThreshold: 100,
          },
        ],
        backgroundColor: theme === "dark" ? "transparent" : "#ffffff",
        dataZoom: dataZoomConfig,
      };

      return chartConfig;
    },
    [theme]
  );

  // Helper function to create line chart config for all models (actual vs forecast)
  const createGroupedBarChartConfig = useCallback(() => {
    if (!models || models.length === 0) {
      console.warn("createGroupedBarChartConfig: No models available");
      return null;
    }

    // Get all unique dates from all models
    const allDates = new Set<string>();
    models.forEach((model) => {
      if (model.table_data) {
        model.table_data.forEach((row) => {
          allDates.add(row.date);
        });
      }
    });
    const sortedDates = Array.from(allDates).sort();

    if (sortedDates.length === 0) {
      return null;
    }

    const modelColors = [
      "#10b981", // green
      "#3b82f6", // blue
      "#f59e0b", // amber
      "#ef4444", // red
      "#8b5cf6", // purple
      "#06b6d4", // cyan
      "#ec4899", // pink
      "#14b8a6", // teal
    ];

    const series: any[] = [];
    let actualSeriesAdded = false;

    models.forEach((model, modelIndex) => {
      if (!model.table_data || model.table_data.length === 0) return;

      const color = modelColors[modelIndex % modelColors.length];

      // Create maps for quick lookup
      const actualMap = new Map<string, number>();
      const forecastMap = new Map<string, number>();

      model.table_data.forEach((row) => {
        actualMap.set(row.date, row.actual);
        forecastMap.set(row.date, row.forecast);
      });

      // Build data arrays aligned with sortedDates
      const actualValues = sortedDates.map(
        (date) => actualMap.get(date) ?? null
      );
      const forecastValues = sortedDates.map(
        (date) => forecastMap.get(date) ?? null
      );

      // Add Actual series only once (all models have the same actual for the same day)
      if (!actualSeriesAdded) {
        series.push({
          name: "Actual",
          type: "line",
          data: actualValues,
          itemStyle: {
            color: "#10b981", // green
          },
          lineStyle: {
            width: 2,
            type: "solid",
          },
          symbol: "circle",
          symbolSize: 4,
          large: false, // Will be set after series array is built
          largeThreshold: 100,
        });
        actualSeriesAdded = true;
      }

      // Add Forecast series for this model
      series.push({
        name: `${model.model_name} - Forecast`,
        type: "line",
        data: forecastValues,
        itemStyle: {
          color: color,
        },
        lineStyle: {
          width: 2,
          type: "dashed",
        },
        symbol: "circle",
        symbolSize: 4,
        large: false, // Will be set after series array is built
        largeThreshold: 100,
      });
    });

    if (series.length === 0) {
      return null;
    }

    const dataLength = sortedDates.length;
    const hasManyDates = dataLength > 30;
    const hasVeryManyDates = dataLength > 100;

    // Calculate optimal label interval
    const calculateInterval = () => {
      if (dataLength <= 7) return 0; // Show all
      if (dataLength <= 10) return 1; // Show all
      if (dataLength <= 30) return 1; // Show every other
      if (dataLength <= 60) return Math.floor(dataLength / 15); // Show ~15 labels
      if (dataLength <= 100) return Math.floor(dataLength / 20); // Show ~20 labels
      return Math.floor(dataLength / 25); // Show ~25 labels max
    };

    const labelInterval = calculateInterval();
    const shouldRotate = dataLength > 15;
    const showSymbols = !hasVeryManyDates; // Hide symbols for very large datasets

    // Update series to handle large datasets
    series.forEach((s) => {
      if (!showSymbols) {
        s.symbol = "none";
      }
      s.large = hasVeryManyDates;
    });

    // Build dataZoom configuration
    // Always enable inside zoom (for mouse wheel/drag and zoom buttons)
    // Only show slider for larger datasets
    const dataZoomConfig: any[] = [
      {
        type: "inside" as const,
        xAxisIndex: [0],
        start: hasManyDates
          ? Math.max(0, Math.floor(((dataLength - 50) / dataLength) * 100))
          : 0,
        end: 100,
      },
    ];

    // Add slider zoom for larger datasets
    if (hasManyDates) {
      dataZoomConfig.unshift({
        type: "slider" as const,
        show: true,
        xAxisIndex: [0],
        start: Math.max(0, Math.floor(((dataLength - 50) / dataLength) * 100)),
        end: 100,
        height: 30,
        bottom: shouldRotate ? 10 : 5,
        handleStyle: {
          color: theme === "dark" ? "#6b7280" : "#9ca3af",
        },
        dataBackground: {
          areaStyle: {
            color:
              theme === "dark"
                ? "rgba(75, 85, 99, 0.3)"
                : "rgba(209, 213, 219, 0.3)",
          },
        },
        selectedDataBackground: {
          areaStyle: {
            color:
              theme === "dark"
                ? "rgba(59, 130, 246, 0.5)"
                : "rgba(59, 130, 246, 0.3)",
          },
        },
        textStyle: {
          color: theme === "dark" ? "#9ca3af" : "#6b7280",
        },
      });
    }

    const chartConfig: any = {
      tooltip: {
        trigger: "axis",
        axisPointer: {
          type: "line",
        },
        formatter: (params: any) => {
          let result = `<div style="margin-bottom: 4px;"><strong>${params[0].axisValue}</strong></div>`;

          // Find the first Actual value (all models have the same actual for the same day)
          let actualValue: number | null = null;
          let actualColor: string | null = null;
          const forecastParams: any[] = [];

          params.forEach((param: any) => {
            if (param.value !== null) {
              if (param.seriesName === "Actual") {
                // Store the actual value (only one Actual series exists)
                actualValue = param.value;
                actualColor = param.color;
              } else if (param.seriesName.includes(" - Forecast")) {
                // Collect all forecast values
                forecastParams.push(param);
              }
            }
          });

          // Show Actual value once
          if (actualValue !== null) {
            const value =
              typeof actualValue === "number"
                ? (actualValue as number)?.toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })
                : "-";
            result += `<div style="margin-top: 4px;">
              <span style="display:inline-block;margin-right:5px;border-radius:10px;width:10px;height:10px;background-color:${actualColor};"></span>
              Actual: <strong>${value}</strong>
            </div>`;
          }

          // Show all Forecast values
          forecastParams.forEach((param: any) => {
            const value = param.value.toLocaleString(undefined, {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            });
            result += `<div style="margin-top: 4px;">
              <span style="display:inline-block;margin-right:5px;border-radius:10px;width:10px;height:10px;background-color:${param.color};"></span>
              ${param.seriesName}: <strong>${value}</strong>
            </div>`;
          });

          return result;
        },
      },
      legend: {
        data: series.map((s) => s.name),
        orient: "horizontal",
        top: 10,
        left: "center",
        itemGap: 8,
        itemWidth: 25,
        itemHeight: 14,
        textStyle: {
          color: theme === "dark" ? "#e5e7eb" : "#374151",
          fontSize: 11,
        },
        type: "scroll",
      },
      grid: {
        left: "3%",
        right: "4%",
        bottom: hasManyDates ? (shouldRotate ? "20%" : "15%") : "10%",
        top: series.length > 6 ? "25%" : "20%",
        containLabel: true,
      },
      xAxis: {
        type: "category",
        data: sortedDates,
        axisLabel: {
          color: theme === "dark" ? "#9ca3af" : "#6b7280",
          rotate: shouldRotate ? 45 : 0,
          interval: labelInterval,
          formatter: (value: string) => {
            // Truncate long date strings if needed
            if (value.length > 12 && shouldRotate) {
              return value.substring(0, 10) + "...";
            }
            return value;
          },
        },
        axisLine: {
          lineStyle: {
            color: theme === "dark" ? "#374151" : "#d1d5db",
          },
        },
      },
      yAxis: {
        type: "value",
        axisLabel: {
          color: theme === "dark" ? "#9ca3af" : "#6b7280",
          formatter: (value: number) => {
            return value.toLocaleString(undefined, {
              minimumFractionDigits: 0,
              maximumFractionDigits: 0,
            });
          },
        },
        axisLine: {
          lineStyle: {
            color: theme === "dark" ? "#374151" : "#d1d5db",
          },
        },
        splitLine: {
          lineStyle: {
            color: theme === "dark" ? "#374151" : "#e5e7eb",
            type: "dashed",
          },
        },
      },
      series: series,
      backgroundColor: theme === "dark" ? "transparent" : "#ffffff",
      dataZoom: dataZoomConfig,
    };

    return chartConfig;
  }, [models, theme]);

  // Initialize chart for a specific model or all models
  const initializeChart = useCallback(
    (modelIndex: string, model?: ModelComparisonData) => {
      const chartContainer = chartRefs.current.get(modelIndex);
      if (!chartContainer) return;

      const existingInstance = chartInstancesRef.current.get(modelIndex);
      if (existingInstance) {
        existingInstance.dispose();
        chartInstancesRef.current.delete(modelIndex);
      }

      let retryCount = 0;
      const maxRetries = 10;

      const initChart = () => {
        const container = chartRefs.current.get(modelIndex);
        if (!container) {
          if (retryCount < maxRetries) {
            retryCount++;
            setTimeout(initChart, 100);
          }
          return;
        }

        const rect = container.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) {
          if (retryCount < maxRetries) {
            retryCount++;
            setTimeout(initChart, 100);
          }
          return;
        }

        // Get chart config fresh each time
        let chartConfig;
        if (modelIndex === "all") {
          chartConfig = createGroupedBarChartConfig();
        } else if (model) {
          chartConfig = createBarChartConfig(model);
        } else {
          return;
        }

        if (!chartConfig) return;

        try {
          const chartInstance = echarts.init(
            container,
            theme === "dark" ? "dark" : undefined
          );
          chartInstancesRef.current.set(modelIndex, chartInstance);

          chartInstance.setOption(chartConfig, {
            notMerge: true,
          });

          // Set up ResizeObserver for this chart container
          const resizeObserver = new ResizeObserver(() => {
            setTimeout(() => {
              const instance = chartInstancesRef.current.get(modelIndex);
              if (instance) {
                instance.resize();
              }
            }, 100);
          });
          resizeObserver.observe(container);

          setTimeout(() => {
            const instance = chartInstancesRef.current.get(modelIndex);
            if (instance) {
              instance.resize();
            }
          }, 100);
        } catch (error) {
          console.error(
            `Error initializing chart for model ${modelIndex}:`,
            error
          );
        }
      };

      setTimeout(() => {
        requestAnimationFrame(initChart);
      }, 200);
    },
    [theme, createBarChartConfig, createGroupedBarChartConfig]
  );

  // Update chart when selected tab changes
  useEffect(() => {
    if (!models || models.length === 0) return;

    // Use a delay to ensure DOM is ready, especially for tab switching
    const timer = setTimeout(() => {
      const chartContainer = chartRefs.current.get(selectedTab);
      if (!chartContainer) {
        // Container not ready yet, try again
        return;
      }

      const existingInstance = chartInstancesRef.current.get(selectedTab);
      if (!existingInstance) {
        // Initialize new chart
        if (selectedTab === "all") {
          initializeChart("all");
        } else if (selectedModel) {
          initializeChart(selectedTab, selectedModel);
        }
      } else {
        // Update existing chart
        let chartConfig;
        if (selectedTab === "all") {
          chartConfig = createGroupedBarChartConfig();
        } else if (selectedModel) {
          chartConfig = createBarChartConfig(selectedModel);
        }

        if (chartConfig) {
          existingInstance.setOption(chartConfig, {
            notMerge: true,
          });
          setTimeout(() => {
            existingInstance.resize();
          }, 100);
        }
      }
    }, 150);

    return () => clearTimeout(timer);
  }, [
    selectedTab,
    selectedModel,
    models,
    initializeChart,
    createBarChartConfig,
    createGroupedBarChartConfig,
  ]);

  // Reinitialize all charts when theme changes
  useEffect(() => {
    if (!models || models.length === 0) return;

    chartInstancesRef.current.forEach((instance, modelIndex) => {
      instance.dispose();
      chartInstancesRef.current.delete(modelIndex);
      setTimeout(() => {
        if (modelIndex === "all") {
          if (chartRefs.current.get("all")) {
            initializeChart("all");
          }
        } else {
          const index = parseInt(modelIndex);
          if (models[index] && chartRefs.current.get(modelIndex)) {
            initializeChart(modelIndex, models[index]);
          }
        }
      }, 50);
    });
  }, [theme, models, initializeChart]);

  // Initialize chart in expanded dialog
  useEffect(() => {
    if (!expandedDialogOpen) {
      // Cleanup when dialog closes
      if (expandedChartInstanceRef.current) {
        expandedChartInstanceRef.current.dispose();
        expandedChartInstanceRef.current = null;
      }
      return;
    }

    // Dispose existing instance
    if (expandedChartInstanceRef.current) {
      expandedChartInstanceRef.current.dispose();
      expandedChartInstanceRef.current = null;
    }

    // Get chart config based on selected tab
    let chartConfig;
    if (selectedTab === "all") {
      chartConfig = createGroupedBarChartConfig();
    } else {
      const index = parseInt(selectedTab);
      if (index >= 0 && index < models.length) {
        chartConfig = createBarChartConfig(models[index]);
      }
    }

    if (!chartConfig) return;

    let retryCount = 0;
    const maxRetries = 20;

    const initChart = () => {
      const container = expandedChartRef.current;
      if (!container) {
        if (retryCount < maxRetries) {
          retryCount++;
          setTimeout(initChart, 100);
        }
        return;
      }

      const rect = container.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) {
        if (retryCount < maxRetries) {
          retryCount++;
          setTimeout(initChart, 100);
        }
        return;
      }

      try {
        const chartInstance = echarts.init(
          container,
          theme === "dark" ? "dark" : undefined
        );
        expandedChartInstanceRef.current = chartInstance;

        chartInstance.setOption(chartConfig, {
          notMerge: true,
        });

        // Set up ResizeObserver
        const resizeObserver = new ResizeObserver(() => {
          setTimeout(() => {
            if (expandedChartInstanceRef.current) {
              expandedChartInstanceRef.current.resize();
            }
          }, 100);
        });
        resizeObserver.observe(container);

        setTimeout(() => {
          if (expandedChartInstanceRef.current) {
            expandedChartInstanceRef.current.resize();
          }
        }, 200);
      } catch (error) {
        console.error("Error initializing expanded chart:", error);
      }
    };

    // Start initialization with a delay to ensure dialog is rendered
    const timer = setTimeout(() => {
      requestAnimationFrame(initChart);
    }, 300);

    return () => {
      clearTimeout(timer);
      if (expandedChartInstanceRef.current) {
        expandedChartInstanceRef.current.dispose();
        expandedChartInstanceRef.current = null;
      }
    };
  }, [
    expandedDialogOpen,
    selectedTab,
    models,
    theme,
    createBarChartConfig,
    createGroupedBarChartConfig,
  ]);

  // Re-initialize inline "all" chart when dialog closes (fixes chart disappearing)
  const prevExpandedRef = useRef(false);
  useEffect(() => {
    const wasOpen = prevExpandedRef.current;
    prevExpandedRef.current = expandedDialogOpen;

    if (wasOpen && !expandedDialogOpen && selectedTab === "all") {
      // Dialog just closed - re-initialize the inline "all" chart
      const timer = setTimeout(() => {
        const container = chartRefs.current.get("all");
        if (container) {
          const existingInstance = chartInstancesRef.current.get("all");
          if (existingInstance) {
            existingInstance.dispose();
            chartInstancesRef.current.delete("all");
          }
          initializeChart("all");
        }
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [expandedDialogOpen, selectedTab, initializeChart]);

  // Cleanup on unmount
  useEffect(() => {
    const instances = new Map(chartInstancesRef.current);
    const chartInstances = chartInstancesRef.current;
    const chartRefsMap = chartRefs.current;

    return () => {
      instances.forEach((instance) => {
        instance.dispose();
      });

      chartInstances.clear();

      chartRefsMap.clear();
    };
  }, []);

  if (isLoading) {
    return (
      <div className="mt-4 border rounded-md">
        <div className="p-4 space-y-4">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-[300px] w-full" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-8 text-gray-500 dark:text-gray-400 text-sm">
        No comparison data available
      </div>
    );
  }

  if (!models || models.length === 0) {
    return null;
  }

  return (
    <div className="mt-4 w-full">
      <div className="border rounded-md">
        <Tabs
          value={selectedTab}
          onValueChange={(value) => setSelectedTab(value)}
        >
          <TabsList className="w-full justify-start overflow-x-auto border-b">
            <TabsTrigger value="all" className="flex items-center gap-2">
              All Models
            </TabsTrigger>
            {models.map((model, index) => (
              <TabsTrigger
                key={model.model_name}
                value={index.toString()}
                className="flex items-center gap-2"
              >
                {model.model_name}
                {model.is_best_model && (
                  <Award className="h-3 w-3 text-yellow-500" />
                )}
              </TabsTrigger>
            ))}
          </TabsList>

          {/* All Models Tab */}
          <TabsContent value="all">
            <div className="p-4">
              <div className="flex items-center justify-between mb-4">
                <div className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                  All Models - Actual vs Forecast Comparison
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setExpandedDialogOpen(true)}
                  className="h-7 px-2"
                  title="Expand"
                >
                  <Maximize2 className="h-3 w-3" />
                </Button>
              </div>

              {/* Chart and Table Side by Side */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Chart */}
                <div className="w-full">
                  <div className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-2">
                    Chart
                  </div>
                  <div
                    ref={(el) => {
                      if (el) {
                        chartRefs.current.set("all", el);
                      } else {
                        const instance = chartInstancesRef.current.get("all");
                        if (instance) {
                          instance.dispose();
                          chartInstancesRef.current.delete("all");
                        }
                        chartRefs.current.delete("all");
                      }
                    }}
                    style={{
                      width: "100%",
                      height: "400px",
                      minHeight: "400px",
                    }}
                    className="w-full"
                  ></div>
                </div>

                {/* Table View */}
                <ComparisonTable
                  models={models}
                  tableDataByDate={tableDataByDate}
                  height="400px"
                />
              </div>
            </div>
          </TabsContent>

          {/* Individual Model Tabs */}
          {models.map((model, index) => {
            const modelIndex = index.toString();

            return (
              <TabsContent key={model.model_name} value={modelIndex}>
                <div className="space-y-4 p-4">
                  {/* Model Metrics */}
                  <div className="flex flex-wrap items-center gap-4 p-3 bg-gray-50 dark:bg-gray-800/50 rounded-lg">
                    {model.is_best_model && (
                      <Badge
                        variant="default"
                        className="bg-yellow-500 text-white"
                      >
                        <Award className="h-3 w-3 mr-1" />
                        Best Model
                      </Badge>
                    )}
                    {model.error_metrics?.WAPE && (
                      <div className="text-xs text-gray-600 dark:text-gray-400">
                        <span className="font-semibold">WAPE:</span>{" "}
                        {model.error_metrics?.WAPE?.toFixed(2)}%
                      </div>
                    )}
                    {model.error_metrics?.MAPE && (
                      <div className="text-xs text-gray-600 dark:text-gray-400">
                        <span className="font-semibold">MAPE:</span>{" "}
                        {model.error_metrics?.MAPE?.toFixed(2)}%
                      </div>
                    )}
                    {model.error_metrics?.RMSE && (
                      <div className="text-xs text-gray-600 dark:text-gray-400">
                        <span className="font-semibold">RMSE:</span>{" "}
                        {model.error_metrics?.RMSE?.toFixed(2)}
                      </div>
                    )}
                    {model.error_metrics?.Bias && (
                      <div className="text-xs text-gray-600 dark:text-gray-400">
                        <span className="font-semibold">Bias:</span>{" "}
                        {model.error_metrics?.Bias?.toFixed(2)}
                      </div>
                    )}
                    {model.error_metrics?.weighted_score && (
                      <div className="text-xs text-gray-600 dark:text-gray-400">
                        <span className="font-semibold">Weighted Score:</span>{" "}
                        {model.error_metrics?.weighted_score?.toFixed(2)}
                      </div>
                    )}
                  </div>

                  {/* Chart View Only */}
                  <div className="w-full">
                    <div className="flex items-center justify-between mb-2">
                      <div className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                        Actual vs Forecast
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setSelectedTab(modelIndex);
                          setExpandedDialogOpen(true);
                        }}
                        className="h-7 px-2"
                        title="Expand"
                      >
                        <Maximize2 className="h-3 w-3" />
                      </Button>
                    </div>
                    <div
                      ref={(el) => {
                        if (el) {
                          chartRefs.current.set(modelIndex, el);
                          if (modelIndex === selectedTab) {
                            setTimeout(() => {
                              initializeChart(modelIndex, model);
                            }, 100);
                          }
                        } else {
                          const instance =
                            chartInstancesRef.current.get(modelIndex);
                          if (instance) {
                            instance.dispose();
                            chartInstancesRef.current.delete(modelIndex);
                          }
                          chartRefs.current.delete(modelIndex);
                        }
                      }}
                      style={{
                        width: "100%",
                        height: "400px",
                        minHeight: "400px",
                      }}
                      className="w-full"
                    />
                  </div>
                </div>
              </TabsContent>
            );
          })}
        </Tabs>
      </div>

      {/* Expanded Dialog */}
      <Dialog open={expandedDialogOpen} onOpenChange={setExpandedDialogOpen}>
        <DialogContent size="lg" className="max-w-[95vw] max-h-[95vh]">
          <DialogHeader>
            <DialogTitle>
              {selectedTab === "all"
                ? "All Models - Actual vs Forecast Comparison"
                : models[parseInt(selectedTab)]?.model_name
                  ? `${models[parseInt(selectedTab)].model_name} - Actual vs Forecast`
                  : "Chart"}
            </DialogTitle>
          </DialogHeader>
          <div className="overflow-y-auto max-h-[calc(95vh-120px)]">
            {selectedTab === "all" ? (
              /* Chart and Table Side by Side for All Models */
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Chart */}
                <div className="w-full">
                  <div className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-2">
                    Chart
                  </div>
                  <div
                    ref={expandedChartRef}
                    style={{
                      width: "100%",
                      height: "600px",
                      minHeight: "600px",
                    }}
                    className="w-full"
                  />
                </div>

                {/* Table */}
                <ComparisonTable
                  models={models}
                  tableDataByDate={tableDataByDate}
                  height="600px"
                />
              </div>
            ) : (
              /* Chart Only for Individual Models */
              <div className="w-full">
                <div
                  ref={expandedChartRef}
                  style={{
                    width: "100%",
                    height: "600px",
                    minHeight: "600px",
                  }}
                  className="w-full"
                />
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
