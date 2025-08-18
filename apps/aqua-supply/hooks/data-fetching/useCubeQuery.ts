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

export interface FilterQueryConfig extends CubeQueryConfig {
  filterLabel: string;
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

export interface UseMultipleCubeQueriesReturn {
  queries: Array<{
    data: any[];
    previousPeriodData: any[];
    loading: boolean;
    error: string | null;
    response: any;
    resetQueryKey: () => void;
    index: number;
  }>;
  isLoading: boolean;
  hasError: boolean;
  refetchAll: () => void;
  resetAllQueryKeys: () => void;
}

export interface UseMultipleFilterQueriesReturn {
  queries: Array<{
    data: any[];
    loading: boolean;
    error: string | null;
    response: any;
    index: number;
    filterLabel: string;
    isFilterQuery: boolean;
  }>;
  isLoading: boolean;
  hasError: boolean;
  refetchAll: () => void;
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

// Multiple Cube Queries Hook
export const useMultipleCubeQueries = (
  queryConfigs: (CubeQueryConfig | null)[],
  chartType?: string,
  enabled: boolean = true,
  dependencies?: any[],
  lifecycleFilterCheck?: (index: number) => boolean
): UseMultipleCubeQueriesReturn => {
  const [queries, setQueries] = useState<
    UseMultipleCubeQueriesReturn["queries"]
  >([]);
  const queryKeyRefs = useRef<string[]>([]);

  // Initialize queries array
  useEffect(() => {
    const initialQueries = queryConfigs.map((_, index) => ({
      data: [],
      previousPeriodData: [],
      loading: false,
      error: null,
      response: null,
      resetQueryKey: () => {},
      index,
    }));
    setQueries(initialQueries);
    queryKeyRefs.current = new Array(queryConfigs.length).fill("");
  }, [queryConfigs.length]);

  const executeQuery = useCallback(
    async (index: number) => {
      const queryConfig = queryConfigs[index];
      if (!queryConfig || !enabled) {
        return;
      }

      // Check if this specific query should be enabled (for lifecycle charts)
      if (lifecycleFilterCheck && !lifecycleFilterCheck(index)) {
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
        dependencies,
        index,
      });

      // If this is the same query, don't execute again
      if (queryKeyRefs.current[index] === queryKey) {
        return;
      }

      queryKeyRefs.current[index] = queryKey;

      try {
        // Update loading state for this specific query
        setQueries((prev) =>
          prev.map((q, i) =>
            i === index ? { ...q, loading: true, error: null } : q
          )
        );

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

        // Update the specific query with results
        setQueries((prev) =>
          prev.map((q, i) =>
            i === index
              ? {
                  ...q,
                  data: response.data || [],
                  response,
                  previousPeriodData: response.previousPeriodData || [],
                  loading: false,
                  error: null,
                }
              : q
          )
        );
      } catch (err) {
        console.error(`Cube query ${index} failed:`, err);
        setQueries((prev) =>
          prev.map((q, i) =>
            i === index
              ? {
                  ...q,
                  loading: false,
                  error:
                    err instanceof Error
                      ? err.message
                      : "Failed to execute query",
                  data: [],
                  previousPeriodData: [],
                }
              : q
          )
        );
      }
    },
    [queryConfigs, chartType, enabled, dependencies, lifecycleFilterCheck]
  );

  // Execute all queries when dependencies change
  useEffect(() => {
    if (enabled) {
      queryConfigs.forEach((_, index) => {
        executeQuery(index);
      });
    }
  }, [enabled, executeQuery, queryConfigs]);

  const resetQueryKey = useCallback(
    (index: number) => {
      queryKeyRefs.current[index] = "";
      executeQuery(index);
    },
    [executeQuery]
  );

  const refetchAll = useCallback(() => {
    queryKeyRefs.current.fill("");
    queryConfigs.forEach((_, index) => {
      executeQuery(index);
    });
  }, [executeQuery, queryConfigs]);

  const resetAllQueryKeys = useCallback(() => {
    queryKeyRefs.current.fill("");
  }, []);

  // Update resetQueryKey function for each query
  useEffect(() => {
    setQueries((prev) =>
      prev.map((q, index) => ({
        ...q,
        resetQueryKey: () => resetQueryKey(index),
      }))
    );
  }, [resetQueryKey]);

  const isLoading = queries.some((q) => q.loading);
  const hasError = queries.some((q) => q.error);

  return {
    queries,
    isLoading,
    hasError,
    refetchAll,
    resetAllQueryKeys,
  };
};

// Multiple Filter Queries Hook
export const useMultipleFilterQueries = (
  queryConfigs: (FilterQueryConfig | null)[],
  chartType?: string,
  enabled: boolean = true
): UseMultipleFilterQueriesReturn => {
  const [queries, setQueries] = useState<
    UseMultipleFilterQueriesReturn["queries"]
  >([]);
  const queryKeyRefs = useRef<string[]>([]);

  // Initialize queries array
  useEffect(() => {
    const initialQueries = queryConfigs.map((config, index) => ({
      data: [],
      loading: false,
      error: null,
      response: null,
      index,
      filterLabel: config?.filterLabel || "",
      isFilterQuery: true,
    }));
    setQueries(initialQueries);
    queryKeyRefs.current = new Array(queryConfigs.length).fill("");
  }, [queryConfigs.length, queryConfigs]);

  const executeQuery = useCallback(
    async (index: number) => {
      const queryConfig = queryConfigs[index];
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
        filterLabel: queryConfig.filterLabel,
        index,
      });

      // If this is the same query, don't execute again
      if (queryKeyRefs.current[index] === queryKey) {
        return;
      }

      queryKeyRefs.current[index] = queryKey;

      try {
        // Update loading state for this specific query
        setQueries((prev) =>
          prev.map((q, i) =>
            i === index ? { ...q, loading: true, error: null } : q
          )
        );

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

        // Update the specific query with results
        setQueries((prev) =>
          prev.map((q, i) =>
            i === index
              ? {
                  ...q,
                  data: response.data || [],
                  response,
                  loading: false,
                  error: null,
                }
              : q
          )
        );
      } catch (err) {
        console.error(`Filter query ${index} failed:`, err);
        setQueries((prev) =>
          prev.map((q, i) =>
            i === index
              ? {
                  ...q,
                  loading: false,
                  error:
                    err instanceof Error
                      ? err.message
                      : "Failed to execute query",
                  data: [],
                }
              : q
          )
        );
      }
    },
    [queryConfigs, chartType, enabled]
  );

  // Execute all queries when dependencies change
  useEffect(() => {
    if (enabled) {
      queryConfigs.forEach((_, index) => {
        executeQuery(index);
      });
    }
  }, [enabled, executeQuery, queryConfigs]);

  const refetchAll = useCallback(() => {
    queryKeyRefs.current.fill("");
    queryConfigs.forEach((_, index) => {
      executeQuery(index);
    });
  }, [executeQuery, queryConfigs]);

  const isLoading = queries.some((q) => q.loading);
  const hasError = queries.some((q) => q.error);

  return {
    queries,
    isLoading,
    hasError,
    refetchAll,
  };
};
