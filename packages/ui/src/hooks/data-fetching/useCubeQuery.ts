import { useState, useEffect, useCallback, useRef } from "react";
import { executeCubeQuery, CubeQuery } from "@workspace/ui/lib/api/cubeApi";
import {
  createRefreshTokenApi,
  retryWithRefresh,
} from "@workspace/shared-lib/auth";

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
  context?: Record<string, any>;
  _paginationKey?: string; // Internal key for forcing re-execution
  renewQuery?: boolean;
}

export interface UseCubeQueryReturn {
  data: any[];
  previousPeriodData?: any[];
  loading: boolean;
  error: string | null;
  refetch: (bypassCache?: boolean) => void;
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
  maxRetries: 8,
  baseDelay: 1000, // 1 second
  maxDelay: 10000, // 10 seconds
  backoffMultiplier: 2,
};

// Create refresh token API function for token refresh
const BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || "https://api.ideaboxai.com";
const refreshTokenApi = createRefreshTokenApi(BASE_URL);

// Helper function to check if error is an unauthorized error
const isUnauthorizedError = (error: any): boolean => {
  const errorMessage =
    error?.message || error?.error || error?.stack || "";
  return (
    errorMessage.includes("Unauthorized") ||
    errorMessage.includes("No valid Bearer token") ||
    errorMessage.includes("Bearer token")
  );
};

