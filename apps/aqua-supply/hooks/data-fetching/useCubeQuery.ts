import { useState, useEffect, useCallback, useRef } from "react";
import { executeCubeQuery, CubeQuery } from "@/lib/cubeApi";

/**
 * Hook for executing Cube API queries with deduplication and caching.
 *
 * Architecture:
 * - useDashboards: Provides dashboard and widget configurations
 * - useCubeQuery: Executes Cube API queries for individual components
 * - dynamic-chart-renderer: Uses useCubeQuery to render charts with real data
 *
 * This prevents multiple API calls for the same query and ensures efficient data fetching.
 */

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
  resetQueryKey: () => void; // Add method to reset query key
}

export const useCubeQuery = (
  queryConfig: CubeQueryConfig | null,
  chartType?: string,
  enabled: boolean = true,
  dependencies?: any[] // Add dependencies array to force re-execution
): UseCubeQueryReturn => {
  const [data, setData] = useState<any[]>([]);
  const [previousPeriodData, setPreviousPeriodData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [response, setResponse] = useState<any>(null);
  const queryKeyRef = useRef<string>("");

  const executeQuery = useCallback(async () => {
    if (!queryConfig || !enabled) {
      return;
    }

    // Create a unique key for this query to prevent duplicate executions
    const queryKey = JSON.stringify({
      measures: queryConfig.measures,
      dimensions: queryConfig.dimensions,
      filters: queryConfig.filters,
      timeDimensions: queryConfig.timeDimensions,
      order: queryConfig.order,
      limit: queryConfig.limit,
      chartType,
      dependencies, // Include dependencies in the query key
    });

    // If this is the same query, don't execute again
    if (queryKeyRef.current === queryKey) {
      return;
    }

    queryKeyRef.current = queryKey;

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

      // Execute the query
      const response = await executeCubeQuery(cubeQuery, chartType);

      setData(response.data || []);
      setResponse(response); // Store the full response

      // Handle previous period data for trend calculations
      if (response.previousPeriodData) {
        setPreviousPeriodData(response.previousPeriodData);
      } else {
        setPreviousPeriodData([]);
      }

      setError(null);
    } catch (err) {
      console.error("Cube query failed:", err);
      setError(err instanceof Error ? err.message : "Failed to execute query");
      setData([]);
      setPreviousPeriodData([]);
    } finally {
      setLoading(false);
    }
  }, [queryConfig, chartType, enabled, dependencies]); // Include dependencies in dependency array

  useEffect(() => {
    if (queryConfig && enabled) {
      executeQuery();
    }
  }, [queryConfig, chartType, enabled, executeQuery, dependencies]); // Include dependencies in useEffect

  const refetch = () => {
    // Reset the query key to force re-execution
    queryKeyRef.current = "";
    executeQuery();
  };

  const resetQueryKey = () => {
    // Reset the query key to force re-execution on next render
    queryKeyRef.current = "";
  };

  return {
    data,
    previousPeriodData,
    loading,
    error,
    refetch,
    response,
    resetQueryKey,
  };
};

export default useCubeQuery;
