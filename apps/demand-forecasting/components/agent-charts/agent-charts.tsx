import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useAgentCharts } from '@/hooks/data-fetching/useAgentCharts';
import { ChartContextMenu } from '../charts/chart-context-menu';
import { ChartRenderer } from '../charts/chart-renderer';
import { CHART_TYPES } from '@/utilities/constants';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select/select';
import { ChartSkeleton } from '../charts/chart-skeleton';
import { isEmpty, isUndefined } from 'lodash';

interface AgentChartsProps {
  showFilter: boolean;
  setShowFilter: React.Dispatch<React.SetStateAction<boolean>>;
  showEdit: boolean;
  setShowEdit: React.Dispatch<React.SetStateAction<boolean>>;
  agentId: string;
  sessionId: string;
  processId: string;
  userMessage: string;
  stepOutput: string;
  tableDataHtml?: string;
}

export const AgentCharts: React.FC<AgentChartsProps> = ({
  showFilter,
  setShowFilter,
  showEdit,
  agentId,
  sessionId,
  processId,
  userMessage,
  stepOutput,
  tableDataHtml,
}) => {
  const {
    data: chartConfigs,
    isLoading,
    chartConfigOverrides,
  } = useAgentCharts(agentId, sessionId, processId, userMessage, stepOutput, tableDataHtml);
  const [selectedCategories, setSelectedCategories] = useState<{ [key: string]: boolean }>({});
  const [pendingSelection, setPendingSelection] = useState<{ [key: string]: boolean }>({});
  const chartInstanceRef = useRef<echarts.EChartsType | null>(null);
  const [chartType, setChartType] = useState<string>('bar');
  const [xAxis, setXAxis] = useState<string>('');
  const [yAxis, setYAxis] = useState<string>('');
  const [stackedGroup, setStackedGroup] = useState<string>('');

  // Reset all configurations when chart type changes
  useEffect(() => {
    // Reset all state values
    setXAxis('');
    setYAxis('');
    setStackedGroup('');
    setSelectedCategories({});
    setPendingSelection({});

    // Reset chart instance if it exists
    if (chartInstanceRef.current) {
      chartInstanceRef.current.clear();
    }
  }, [chartType]);

  const availableChartTypes = useMemo(() => {
    if (isUndefined(chartConfigs) || isEmpty(chartConfigs)) return [];

    return (
      chartConfigs
        ?.filter((config: any) => config?.chartConfig)
        ?.map((config: any) => config?.type) || []
    );
  }, [chartConfigs]);

  // Get current chart config based on selected type
  const currentChartConfig = useMemo(() => {
    if (isUndefined(chartConfigs) || isEmpty(chartConfigs)) return null;
    const config = chartConfigs?.find((c: any) => c.type === chartType);
    if (!config) return null;

    if (chartType === CHART_TYPES.PIE) {
      config.settingsConfig['xAxis'] = config.settingsConfig.categories;
      config.settingsConfig['yAxis'] = config.settingsConfig.values;
    }

    // For pie charts, return the original chart config without settingsConfig modifications
    //   if (chartType === CHART_TYPES.PIE) {
    //     return {
    //       ...config.chartConfig,
    //       series: [
    //         {
    //           ...config.chartConfig.series[0],
    //           label: {
    //             show: false,
    //           },
    //           labelLine: {
    //             show: false,
    //           },
    //         },
    //       ],
    //     };
    //   }

    const category = config.settingsConfig?.categories?.find((cat: any) => cat.name === xAxis);
    const value = config.settingsConfig?.values?.find((val: any) => val.name === yAxis);

    const seriesData = category?.values?.map((name: any, index: any) => ({
      name: name,
      value: value?.values[index] || 0,
    }));

    if (chartType === CHART_TYPES.PIE) {
      return {
        ...config.chartConfig,
        legend: {
          ...config.chartConfig.legend[0],
          orient: 'vertical',
          left: 'left',
        },

        series: [
          {
            ...config.chartConfig.series[0],
            name: yAxis,
            data: seriesData,
            label: {
              show: false,
            },
            labelLine: {
              show: false,
            },
          },
        ],
      };
    }

    // Get the selected x-axis values from settingsConfig
    const selectedXAxis = config.settingsConfig?.xAxis?.find((x: any) => x.name === xAxis);
    const xAxisValues = selectedXAxis?.values || [];

    // Get the selected y-axis values from settingsConfig
    const selectedYAxis = config.settingsConfig?.yAxis?.find((y: any) => y.name === yAxis);
    const yAxisValues = selectedYAxis?.values || [];

    if (chartType === CHART_TYPES.BAR || chartType === CHART_TYPES.LINE) {
      return {
        ...config.chartConfig,
        xAxis: config.chartConfig.xAxis?.map((axis: any) => ({
          ...axis,
          data: xAxisValues,
        })),
        series:
          yAxis === 'All'
            ? config.settingsConfig?.yAxis?.map((y: any) => ({
                ...config.chartConfig.series[0],
                name: y.name,
                data: y.values,
              }))
            : [
                {
                  ...config.chartConfig.series[0],
                  name: yAxis,
                  data: yAxisValues,
                },
              ],
      };
    }

    if (chartType === CHART_TYPES.STACKED_BAR) {
      return {
        ...config.chartConfig,
        xAxis: config.chartConfig.xAxis?.map((axis: any) => ({
          ...axis,
          data: xAxisValues,
        })),
        series:
          yAxis === 'All'
            ? config.settingsConfig?.yAxis?.map((y: any) => ({
                ...config.chartConfig.series[0],
                name: y.name,
                data: y.values,
              }))
            : [
                {
                  ...config.chartConfig.series[0],
                  name: yAxis,
                  data: yAxisValues,
                },
              ],
      };
    }

    return config.chartConfig;
  }, [chartConfigs, chartType, xAxis, yAxis]);

  // Get available x-axis options from settingsConfig
  const availableXAxisOptions = useMemo(() => {
    if (isUndefined(chartConfigs) || isEmpty(chartConfigs)) return [];
    const config = chartConfigs?.find((c: any) => c.type === chartType);
    if (!config?.settingsConfig?.xAxis) return [];
    return config.settingsConfig.xAxis.map((axis: any) => axis.name);
  }, [chartConfigs, chartType]);

  // Get available y-axis options from settingsConfig
  const availableYAxisOptions = useMemo(() => {
    if (isUndefined(chartConfigs) || isEmpty(chartConfigs)) return [];
    const config = chartConfigs?.find((c: any) => c.type === chartType);
    if (!config?.settingsConfig?.yAxis) return [];

    const options = config.settingsConfig.yAxis.map((axis: any) => axis.name);
    if (chartType === CHART_TYPES.PIE) return options;
    return options.length > 1 ? [...options, 'All'] : options;
  }, [chartConfigs, chartType]);

  // Get available stacked group options from settingsConfig
  const availableStackedGroupOptions = useMemo(() => {
    if (isUndefined(chartConfigs) || isEmpty(chartConfigs)) return [];
    const config = chartConfigs?.find((c: any) => c.type === chartType);
    if (!config?.settingsConfig?.stackedGroups) return [];
    return config.settingsConfig.stackedGroups.map((group: any) => group.name);
  }, [chartConfigs, chartType]);

  // Check if current chart config has specific settings
  const hasXAxisConfig = useMemo(() => {
    if (isUndefined(chartConfigs) || isEmpty(chartConfigs)) return false;
    const config = chartConfigs?.find((c: any) => c.type === chartType);
    return !!config?.settingsConfig?.xAxis;
  }, [chartConfigs, chartType]);

  const hasYAxisConfig = useMemo(() => {
    if (isUndefined(chartConfigs) || isEmpty(chartConfigs)) return false;
    const config = chartConfigs?.find((c: any) => c.type === chartType);
    return !!config?.settingsConfig?.yAxis;
  }, [chartConfigs, chartType]);

  // Check if current chart config has stacked groups
  const hasStackedGroupConfig = useMemo(() => {
    if (isUndefined(chartConfigs) || isEmpty(chartConfigs)) return false;
    const config = chartConfigs?.find((c: any) => c.type === chartType);
    return !!config?.settingsConfig?.stackedGroups;
  }, [chartConfigs, chartType]);

  // Set initial x-axis value when chart type changes
  useEffect(() => {
    if (availableXAxisOptions.length > 0) {
      setXAxis(availableXAxisOptions[0]);
    }
  }, [chartType, availableXAxisOptions]);

  // Set initial y-axis value when chart type changes
  useEffect(() => {
    if (availableYAxisOptions.length > 0) {
      if (chartType === CHART_TYPES.STACKED_BAR) {
        setYAxis('All');
      } else {
        // Use the first option (index 0) as default for other chart types
        setYAxis(availableYAxisOptions[0]);
      }
    }
  }, [chartType, availableYAxisOptions]);

  // Set initial stacked group value when chart type changes
  useEffect(() => {
    if (availableStackedGroupOptions.length > 0) {
      setStackedGroup(availableStackedGroupOptions[0]);
    }
  }, [chartType, availableStackedGroupOptions]);

  // Get legend categories from chartConfig based on selected y-axis/category
  const legendCategories = useMemo(() => {
    if (
      !currentChartConfig ||
      !currentChartConfig.legend ||
      !Array.isArray(currentChartConfig.legend)
    )
      return [];
    const categories = currentChartConfig.legend[0]?.data || [];

    if (yAxis === 'All') return categories;

    if (yAxis && categories.includes(yAxis)) return [yAxis];

    return categories.length > 0 ? [categories[0]] : [];
  }, [currentChartConfig, yAxis]);

  // Get x-axis name from config
  const xAxisName = useMemo(() => {
    if (
      !currentChartConfig ||
      !currentChartConfig.xAxis ||
      !Array.isArray(currentChartConfig.xAxis)
    )
      return '';
    return currentChartConfig.xAxis[0]?.name || '';
  }, [currentChartConfig]);

  useEffect(() => {
    if (xAxisName) {
      setXAxis(xAxisName);
    }
  }, [xAxisName]);

  React.useEffect(
    () => {
      if (legendCategories.length > 0) {
        const initial: { [key: string]: boolean } = {};
        legendCategories.forEach((cat: string) => {
          initial[cat] = true;
        });
        setSelectedCategories(initial);
        setPendingSelection(initial);
      }
    },
    // eslint-disable-next-line
    [legendCategories.join(',')]
  );

  const handleYAxisChange = (value: string) => {
    setYAxis(value);
  };

  const handleChartTypeChange = (value: string) => {
    setChartType(value);
  };

  if (isLoading) {
    return <ChartSkeleton />;
  }

  if (!chartConfigs || chartConfigs.length === 0) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-muted-foreground">No chart configurations available</p>
      </div>
    );
  }

  return (
    <div className={`relative p-1 h-full`}>
      {/* Filter Panel */}
      <div
        className={`w-full bg-white dark:bg-background border rounded-lg transition-all duration-300 overflow-hidden${
          showFilter ? ' max-h-[500px] opacity-100 p-6 mb-4' : ' max-h-0 opacity-0 p-0 m-0'
        }`}
        style={{ minHeight: showFilter ? 120 : 0, marginBottom: showFilter ? undefined : 0 }}
      >
        {showFilter && (
          <>
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-bold text-gray-700">Filter</span>
              <div className="flex gap-2">
                <button
                  className="px-3 py-1 rounded text-xs font-medium text-gray-700 border border-gray-200 bg-gray-50 hover:bg-gray-100"
                  onClick={() => {
                    const allSelected: { [key: string]: boolean } = {};
                    legendCategories.forEach((cat: string) => {
                      allSelected[cat] = true;
                    });
                    setPendingSelection(allSelected);
                    setSelectedCategories(allSelected);
                    setShowFilter(false);
                  }}
                >
                  Reset
                </button>
                <button
                  className="px-3 py-1 rounded text-xs font-medium text-white bg-primary hover:bg-primary/90"
                  onClick={() => {
                    setSelectedCategories(pendingSelection);
                    setShowFilter(false);
                  }}
                >
                  Adjust
                </button>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-y-2 gap-x-8">
              {legendCategories.map((cat: string) => (
                <label key={cat} className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={pendingSelection[cat] || false}
                    onChange={() => setPendingSelection(prev => ({ ...prev, [cat]: !prev[cat] }))}
                    className="accent-primary h-4 w-4"
                  />
                  <span className={'text-text text-sm'}>{cat}</span>
                </label>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Edit Panel */}
      <div
        className={`w-full bg-white dark:bg-background border rounded-lg transition-all duration-300 overflow-hidden${
          showEdit ? ' max-h-[500px] opacity-100 p-6 mb-4' : ' max-h-0 opacity-0 p-0 m-0'
        }`}
        style={{ minHeight: showEdit ? 120 : 0, marginBottom: showEdit ? undefined : 0 }}
      >
        {showEdit && (
          <>
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-bold text-gray-700">Edit Chart</span>
            </div>
            <div className="grid grid-cols-2 gap-y-4 gap-x-8">
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">Chart Type</label>
                <Select value={chartType} onValueChange={handleChartTypeChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select chart type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem
                      value={CHART_TYPES.BAR}
                      disabled={!availableChartTypes.includes(CHART_TYPES.BAR)}
                    >
                      Bar
                    </SelectItem>
                    <SelectItem
                      value={CHART_TYPES.LINE}
                      disabled={!availableChartTypes.includes(CHART_TYPES.LINE)}
                    >
                      Line
                    </SelectItem>
                    <SelectItem
                      value={CHART_TYPES.PIE}
                      disabled={!availableChartTypes.includes(CHART_TYPES.PIE)}
                    >
                      Pie
                    </SelectItem>
                    <SelectItem
                      value={CHART_TYPES.STACKED_BAR}
                      disabled={!availableChartTypes.includes(CHART_TYPES.STACKED_BAR)}
                    >
                      Stacked Bar
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {hasXAxisConfig && (
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700">
                    {chartType === CHART_TYPES.PIE ? 'Category' : 'X-Axis'}
                  </label>
                  <Select value={xAxis} onValueChange={setXAxis}>
                    <SelectTrigger>
                      <SelectValue
                        placeholder={
                          chartType === CHART_TYPES.PIE ? 'Select Category' : 'Select X-Axis'
                        }
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {availableXAxisOptions.map((option: string) => (
                        <SelectItem key={option} value={option}>
                          {option}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
              {hasYAxisConfig && (
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700">
                    {chartType === CHART_TYPES.PIE ? 'Value' : 'Y-Axis'}
                  </label>
                  <Select value={yAxis} onValueChange={handleYAxisChange}>
                    <SelectTrigger>
                      <SelectValue
                        placeholder={
                          chartType === CHART_TYPES.PIE ? 'Select Value' : 'Select Y-axis'
                        }
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {availableYAxisOptions.map((option: string) => (
                        <SelectItem key={option} value={option}>
                          {option}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
              {chartType === CHART_TYPES.STACKED_BAR && hasStackedGroupConfig && (
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700">Stacked Group</label>
                  <Select value={stackedGroup} onValueChange={setStackedGroup}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select stacked group" />
                    </SelectTrigger>
                    <SelectContent>
                      {availableStackedGroupOptions.map((option: string) => (
                        <SelectItem key={option} value={option}>
                          {option}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {/* Chart */}
      <div className="border border-gray-200 rounded-lg overflow-hidden relative">
        <ChartContextMenu chartInstance={chartInstanceRef.current} />
        <ChartRenderer
          chartType={chartType}
          chartConfig={currentChartConfig}
          chartConfigOverrides={{
            ...chartConfigOverrides,
            legend: [
              {
                ...chartConfigOverrides.legend[0],
                selected: selectedCategories,
              },
            ],
          }}
          style={{ height: showFilter || showEdit ? '600px' : '600px' }}
          onChartInstance={instance => {
            chartInstanceRef.current = instance;
          }}
        />
      </div>
    </div>
  );
};
