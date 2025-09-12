import { useState, useEffect, useCallback, useRef } from "react";
import { executeCubeQuery, CubeQuery } from "@/lib/cubeApi";
import { useQuery } from "@tanstack/react-query";
import { httpClient } from "@/lib/http-client";
import {
  getWithBaseURL,
  httpClientWithBaseURL,
} from "@/lib/http-client-with-baseurl";
import { MainResponse } from "./types";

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
  offset?: number;
  _paginationKey?: string; // Internal key for forcing re-execution
}

export interface UseCubeQueryReturn {
  data: any[];
  previousPeriodData?: any[];
  loading: boolean;
  error: string | null;
  refetch: () => void;
  response?: any; // Full response including annotation
  resetQueryKey: () => void; // Add method to reset query key
  retryCount: number; // Current retry attempt
  isRetrying: boolean; // Whether currently retrying
}

// Retry configuration
interface RetryConfig {
  maxRetries: number;
  baseDelay: number; // Base delay in milliseconds
  maxDelay: number; // Maximum delay in milliseconds
  backoffMultiplier: number; // Exponential backoff multiplier
}

const DEFAULT_RETRY_CONFIG: RetryConfig = {
  maxRetries: 3,
  baseDelay: 1000, // 1 second
  maxDelay: 10000, // 10 seconds
  backoffMultiplier: 2,
};

export const useCubeQuery = (
  queryConfig: CubeQueryConfig | null,
  chartType?: string,
  enabled: boolean = true,
  dependencies?: any[], // Add dependencies array to force re-execution
  retryConfig: RetryConfig = DEFAULT_RETRY_CONFIG
): UseCubeQueryReturn => {
  const [data, setData] = useState<any[]>([]);
  const [previousPeriodData, setPreviousPeriodData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [response, setResponse] = useState<any>(null);
  const [retryCount, setRetryCount] = useState(0);
  const [isRetrying, setIsRetrying] = useState(false);
  const queryKeyRef = useRef<string>("");
  const retryTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Helper function to calculate retry delay with exponential backoff
  const calculateRetryDelay = (attempt: number): number => {
    const delay =
      retryConfig.baseDelay * Math.pow(retryConfig.backoffMultiplier, attempt);
    return Math.min(delay, retryConfig.maxDelay);
  };

  // Helper function to check if response indicates "Continue wait"
  const shouldRetryForContinueWait = (response: any): boolean => {
    return (
      response?.message === "Continue wait" ||
      response?.data?.message === "Continue wait" ||
      response?.error === "Continue wait" ||
      (response?.data &&
        Array.isArray(response.data) &&
        response.data.length === 0 &&
        response.message?.toLowerCase().includes("wait")) ||
      (response?.error &&
        response.error.toLowerCase().includes("continue wait"))
    );
  };

  // Helper function to check if error should trigger retry
  const shouldRetryForError = (error: any): boolean => {
    // Retry for network errors, timeouts, and 5xx server errors
    if (
      error?.message?.toLowerCase().includes("network") ||
      error?.message?.toLowerCase().includes("timeout") ||
      error?.message?.toLowerCase().includes("fetch")
    ) {
      return true;
    }

    // Retry for 5xx server errors
    if (error?.status >= 500 && error?.status < 600) {
      return true;
    }

    return false;
  };

  // Cleanup function to clear retry timeout
  const clearRetryTimeout = () => {
    if (retryTimeoutRef.current) {
      clearTimeout(retryTimeoutRef.current);
      retryTimeoutRef.current = null;
    }
  };

  const executeQuery = useCallback(
    async (isRetry: boolean = false) => {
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
        offset: queryConfig.offset,
        chartType,
        dependencies, // Include dependencies in the query key
      });

      // If this is the same query and not a retry, don't execute again
      if (queryKeyRef.current === queryKey && !isRetry) {
        return;
      }

      queryKeyRef.current = queryKey;

      try {
        setLoading(true);
        setError(null);
        if (isRetry) {
          setIsRetrying(true);
        }

        // Build the cube query from the config
        const cubeQuery: CubeQuery = {
          measures: queryConfig.measures,
          dimensions: queryConfig.dimensions,
          segments: [],
          filters: queryConfig.filters,
          timeDimensions: queryConfig.timeDimensions,
          order: queryConfig.order || {},
          limit: queryConfig.limit,
          offset: queryConfig.offset,
        };

        // Execute the query
        const response = await executeCubeQuery(cubeQuery, chartType);

        // Check if response indicates "Continue wait"
        if (shouldRetryForContinueWait(response)) {
          if (retryCount < retryConfig.maxRetries) {
            const nextRetryCount = retryCount + 1;
            const delay = calculateRetryDelay(nextRetryCount - 1);

            console.log(
              `Cube query returned "Continue wait", retrying in ${delay}ms (attempt ${nextRetryCount}/${retryConfig.maxRetries})`
            );

            setRetryCount(nextRetryCount);

            retryTimeoutRef.current = setTimeout(() => {
              executeQuery(true);
            }, delay);

            return; // Don't process the response, wait for retry
          } else {
            console.error(
              "Cube query failed after max retries due to 'Continue wait'"
            );
            setError(
              "Query is taking too long to process. Please try again later."
            );
            setData([]);
            setPreviousPeriodData([]);
            return;
          }
        }

        // Success - reset retry state
        setRetryCount(0);
        setIsRetrying(false);
        clearRetryTimeout();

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

        // Check if we should retry this error
        if (shouldRetryForError(err) && retryCount < retryConfig.maxRetries) {
          const nextRetryCount = retryCount + 1;
          const delay = calculateRetryDelay(nextRetryCount - 1);

          console.log(
            `Cube query failed, retrying in ${delay}ms (attempt ${nextRetryCount}/${retryConfig.maxRetries})`
          );

          setRetryCount(nextRetryCount);
          setIsRetrying(true);

          retryTimeoutRef.current = setTimeout(() => {
            executeQuery(true);
          }, delay);

          return; // Don't set error state yet, wait for retry
        } else {
          // Max retries exceeded or non-retryable error
          setError(
            err instanceof Error ? err.message : "Failed to execute query"
          );
          setData([]);
          setPreviousPeriodData([]);
          setRetryCount(0);
          setIsRetrying(false);
          clearRetryTimeout();
        }
      } finally {
        if (!isRetrying) {
          setLoading(false);
        }
      }
    },
    [
      queryConfig,
      chartType,
      enabled,
      dependencies,
      retryCount,
      retryConfig,
      isRetrying,
    ]
  ); // Include retry state in dependencies

  useEffect(() => {
    if (queryConfig && enabled) {
      executeQuery();
    }
  }, [queryConfig, chartType, enabled, executeQuery, dependencies]); // Include dependencies in useEffect

  const refetch = () => {
    // Clear any pending retries
    clearRetryTimeout();
    // Reset retry state
    setRetryCount(0);
    setIsRetrying(false);
    // Reset the query key to force re-execution
    queryKeyRef.current = "";
    executeQuery();
  };

  const resetQueryKey = () => {
    // Clear any pending retries
    clearRetryTimeout();
    // Reset retry state
    setRetryCount(0);
    setIsRetrying(false);
    // Reset the query key to force re-execution on next render
    queryKeyRef.current = "";
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      clearRetryTimeout();
    };
  }, []);

  return {
    data,
    previousPeriodData,
    loading,
    error,
    refetch,
    response,
    resetQueryKey,
    retryCount,
    isRetrying,
  };
};