export const useCubeQuery = (
  queryConfig: CubeQueryConfig | null,
  chartType?: string,
  enabled: boolean = true,
  dependencies?: any[], // Add dependencies array to force re-execution
  retryConfig: RetryConfig = DEFAULT_RETRY_CONFIG,
  isRefreshing: boolean = false, // Add isRefreshing flag for silent refresh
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
  const retryCountRef = useRef<number>(0); // Use ref to avoid closure issues
  const isRetryingRef = useRef<boolean>(false); // Use ref to avoid closure issues
  const hasDataRef = useRef<boolean>(false); // Track if we have loaded data before

  // Helper function to calculate retry delay with exponential backoff
  const calculateRetryDelay = useCallback(
    (attempt: number): number => {
      const delay =
        retryConfig.baseDelay *
        Math.pow(retryConfig.backoffMultiplier, attempt);
      return Math.min(delay, retryConfig.maxDelay);
    },
    [retryConfig],
  );

  // Helper function to check if response indicates "Continue wait"
  const shouldRetryForContinueWait = (response: any): boolean => {
    console.log("response check continu wait", response);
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
    // Only retry when the error is "continue wait"
    if (
      error?.message?.toLowerCase().includes("continue wait") ||
      error?.data?.message?.toLowerCase().includes("continue wait") ||
      error?.error?.toLowerCase().includes("continue wait")
    ) {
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
        renewQuery: queryConfig?.renewQuery,
        chartType,
        dependencies, // Include dependencies in the query key
      });

      // If this is the same query and not a retry or refresh, don't execute again
      // During refresh (isRefreshing = true), we bypass the deduplication check
      if (queryKeyRef.current === queryKey && !isRetry && !isRefreshing) {
        return;
      }

      queryKeyRef.current = queryKey;

      // Build the cube query from the config (before try block so it's accessible in catch)
      const cubeQuery: CubeQuery & { context?: Record<string, any> } = {
        measures: queryConfig.measures,
        dimensions: queryConfig.dimensions,
        segments: [],
        filters: queryConfig.filters,
        timeDimensions: queryConfig.timeDimensions,
        order: queryConfig.order || {},
        limit: queryConfig.limit,
        offset: queryConfig.offset,
        context: queryConfig.context,
        renewQuery: queryConfig?.renewQuery,
      };

      try {
        // Only set loading to true if:
        // 1. It's not a silent refresh (isRefreshing = false), OR
        // 2. We don't have any data yet (first load)
        if (!isRefreshing || !hasDataRef.current) {
          setLoading(true);
        }
        setError(null);
        if (isRetry) {
          isRetryingRef.current = true;
          setIsRetrying(true);
          console.log(
            `[useCubeQuery] Executing retry attempt ${retryCountRef.current} (bypassing cache)`,
          );
        }

        // Execute the query
        // Bypass cache on retry OR refresh to force fresh API call
        const response = await executeCubeQuery(
          cubeQuery,
          chartType,
          !isRetry && !isRefreshing, // useCache: false when retrying or refreshing
        );

        // Check if response contains an unauthorized error
        if (isUnauthorizedError(response)) {
          if (!isRetry) {
            try {
              // Try to refresh the token and retry the query
              const refreshedResponse = await retryWithRefresh(
                () =>
                  executeCubeQuery(
                    cubeQuery,
                    chartType,
                    false, // Don't use cache after refresh
                  ),
                refreshTokenApi,
              );

              // Success after refresh - reset retry state
              retryCountRef.current = 0;
              setRetryCount(0);
              isRetryingRef.current = false;
              setIsRetrying(false);
              clearRetryTimeout();

              setData(refreshedResponse.data || []);
              setResponse(refreshedResponse);
              hasDataRef.current = true;

              if (refreshedResponse.previousPeriodData) {
                setPreviousPeriodData(refreshedResponse.previousPeriodData);
              } else {
                setPreviousPeriodData([]);
              }

              setError(null);
              return; // Successfully handled, exit early
            } catch (refreshError) {
              // Refresh failed, set error and exit
              console.error("Failed to refresh token:", refreshError);
              setError(
                refreshError instanceof Error
                  ? refreshError.message
                  : "Authentication failed. Please login again.",
              );
              setData([]);
              setPreviousPeriodData([]);
              retryCountRef.current = 0;
              setRetryCount(0);
              isRetryingRef.current = false;
              setIsRetrying(false);
              clearRetryTimeout();
              return;
            }
          } else {
            // Already retried, set error
            setError("Authentication failed. Please login again.");
            setData([]);
            setPreviousPeriodData([]);
            retryCountRef.current = 0;
            setRetryCount(0);
            isRetryingRef.current = false;
            setIsRetrying(false);
            clearRetryTimeout();
            return;
          }
        }

        // Check if response indicates "Continue wait"
        if (shouldRetryForContinueWait(response)) {
          if (retryCountRef.current < retryConfig.maxRetries) {
            const nextRetryCount = retryCountRef.current + 1;
            const delay = calculateRetryDelay(nextRetryCount - 1);

            retryCountRef.current = nextRetryCount;
            setRetryCount(nextRetryCount);

            retryTimeoutRef.current = setTimeout(() => {
              executeQuery(true);
            }, delay);

            return; // Don't process the response, wait for retry
          } else {
            setError(
              "Query is taking too long to process. Please try again later.",
            );
            setData([]);
            setPreviousPeriodData([]);
            retryCountRef.current = 0;
            setRetryCount(0);
            isRetryingRef.current = false;
            setIsRetrying(false);
            return;
          }
        }

        // Success - reset retry state
        retryCountRef.current = 0;
        setRetryCount(0);
        isRetryingRef.current = false;
        setIsRetrying(false);
        clearRetryTimeout();

        setData(response.data || []);
        setResponse(response); // Store the full response
        hasDataRef.current = true; // Mark that we have data

        // Handle previous period data for trend calculations
        if (response.previousPeriodData) {
          setPreviousPeriodData(response.previousPeriodData);
        } else {
          setPreviousPeriodData([]);
        }

        setError(null);
      } catch (err) {
        // Check if this is an unauthorized error and we haven't already tried refreshing
        if (isUnauthorizedError(err) && !isRetry) {
          try {
            // Try to refresh the token and retry the query
            const refreshedResponse = await retryWithRefresh(
              () =>
                executeCubeQuery(
                  cubeQuery,
                  chartType,
                  !isRetry && !isRefreshing, // useCache: false when retrying or refreshing
                ),
              refreshTokenApi,
            );

            // Success after refresh - reset retry state
            retryCountRef.current = 0;
            setRetryCount(0);
            isRetryingRef.current = false;
            setIsRetrying(false);
            clearRetryTimeout();

            setData(refreshedResponse.data || []);
            setResponse(refreshedResponse); // Store the full response
            hasDataRef.current = true; // Mark that we have data

            // Handle previous period data for trend calculations
            if (refreshedResponse.previousPeriodData) {
              setPreviousPeriodData(refreshedResponse.previousPeriodData);
            } else {
              setPreviousPeriodData([]);
            }

            setError(null);
            return; // Successfully handled, exit early
          } catch (refreshError) {
            // Refresh failed, fall through to regular error handling
            console.error("Failed to refresh token:", refreshError);
            // Continue to regular error handling below
          }
        }

        // Check if we should retry this error
        if (
          shouldRetryForError(err) &&
          retryCountRef.current < retryConfig.maxRetries
        ) {
          const nextRetryCount = retryCountRef.current + 1;
          const delay = calculateRetryDelay(nextRetryCount - 1);

          retryCountRef.current = nextRetryCount;
          setRetryCount(nextRetryCount);
          isRetryingRef.current = true;
          setIsRetrying(true);

          retryTimeoutRef.current = setTimeout(() => {
            executeQuery(true);
          }, delay);

          return; // Don't set error state yet, wait for retry
        } else {
          // Max retries exceeded or non-retryable error
          setError(
            err instanceof Error ? err.message : "Failed to execute query",
          );
          setData([]);
          setPreviousPeriodData([]);
          retryCountRef.current = 0;
          setRetryCount(0);
          isRetryingRef.current = false;
          setIsRetrying(false);
          clearRetryTimeout();
        }
      } finally {
        if (!isRetryingRef.current) {
          setLoading(false);
        }
      }
    },
    [
      queryConfig,
      chartType,
      enabled,
      JSON.stringify(dependencies), // Stringify to detect value changes in array
      retryConfig,
      calculateRetryDelay,
      isRefreshing,
    ],
  ); // retryCount and isRetrying removed from dependencies as we use refs

  useEffect(() => {
    if (queryConfig && enabled) {
      executeQuery();
    }
  }, [
    queryConfig,
    chartType,
    enabled,
    executeQuery,
    JSON.stringify(dependencies),
  ]); // Stringify dependencies to detect value changes

  const refetch = (bypassCache: boolean = false) => {
    // Clear any pending retries
    clearRetryTimeout();
    // Reset retry state
    retryCountRef.current = 0;
    setRetryCount(0);
    isRetryingRef.current = false;
    setIsRetrying(false);
    // Reset the query key to force re-execution
    queryKeyRef.current = "";
    executeQuery(bypassCache);
  };

  const resetQueryKey = () => {
    // Clear any pending retries
    clearRetryTimeout();
    // Reset retry state
    retryCountRef.current = 0;
    setRetryCount(0);
    isRetryingRef.current = false;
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
  retryConfig: RetryConfig = DEFAULT_RETRY_CONFIG,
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
      retryConfig,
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
    (result) => result.previousPeriodData || [],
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
  retryConfig: RetryConfig = DEFAULT_RETRY_CONFIG,
  isRefreshing: boolean = false,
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
      retryConfig,
      isRefreshing,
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
  retryConfig: RetryConfig = DEFAULT_RETRY_CONFIG,
  isRefreshing: boolean = false,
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
      retryConfig,
      isRefreshing,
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
    (result) => result.previousPeriodData || [],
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
