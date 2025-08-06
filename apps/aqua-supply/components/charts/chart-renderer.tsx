import React, { useEffect, useRef } from "react";
import * as echarts from "echarts";
import { useTheme } from "next-themes";
import { mergeWith } from "lodash";

export interface ChartRendererProps {
  chartType: string;
  chartConfig: any;
  chartConfigOverrides?: any;
  style?: React.CSSProperties;
  className?: string;
  onChartInstance?: (instance: echarts.EChartsType) => void;
}

export const ChartRenderer: React.FC<ChartRendererProps> = ({ 
  chartType, 
  chartConfig, 
  chartConfigOverrides,
  style, 
  className,
  onChartInstance
}) => {
  const chartRef = useRef<HTMLDivElement>(null);
  const chartInstanceRef = useRef<echarts.EChartsType | null>(null);
  const { theme } = useTheme();

  function mergeConfigs(base: any, override: any) {
    return mergeWith({}, base, override, (objValue: any, srcValue: any) => {
      if (Array.isArray(objValue) && Array.isArray(srcValue)) {
        const mergedArray = [...objValue];
        srcValue.forEach((item, idx) => {
          if (idx < mergedArray.length && typeof item === 'object' && typeof objValue[idx] === 'object') {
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

  // Effect for initializing and updating the chart
  useEffect(() => {
    if (chartRef.current) {
      if (!chartInstanceRef.current) {
        chartInstanceRef.current = echarts.init(chartRef.current, theme === 'dark' ? 'dark' : undefined);
        if (onChartInstance) {
          onChartInstance(chartInstanceRef.current);
        }
      }
      
      const finalConfig = mergeConfigs(chartConfig, {
        ...chartConfigOverrides,
        backgroundColor: theme === 'dark' ? 'hsl(var(--background))' : '#ffffff',
      });
      
      // Clear the chart and set new options with notMerge to ensure complete update
      chartInstanceRef.current.clear();
      chartInstanceRef.current.setOption(finalConfig, {
        notMerge: true,
        replaceMerge: ['series', 'legend', 'xAxis', 'yAxis']
      });
    }
  }, [chartConfig, chartType, chartConfigOverrides, theme, onChartInstance]);

  // Separate effect for cleanup on unmount
  useEffect(() => {
    return () => {
      if (chartInstanceRef.current) {
        chartInstanceRef.current.dispose();
        chartInstanceRef.current = null;
      }
    };
  }, []);

  return (
    <div
      ref={chartRef}
      style={{ width: "100%", height: "400px", ...style }}
      className={className}
    />
  );
}; 