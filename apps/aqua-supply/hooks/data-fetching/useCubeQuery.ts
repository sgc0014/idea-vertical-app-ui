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
      offset: queryConfig.offset,
      _paginationKey: queryConfig._paginationKey,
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
        offset: queryConfig.offset,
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

/**
 * Hook for executing multiple Cube API queries in parallel.
 * This hook follows React's Rules of Hooks by calling useCubeQuery for each query
 * at the top level, then combining the results.
 */
export const useMultipleCubeQueries = (
  queryConfigs: (CubeQueryConfig | null)[],
  chartType?: string,
  enabled: boolean = true,
  dependencies?: any[]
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
    const result = useCubeQuery(config, chartType, enabled, dependencies);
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
  dependencies?: any[]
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
    const result = useCubeQuery(config, chartType, enabled, dependencies);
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
  dependencies?: any[]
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
    const result = useCubeQuery(config, chartType, shouldEnable, dependencies);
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

export type LifeCycleChartAnomaliesResponse = {
  all_results: Array<{
    id: string;
    status: string;
    alert_type: string;
    anomaly_root_cause: string;
    created_at: string;
    updated_at: string;
    lot_number: string;
    alert_severity: string;
    process_stage: string;
    customer_po: string;
    message: string;
  }>;
  total_records: number;
  total_anomaly_records: number;
};

// Get lifecycle chart anomalies
export const useLifeCycleChartAnomalies = ({
  customer_po,
  lot_number,
}: {
  customer_po?: string;
  lot_number?: string;
}) => {
  return useQuery<MainResponse<LifeCycleChartAnomaliesResponse>>({
    queryKey: ["lifecycle-chart-anomalies", customer_po, lot_number],
    queryFn: () => {
      return getWithBaseURL<MainResponse<LifeCycleChartAnomaliesResponse>>(
        `/alerts/data-for-recommendation?customer_po=${customer_po}${lot_number && "&lot_number=" + lot_number}`,
        {
          baseURL: "https://api-supply-chain.ideaboxai.com",
        }
      );
    },
    enabled: !!customer_po,
  });
};