export default useCubeQuery;

/**
 * Hook for executing multiple Cube API queries in parallel.
 * This hook follows React's Rules of Hooks by calling useCubeQuery for each query
 * at the top level, then combining the results.
 */
export const useMultipleCubeQueries = (
  queryConfigs: (CubeQueryConfig | null)[],
  chartType?: string,
  enabled: boolean = true,
  dependencies?: any[],
  retryConfig: RetryConfig = DEFAULT_RETRY_CONFIG
): {
  results: Array<
    UseCubeQueryReturn & { index: number; config: CubeQueryConfig | null }
  >;
  allLoading: boolean;
  allError: boolean;
  allData: any[];
  allPreviousPeriodData: any[];
  allResponses: any[];
} => {
  // Create individual hooks for each query config
  const results = queryConfigs.map((config, index) => {
    const result = useCubeQuery(
      config,
      chartType,
      enabled,
      dependencies,
      retryConfig
    );
    return {
      ...result,
      index,
      config,
    };
  });

  // Combine results
  const allLoading = results.some((result) => result.loading);
  const allError = results.some((result) => result.error);
  const allData = results.flatMap((result) => result.data || []);
  const allPreviousPeriodData = results.flatMap(
    (result) => result.previousPeriodData || []
  );
  const allResponses = results.map((result) => result.response).filter(Boolean);

  return {
    results,
    allLoading,
    allError,
    allData,
    allPreviousPeriodData,
    allResponses,
  };
};

/**
 * Hook specifically for filter queries with additional metadata
 */
export const useFilterQueries = (
  filterQueryConfigs: Array<{
    config: CubeQueryConfig | null;
    filterLabel: string;
  }>,
  chartType?: string,
  enabled: boolean = true,
  dependencies?: any[],
  retryConfig: RetryConfig = DEFAULT_RETRY_CONFIG
): {
  results: Array<
    UseCubeQueryReturn & {
      index: number;
      filterLabel: string;
      isFilterQuery: boolean;
    }
  >;
  allLoading: boolean;
  allError: boolean;
} => {
  const results = filterQueryConfigs.map(({ config, filterLabel }, index) => {
    const result = useCubeQuery(
      config,
      chartType,
      enabled,
      dependencies,
      retryConfig
    );
    return {
      ...result,
      index,
      filterLabel,
      isFilterQuery: true,
    };
  });

  const allLoading = results.some((result) => result.loading);
  const allError = results.some((result) => result.error);

  return {
    results,
    allLoading,
    allError,
  };
};

/**
 * Hook specifically for cube queries with additional metadata
 */
export const useCubeQueries = (
  cubeQueryConfigs: Array<{
    config: CubeQueryConfig | null;
    shouldEnable: boolean;
  }>,
  chartType?: string,
  dependencies?: any[],
  retryConfig: RetryConfig = DEFAULT_RETRY_CONFIG
): {
  results: Array<
    UseCubeQueryReturn & {
      index: number;
      isCardQuery: boolean;
    }
  >;
  allLoading: boolean;
  allError: boolean;
  allData: any[];
  allPreviousPeriodData: any[];
  allResponses: any[];
} => {
  const results = cubeQueryConfigs.map(({ config, shouldEnable }, index) => {
    const result = useCubeQuery(
      config,
      chartType,
      shouldEnable,
      dependencies,
      retryConfig
    );
    return {
      ...result,
      index,
      isCardQuery: true,
    };
  });

  const allLoading = results.some((result) => result.loading);
  const allError = results.some((result) => result.error);
  const allData = results.flatMap((result) => result.data || []);
  const allPreviousPeriodData = results.flatMap(
    (result) => result.previousPeriodData || []
  );
  const allResponses = results.map((result) => result.response).filter(Boolean);

  return {
    results,
    allLoading,
    allError,
    allData,
    allPreviousPeriodData,
    allResponses,
  };
};
