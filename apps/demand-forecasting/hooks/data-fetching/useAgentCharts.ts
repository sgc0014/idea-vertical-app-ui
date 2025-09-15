import { useQuery } from '@tanstack/react-query';
import { post } from '@/lib/http-client';
import { MainResponse } from './types';
import { useTheme } from 'next-themes';

// Add type for chart config
export type ChartConfig = {
  type: 'bar' | 'line' | 'pie' | 'stacked_bar';
  chartConfig: any;
  settingsConfig: any;
};

const chartDataCache = new Map<string, ChartConfig[]>();

export const useAgentCharts = (
  agentId: string,
  sessionId: string,
  processId: string,
  userMessage: string,
  stepOutput: string,
  tableDataHtml?: string
) => {
  const { theme } = useTheme();

  const chartConfigOverrides = {
    legend: [
      {
        selectorButtonGap: 10,
        orient: 'horizontal',
        top: 40,
        left: 'center',
        icon: 'circle',
        itemStyle: {
          borderRadius: '50%',
        },
        textStyle: {
          color: theme === 'dark' ? 'white' : 'black',
        },
      },
    ],
    grid: {
      top: 80,
      right: 30,
      bottom: 30,
      left: 30,
      containLabel: true,
    },
    title: [
      {
        show: false,
        padding: [10, 10, 10, 10],
        textStyle: {
          color: theme === 'dark' ? 'white' : 'black',
        },
      },
    ],
    toolbox: { show: false },
  };

  const cacheKey = `${processId}-${tableDataHtml}`;

  const query = useQuery<ChartConfig[], Error>({
    queryKey: ['charts', agentId, sessionId, processId, userMessage, stepOutput, tableDataHtml],
    queryFn: async () => {
      if (chartDataCache.has(cacheKey)) {
        return chartDataCache.get(cacheKey)!;
      }
      const baseUrl = `/agent/${agentId}/session/${sessionId}/process/${processId}/dashboard`; //check if api request is from shared chat
      const url = window.location.pathname.includes('/share') ? `${baseUrl}/share` : baseUrl;

      // If not in cache, fetch from API
      const response = await post<MainResponse<ChartConfig[]>>(url, {
        user_message: userMessage,
        step_output: stepOutput,
        table_html: tableDataHtml,
      });

      // Store in cache
      chartDataCache.set(cacheKey, response.data);
      return response.data;
    },
    enabled: !!tableDataHtml,
    staleTime: 5 * 60 * 1000,
  });

  return {
    ...query,
    chartConfigOverrides,
  };
};
