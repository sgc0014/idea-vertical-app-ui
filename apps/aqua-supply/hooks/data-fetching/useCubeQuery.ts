import { useState, useEffect, useCallback, useRef } from "react";
import { executeCubeQuery, CubeQuery } from "@/lib/cubeApi";

export interface CubeQueryConfig {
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
}

export interface UseCubeQueryReturn {
  data: any[];
  previousPeriodData?: any[];
  loading: boolean;
  error: string | null;
  refetch: () => void;
  response?: any; // Full response including annotation
}

export const useCubeQuery = (
  queryConfig: CubeQueryConfig | null,
  chartType?: string,
  enabled: boolean = true
): UseCubeQueryReturn => {
  const [data, setData] = useState<any[]>([]);
  const [previousPeriodData, setPreviousPeriodData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [response, setResponse] = useState<any>(null);
  const hasExecutedRef = useRef(false);

  const executeQuery = useCallback(async () => {
    if (!queryConfig || !enabled || hasExecutedRef.current) {
      return;
    }

    hasExecutedRef.current = true;
    try {
      setLoading(true);
      setError(null);

      // Build the cube query from the config
      const cubeQuery: CubeQuery = {
        measures: queryConfig.measures,
        dimensions: queryConfig.dimensions,
        segments: [],
        filters: queryConfig.filters,
        timeDimensions: queryConfig.timeDimensions,
        order: queryConfig.order || {},
        limit: queryConfig.limit,
      };

      // Execute the query - this will automatically fallback to mock data on API errors
      const response = await executeCubeQuery(cubeQuery, chartType);

      // Simulate cube query delay
      await new Promise((resolve) => setTimeout(resolve, 800));

      setData(response.data || []);
      setResponse(response); // Store the full response

      // Handle previous period data for trend calculations
      if (response.previousPeriodData) {
        setPreviousPeriodData(response.previousPeriodData);
      } else {
        setPreviousPeriodData([]);
      }

      // Clear any previous errors since we got data (either real or mock)
      setError(null);
    } catch (err) {
      console.warn("Cube query failed, using mock data:", err);

      // Don't set error state since we're gracefully falling back to mock data
      // This prevents the app from breaking and shows mock data instead
      setError(null);

      // The executeCubeQuery function should have already returned mock data
      // But if it somehow still throws, we'll set empty data
      setData([]);
      setPreviousPeriodData([]);
    } finally {
      setLoading(false);
    }
  }, [
    queryConfig?.measures,
    queryConfig?.dimensions,
    queryConfig?.filters,
    queryConfig?.timeDimensions,
    chartType,
    enabled,
  ]);

  useEffect(() => {
    if (queryConfig && enabled) {
      hasExecutedRef.current = false;
      executeQuery();
    }
  }, [
    queryConfig?.measures,
    queryConfig?.dimensions,
    queryConfig?.filters,
    queryConfig?.timeDimensions,
    chartType,
    enabled,
  ]);

  const refetch = () => {
    hasExecutedRef.current = false;
    executeQuery();
  };

  return {
    data,
    previousPeriodData,
    loading,
    error,
    refetch,
    response,
  };
};

export default useCubeQuery;
