import React, {
  ReactElement,
  useState,
  useMemo,
  useEffect,
  useRef,
} from "react";
import { useRouter } from "next/router";
import DashboardLayout from "@/components/layouts/dashboard-layout";
import WorkbenchHeader from "@/components/workbench/workbench-header";
import SKUSidebar from "@/components/workbench/sku-sidebar";
import ForecastingTable, {
  ForecastData,
} from "@/components/workbench/forecasting-table";
import InsightsRecommendations from "@/components/workbench/insights-recommendations";
import FinalForecastView from "@/components/workbench/final-forecast-view";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import Loader from "@/components/ui/loader";
import {
  useForecastData,
  useSaveForecastData,
  ForecastDataItem,
} from "@/hooks/data-fetching/useForecastData";
import { usePublishStatus } from "@/hooks/data-fetching/usePublishForecast";
import {
  useDemandSources,
  useGetDemandSource,
} from "@/hooks/data-fetching/useDemandSources";
import { useCheckWorkflowStatus } from "@/hooks/data-fetching/useWorkflowInvoke";
import { useSKUs } from "@/hooks/data-fetching/useSKUs";
import { useWorkflowInvocation } from "@/hooks/useWorkflowInvocation";
import { useInsights } from "@/hooks/data-fetching/useInsights";
import { useForecastWeekNumbers } from "@/hooks/data-fetching/useForecastWeekNumbers";
import {
  transformForecastData,
  generateWeeksFromApiData,
  TableColumnConfig,
} from "@/utilities/transform-forecast-data";
import { formatDate } from "@/lib/utils";
import queryClient from "@/lib/query-client";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ResizableLayout } from "@workspace/ui/components/resizable-layout";
import { useDocumentationPanel } from "@workspace/ui/context/documentation-panel-context";
import { useDocumentation } from "@/hooks/data-fetching/useDocumentation";

export default function WorkbenchPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [activeView, setActiveView] = useState<"detailed" | "final-forecast">(
    "detailed",
  );
  const [selectedSKU, setSelectedSKU] = useState<string | null>(null);
  const [isSKUSidebarCollapsed, setIsSKUSidebarCollapsed] = useState(false);

  const [modelTrainedDate, setModelTrainedDate] = useState<string>("");
  const [lastExecutionStatus, setLastExecutionStatus] =
    useState<string>("Not executed");
  const [selectedVersion, setSelectedVersion] = useState<number>(1);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  const { enablePanel, setDocumentationPath, isEnabled } =
    useDocumentationPanel();

  const documentationQuery = useDocumentation({
    path: "/documentation/?type=workbench",
    enabled: isEnabled,
  });

  useEffect(() => {
    enablePanel();
    setDocumentationPath("/documentation/?type=workbench");
  }, [enablePanel, setDocumentationPath]);

  // Fetch demand sources
  const { data: demandSourcesResponse } = useDemandSources();

  const demandSources = useMemo(() => {
    if (!demandSourcesResponse?.data) return [];
    return demandSourcesResponse.data.builders ?? [];
  }, [demandSourcesResponse]);

  // Track if we're updating from URL to prevent loops
  const isUpdatingFromUrlRef = useRef<boolean>(false);

  // Initialize demand source from query params or first available source
  const [demandSource, setDemandSource] = useState<string>("");

  // Fetch selected source by ID so selection works for any page (not just first page list)
  const {
    data: selectedSourceResponse,
    refetch: refetchSelectedSource,
    isError: isSelectedSourceError,
  } = useGetDemandSource(demandSource || null);

  const selectedDemandSource = selectedSourceResponse?.data ?? null;

  const tableConfig = useMemo<TableColumnConfig | undefined>(() => {
    return selectedDemandSource?.additional_config?.table_config ?? undefined;
  }, [selectedDemandSource]);

  // Initialize demand source from query params when router is ready
  useEffect(() => {
    if (!router.isReady) return;

    const queryDemandSource = router.query.demandSource;
    if (typeof queryDemandSource === "string" && queryDemandSource) {
      if (queryDemandSource !== demandSource) {
        isUpdatingFromUrlRef.current = true;
        setDemandSource(queryDemandSource);
        setTimeout(() => {
          isUpdatingFromUrlRef.current = false;
        }, 0);
      }
    } else if (demandSources.length > 0 && !demandSource) {
      // No query param, use first available source
      const firstSourceId = demandSources[0].id;
      setDemandSource(firstSourceId);
      // Update URL with the auto-selected demand source
      router.replace(
        {
          pathname: router.pathname,
          query: { ...router.query, demandSource: firstSourceId },
        },
        undefined,
        { shallow: true },
      );
    }
  }, [
    router.isReady,
    router.query.demandSource,
    demandSources,
    demandSource,
    router,
  ]);

  // Reset to first source only when selected source fetch fails (e.g. invalid/deleted ID)
  useEffect(() => {
    if (!router.isReady || demandSources.length === 0) return;
    if (demandSource && isSelectedSourceError) {
      const firstSourceId = demandSources[0].id;
      setDemandSource(firstSourceId);
      router.replace(
        {
          pathname: router.pathname,
          query: { ...router.query, demandSource: firstSourceId },
        },
        undefined,
        { shallow: true },
      );
    }
  }, [demandSources, demandSource, isSelectedSourceError, router]);

  // Sync demand source to URL when it changes programmatically (not from URL updates)
  useEffect(() => {
    if (!router.isReady) return;
    if (isUpdatingFromUrlRef.current) return; // Skip if we're updating from URL

    if (demandSource && router.query.demandSource !== demandSource) {
      router.replace(
        {
          pathname: router.pathname,
          query: { ...router.query, demandSource },
        },
        undefined,
        { shallow: true },
      );
    }
  }, [demandSource, router]);

  // Fetch SKUs when demand source is selected
  const { data: skusResponse, isLoading: isLoadingSKUs } = useSKUs(
    demandSource || null,
  );

  // Extract SKUs from response
  const skus = useMemo(() => {
    if (!skusResponse?.data?.skus_details) return [];
    return skusResponse.data.skus_details.map((sku) => sku.sku);
  }, [skusResponse]);

  // Track if we're doing an initial auto-selection (to bypass unsaved changes check)
  const isInitialAutoSelectionRef = useRef<boolean>(false);

  // Auto-select first SKU when SKUs are available and no SKU is selected
  // This ensures a SKU is always selected in all cases
  useEffect(() => {
    // Only auto-select in detailed view (SKU selection is only relevant there)
    if (activeView !== "detailed") return;

    // Verify that SKUs match the current demand source (prevent selecting from stale data)
    const skusMatchDemandSource =
      !skusResponse?.data?.ml_builder_id ||
      skusResponse.data.ml_builder_id === demandSource;
    // Only auto-select if we have SKUs, no SKU is selected, SKUs are not loading,
    // demand source is set, and SKUs match the current demand source
    if (
      skus.length > 0 &&
      !isLoadingSKUs &&
      demandSource &&
      skusMatchDemandSource
    ) {
      // Directly set SKU for initial auto-selection (bypasses unsaved changes check)
      setSelectedSKU(skus[0]);
    }
  }, [skus, isLoadingSKUs, demandSource, activeView, skusResponse]);

  // Fetch workflow status when demand source is selected
  const {
    data: workflowStatusResponse,
    isLoading: isLoadingStatus,
    refetch: refetchStatus,
  } = useCheckWorkflowStatus(demandSource || null);

  // Workflow invocation hook with toast notifications
  const { invokeWorkflow, isLoading: isInvoking } = useWorkflowInvocation({
    onComplete: () => {
      // Refetch future forecast data after workflow completion
      refetchFutureForecast();

      //Refetch builder data
      refetchSelectedSource();

      // Refetch workflow status to update execution date
      refetchStatus();

      // Refetch comparison data (InlineComparison)
      queryClient.invalidateQueries({ queryKey: ["comparison-data"] });
    },
  });

  // Update modelTrainedDate when status data is received
  useEffect(() => {
    if (!demandSource) {
      // Reset date when no demand source is selected
      setModelTrainedDate("");
      return;
    }

    if (workflowStatusResponse?.data?.execution_date) {
      const formattedDate = formatDate(
        workflowStatusResponse.data.execution_date,
      );
      if (formattedDate) {
        setModelTrainedDate(formattedDate);
        setLastExecutionStatus(
          workflowStatusResponse.data.workflow_execution_status ||
            "Not executed",
        );
      } else {
        setLastExecutionStatus("Not executed");
        setModelTrainedDate("");
      }
    } else if (!isLoadingStatus) {
      // If demand source is selected but no execution date available, show empty
      setModelTrainedDate("");
      setLastExecutionStatus("Not executed");
    }
  }, [workflowStatusResponse, demandSource, isLoadingStatus]);

  // Auto-refresh status every 5 minutes when demand source is selected
  useEffect(() => {
    if (!demandSource) {
      return;
    }

    // Set up interval to refresh every 5 minutes (300000 milliseconds)
    const intervalId = setInterval(
      () => {
        refetchStatus().catch((error) => {
          console.error("Error auto-refreshing status:", error);
        });
      },
      5 * 60 * 1000,
    ); // 5 minutes

    // Cleanup interval on unmount or when demand source changes
    return () => {
      clearInterval(intervalId);
    };
  }, [demandSource, refetchStatus]);

  // Handle SKU change with unsaved changes check
  const handleSKUChange = (sku: string | null) => {
    // Bypass unsaved changes check for initial auto-selection
    if (isInitialAutoSelectionRef.current) {
      isInitialAutoSelectionRef.current = false;
      setSelectedSKU(sku);
      return;
    }

    if (hasUnsavedChanges) {
      setPendingAction({ type: "sku", value: sku });
      setShowUnsavedChangesDialog(true);
    } else {
      setSelectedSKU(sku);
    }
  };

  // Handle demand source change with unsaved changes check
  const handleDemandSourceChange = (source: string) => {
    if (hasUnsavedChanges) {
      setPendingAction({ type: "demandSource", value: source });
      setShowUnsavedChangesDialog(true);
    } else {
      setDemandSource(source);
      // Reset SKU when demand source changes (will be auto-selected by useEffect)
      setSelectedSKU(null);
      // Reset version to 1 when demand source changes
      setSelectedVersion(1);
      // Update URL query param
      router.replace(
        {
          pathname: router.pathname,
          query: { ...router.query, demandSource: source },
        },
        undefined,
        { shallow: true },
      );
    }
  };

  // Handle version change with unsaved changes check
  const handleVersionChange = (version: number) => {
    if (hasUnsavedChanges) {
      setPendingAction({ type: "version", value: version.toString() });
      setShowUnsavedChangesDialog(true);
    } else {
      setSelectedVersion(version);
    }
  };

  // Handle confirmation dialog actions
  const handleConfirmUnsavedChanges = () => {
    // Close dialog and clear pending action first to prevent reopening
    setShowUnsavedChangesDialog(false);
    const actionToProcess = pendingAction;
    setPendingAction(null);

    if (actionToProcess) {
      // Set flag to allow state updates during discard
      isDiscardingChangesRef.current = true;

      // Reset unsaved changes by resetting to initial state (source of truth from API)
      // This ensures hasUnsavedChanges becomes false immediately
      setFutureForecastDataState(initialFutureForecastDataRef.current);
      // Reset frozen weeks to initial state
      setFrozenWeeks(new Set(initialFrozenWeeksRef.current));

      // Handle navigation immediately after resetting state
      if (actionToProcess.type === "navigation") {
        const url = actionToProcess.value;
        // Clear the pending navigation URL ref
        pendingNavigationUrlRef.current = null;
        // Set flag to bypass route change check
        isNavigatingAfterDiscardRef.current = true;
        // Navigate immediately after state reset
        // Use setTimeout to ensure state updates are processed first
        setTimeout(() => {
          if (url) {
            router.push(url);
          }
        }, 0);
      } else {
        // Then perform the other pending actions
        // The useEffect hooks will update the state when new data loads
        if (actionToProcess.type === "sku") {
          setSelectedSKU(actionToProcess.value ?? null);
        } else if (actionToProcess.type === "demandSource") {
          setDemandSource(actionToProcess.value || "");
          // Reset SKU when demand source changes
          setSelectedSKU(null);
          // Reset version to 1 when demand source changes
          setSelectedVersion(1);
        } else if (actionToProcess.type === "version") {
          const version = parseInt(actionToProcess.value || "1", 10);
          setSelectedVersion(version);
        } else if (actionToProcess.type === "view") {
          setActiveView(actionToProcess.value as "detailed" | "final-forecast");
        }
      }
    }
  };

  const handleCancelUnsavedChanges = () => {
    setShowUnsavedChangesDialog(false);
    setPendingAction(null);
    // Clear pending navigation if user cancels
    pendingNavigationUrlRef.current = null;
  };

  // Fetch forecast week numbers for version selection
  const { data: forecastWeekNumbersResponse } = useForecastWeekNumbers({
    mlBuilderId: demandSource,
    enabled: !!demandSource,
  });

  // Transform forecast week numbers to versions (using index as version)
  const forecastVersions = useMemo(() => {
    if (!forecastWeekNumbersResponse?.data) return [];
    return forecastWeekNumbersResponse.data.map((item, index) => ({
      version: index + 1, // Use index as version (1, 2, 3, ...)
      batchGroupIdentifier: item.batch_group_identifier,
      forecastedWeekNumber: item.forcasted_week_number,
      initialForecastFlag: item.initial_forecast_flag,
    }));
  }, [forecastWeekNumbersResponse]);

  // Get selected version details
  const selectedVersionData = useMemo(() => {
    return forecastVersions.find((v) => v.version === selectedVersion);
  }, [forecastVersions, selectedVersion]);

  // Extract version params to stabilize references and prevent duplicate queries
  const batchGroupIdentifierForQuery = useMemo(() => {
    return selectedVersionData?.batchGroupIdentifier || null;
  }, [selectedVersionData?.batchGroupIdentifier]);

  const forecastedWeekNumberForQuery = useMemo(() => {
    return selectedVersionData?.forecastedWeekNumber || null;
  }, [selectedVersionData?.forecastedWeekNumber]);

  // Set default version to 1 when versions are loaded
  useEffect(() => {
    if (
      forecastVersions.length > 0 &&
      selectedVersion > forecastVersions.length
    ) {
      setSelectedVersion(1);
    } else if (forecastVersions.length > 0 && selectedVersion < 1) {
      setSelectedVersion(1);
    }
  }, [forecastVersions, selectedVersion]);

  // Fetch historical forecast data (requires sku)
  const {
    data: historicalForecastResponse,
    isLoading: isLoadingHistorical,
    error: historicalError,
  } = useForecastData({
    mlBuilderId: demandSource,
    sku: selectedSKU,
    category: "history",
    enabled:
      !!demandSource &&
      !!batchGroupIdentifierForQuery &&
      !!forecastedWeekNumberForQuery &&
      !!selectedSKU, // Only fetch when SKU is selected
    batchGroupIdentifier: batchGroupIdentifierForQuery,
    forecastedWeekNumber: forecastedWeekNumberForQuery,
  });

  // Fetch summary future forecast data (without SKU to get all SKUs)
  const {
    data: summaryFutureForecastResponse,
    isLoading: isLoadingSummaryFuture,
    error: summaryFutureError,
  } = useForecastData({
    mlBuilderId: demandSource,
    sku: null, // No SKU to get all SKUs
    category: "future",
    enabled:
      !!demandSource &&
      !!batchGroupIdentifierForQuery &&
      !!forecastedWeekNumberForQuery,
    batchGroupIdentifier: batchGroupIdentifierForQuery,
    forecastedWeekNumber: forecastedWeekNumberForQuery,
  });

  // Fetch future forecast data (with SKU for detailed view)
  const {
    data: futureForecastResponse,
    isLoading: isLoadingFuture,
    error: futureError,
    refetch: refetchFutureForecast,
  } = useForecastData({
    mlBuilderId: demandSource,
    sku: selectedSKU,
    category: "future",
    enabled:
      !!demandSource &&
      !!batchGroupIdentifierForQuery &&
      !!forecastedWeekNumberForQuery &&
      !!selectedSKU, // Only fetch when SKU is selected
    batchGroupIdentifier: batchGroupIdentifierForQuery,
    forecastedWeekNumber: forecastedWeekNumberForQuery,
  });

  // Show skeleton while loading OR while prerequisites aren't ready yet (query disabled, no data)
  const isLoadingHistoricalForecast =
    isLoadingHistorical || !historicalForecastResponse;
  const historicalForecastError = historicalError;
  const isLoadingFutureForecast =
    isLoadingFuture || !futureForecastResponse;
  const futureForecastError = futureError;

  // Extract API data from responses - ensure always arrays even on error
  const historicalApiData = useMemo(() => {
    try {
      const data = historicalForecastResponse?.data?.data;
      return Array.isArray(data) ? data : [];
    } catch {
      return [];
    }
  }, [historicalForecastResponse]);

  // Summary future API data (all SKUs, no SKU filter)
  const summaryFutureApiData = useMemo(() => {
    try {
      const data = summaryFutureForecastResponse?.data?.data;
      return Array.isArray(data) ? data : [];
    } catch {
      return [];
    }
  }, [summaryFutureForecastResponse]);

  // Future API data (with SKU filter for detailed view)
  const futureApiData = useMemo(() => {
    try {
      const data = futureForecastResponse?.data?.data;
      return Array.isArray(data) ? data : [];
    } catch {
      return [];
    }
  }, [futureForecastResponse]);

  // Extract batch_group_identifier and first week from future API data or selected version
  const batchGroupIdentifier = useMemo(() => {
    // Use selected version's batch_group_identifier if available, otherwise fall back to API data
    if (selectedVersionData?.batchGroupIdentifier) {
      return selectedVersionData.batchGroupIdentifier;
    }
    if (Array.isArray(futureApiData) && futureApiData.length > 0) {
      return futureApiData[0]?.batch_group_identifier || null;
    }
    return null;
  }, [futureApiData, selectedVersionData]);

  const firstWeekYrWkNb = useMemo(() => {
    if (Array.isArray(futureApiData) && futureApiData.length > 0) {
      return futureApiData[0]?.yr_wk_number || null;
    }
    return null;
  }, [futureApiData]);

  // Fetch insights
  const {
    data: insightsResponse,
    isLoading: isLoadingInsights,
    error: insightsError,
  } = useInsights({
    mlBuilderId: demandSource,
    runIdentifierId: batchGroupIdentifierForQuery || batchGroupIdentifier,
    yrWkNb: forecastedWeekNumberForQuery || firstWeekYrWkNb,
    aggregatedColumn: selectedSKU,
    enabled:
      !!demandSource &&
      (!!batchGroupIdentifierForQuery || !!batchGroupIdentifier) &&
      (!!forecastedWeekNumberForQuery || !!firstWeekYrWkNb) &&
      !!selectedSKU,
  });

  // Check if forecast is already published
  const { data: publishStatusResponse } = usePublishStatus(demandSource);

  const isPublished = publishStatusResponse?.data?.is_published ?? false;

  // State for future data interactions - initialize from API data
  const [frozenWeeks, setFrozenWeeks] = useState<Set<string>>(new Set());

  // Save forecast data mutation
  const saveForecastMutation = useSaveForecastData();

  // Generate historical weeks from historical API data only
  const historicalWeeks = useMemo(() => {
    try {
      if (Array.isArray(historicalApiData) && historicalApiData.length > 0) {
        return generateWeeksFromApiData(historicalApiData);
      }
      return [];
    } catch (error) {
      console.error("Error generating historical weeks from API data:", error);
      return [];
    }
  }, [historicalApiData]);

  // Generate base future weeks from future API data only (per-SKU / future view)
  const baseFutureWeeks = useMemo(() => {
    try {
      if (Array.isArray(futureApiData) && futureApiData.length > 0) {
        return generateWeeksFromApiData(futureApiData);
      }
      return [];
    } catch (error) {
      console.error("Error generating future weeks from API data:", error);
      return [];
    }
  }, [futureApiData]);

  // Generate summary weeks from summary API data (for summary view)
  const summaryBaseFutureWeeks = useMemo(() => {
    try {
      if (
        Array.isArray(summaryFutureApiData) &&
        summaryFutureApiData.length > 0
      ) {
        return generateWeeksFromApiData(summaryFutureApiData);
      }
      return [];
    } catch (error) {
      console.error(
        "Error generating summary future weeks from API data:",
        error,
      );
      return [];
    }
  }, [summaryFutureApiData]);

  // Generate future weeks with frozen status from state (user interactions override API data)
  const futureWeeks = useMemo(() => {
    return baseFutureWeeks.map((week) => ({
      ...week,
      isLocked: frozenWeeks.has(week.week),
    }));
  }, [baseFutureWeeks, frozenWeeks]);

  // Transform historical forecast data from historical API data only
  const initialHistoricalForecastData = useMemo(() => {
    try {
      if (
        Array.isArray(historicalApiData) &&
        historicalApiData.length > 0 &&
        Array.isArray(historicalWeeks) &&
        historicalWeeks.length > 0
      ) {
        return transformForecastData(
          historicalApiData,
          historicalWeeks,
          tableConfig,
          "historical",
        );
      }
      return [];
    } catch (error) {
      console.error("Error transforming historical forecast data:", error);
      return [];
    }
  }, [historicalApiData, historicalWeeks, tableConfig]);

  // Transform summary future forecast data from summary API data (all SKUs)
  // Create one row per SKU with Final Forecast values
  const initialSummaryFutureForecastData = useMemo(() => {
    try {
      if (
        Array.isArray(summaryFutureApiData) &&
        summaryFutureApiData.length > 0 &&
        Array.isArray(summaryBaseFutureWeeks) &&
        summaryBaseFutureWeeks.length > 0
      ) {
        // Group API data by SKU
        const skuDataMap = new Map<string, ForecastDataItem[]>();
        summaryFutureApiData.forEach((item) => {
          if (item.sku) {
            if (!skuDataMap.has(item.sku)) {
              skuDataMap.set(item.sku, []);
            }
            skuDataMap.get(item.sku)?.push(item);
          }
        });

        // Create a row for each SKU with Final Forecast values
        const skuRows: ForecastData[] = [];

        skuDataMap.forEach((items, sku) => {
          // Create weeks object for this SKU's Final Forecast values
          const finalForecastWeeks: {
            [key: string]:
              | string
              | number
              | { value: number; version?: string };
          } = {};

          // Create a map of yr_wk_number to item for quick lookup
          const weekDataMap = new Map<string, ForecastDataItem>();
          items.forEach((item) => {
            weekDataMap.set(item.yr_wk_number, item);
          });

          // Map each week to the Final Forecast value for this SKU
          summaryBaseFutureWeeks.forEach((week) => {
            if (week.yr_wk_number) {
              const item = weekDataMap.get(week.yr_wk_number);
              finalForecastWeeks[week.week] = item?.final_forecast ?? 0;
            } else {
              finalForecastWeeks[week.week] = 0;
            }
          });

          // Get customer_item_number from the first item (all items for a SKU should have the same value)
          const customerItemNumber = items[0]?.customer_item_number;

          // Create a row with SKU as the metric and Final Forecast values
          skuRows.push({
            metric: sku, // Use SKU as the metric name
            weeks: finalForecastWeeks,
            customer_item_number: customerItemNumber,
            item_name: items[0]?.item_name ?? "-",
          });
        });

        return skuRows;
      }
      return [];
    } catch (error) {
      console.error("Error transforming summary future forecast data:", error);
      return [];
    }
  }, [summaryFutureApiData, summaryBaseFutureWeeks]);

  // Transform future forecast data from future API data only (with SKU filter)
  // Use baseFutureWeeks to avoid circular dependency with frozenWeeks
  const initialFutureForecastData = useMemo(() => {
    try {
      if (
        Array.isArray(futureApiData) &&
        futureApiData.length > 0 &&
        Array.isArray(baseFutureWeeks) &&
        baseFutureWeeks.length > 0
      ) {
        return transformForecastData(
          futureApiData,
          baseFutureWeeks,
          tableConfig,
          "future",
        );
      }
      return [];
    } catch (error) {
      console.error("Error transforming future forecast data:", error);
      return [];
    }
  }, [futureApiData, baseFutureWeeks, tableConfig]);

  // Local state for historical data (read-only, no optimistic updates needed)
  const historicalForecastData = initialHistoricalForecastData;

  // Summary future data - source of truth from API (read-only, represents latest API state)
  // Uses summary data which includes all SKUs
  const [summaryFutureForecastData, setSummaryFutureForecastData] = useState<
    ForecastData[]
  >(initialSummaryFutureForecastData);

  // Local state for future data (supports optimistic updates, user edits)
  const [futureForecastDataState, setFutureForecastDataState] = useState<
    ForecastData[]
  >(initialFutureForecastData);

  // Track initial data for comparison
  const initialFutureForecastDataRef = useRef<ForecastData[]>(
    initialFutureForecastData,
  );
  const initialFrozenWeeksRef = useRef<Set<string>>(new Set());
  // Track when we're discarding changes to allow state updates
  const isDiscardingChangesRef = useRef<boolean>(false);
  // Track when we're navigating after discarding to bypass route change check
  const isNavigatingAfterDiscardRef = useRef<boolean>(false);

  // Update initial frozen weeks from API data (only when API data changes)
  // Preserves the order of data as received from the API
  useEffect(() => {
    const initialFrozen = new Set<string>();
    if (
      Array.isArray(futureApiData) &&
      futureApiData.length > 0 &&
      Array.isArray(baseFutureWeeks) &&
      baseFutureWeeks.length > 0
    ) {
      // Use baseFutureWeeks to map yr_wk_number to week keys (preserves API order)
      const yrWkToWeekKeyMap = new Map<string, string>();
      baseFutureWeeks.forEach((week) => {
        if (week.yr_wk_number) {
          yrWkToWeekKeyMap.set(week.yr_wk_number, week.week);
        }
      });

      // Mark weeks as frozen based on API data, preserving order
      futureApiData.forEach((item) => {
        if (item.is_locked) {
          const weekKey = yrWkToWeekKeyMap.get(item.yr_wk_number);
          if (weekKey) {
            initialFrozen.add(weekKey);
          }
        }
      });
    }
    initialFrozenWeeksRef.current = initialFrozen;
    setFrozenWeeks(initialFrozen);
  }, [futureApiData, baseFutureWeeks]);

  // Update summary future data when API data changes (source of truth)
  useEffect(() => {
    setSummaryFutureForecastData(initialSummaryFutureForecastData);
  }, [initialSummaryFutureForecastData]);

  // Update working state and initial ref when API data changes (only if no unsaved changes)
  useEffect(() => {
    // If we're discarding changes, always update to allow state reset
    if (isDiscardingChangesRef.current) {
      setFutureForecastDataState(initialFutureForecastData);
      initialFutureForecastDataRef.current = initialFutureForecastData;
      // Reset the flag after updating
      isDiscardingChangesRef.current = false;
      return;
    }

    // Check if there are unsaved changes by comparing working state with initial state
    const current = futureForecastDataState;
    const initial = initialFutureForecastDataRef.current;

    // If no data loaded yet, update immediately
    if (current.length === 0 && initial.length === 0) {
      setFutureForecastDataState(initialFutureForecastData);
      initialFutureForecastDataRef.current = initialFutureForecastData;
      return;
    }

    if (current.length !== initial.length) {
      // Different lengths - preserve working state (user has made changes)
      return;
    }

    let hasChanges = false;
    for (let i = 0; i < current.length; i++) {
      const currentRow = current[i];
      const initialRow = initial[i];

      if (!initialRow || currentRow.metric !== initialRow.metric) {
        hasChanges = true;
        break;
      }

      const weekKeys = new Set([
        ...Object.keys(currentRow.weeks),
        ...Object.keys(initialRow.weeks),
      ]);

      for (const weekKey of weekKeys) {
        const currentValue = currentRow.weeks[weekKey];
        const initialValue = initialRow.weeks[weekKey];

        if (typeof currentValue !== typeof initialValue) {
          hasChanges = true;
          break;
        }

        if (typeof currentValue === "object" && currentValue !== null) {
          if (
            typeof initialValue !== "object" ||
            initialValue === null ||
            "value" in currentValue !== "value" in initialValue
          ) {
            hasChanges = true;
            break;
          }
          if (
            "value" in currentValue &&
            "value" in initialValue &&
            currentValue.value !== initialValue.value
          ) {
            hasChanges = true;
            break;
          }
        } else if (currentValue !== initialValue) {
          hasChanges = true;
          break;
        }
      }

      if (hasChanges) break;
    }

    // Only update working state if there are no unsaved changes
    if (!hasChanges) {
      setFutureForecastDataState(initialFutureForecastData);
      initialFutureForecastDataRef.current = initialFutureForecastData;
    }
  }, [initialFutureForecastData, futureForecastDataState]);

  // Handle view change with unsaved changes check
  const handleViewChange = (view: "detailed" | "final-forecast") => {
    if (hasUnsavedChanges) {
      setPendingAction({ type: "view", value: view });
      setShowUnsavedChangesDialog(true);
    } else {
      setActiveView(view);
    }
  };

  // State for unsaved changes confirmation dialog
  const [showUnsavedChangesDialog, setShowUnsavedChangesDialog] =
    useState(false);
  const [pendingAction, setPendingAction] = useState<{
    type: "sku" | "demandSource" | "navigation" | "version" | "view";
    value?: string | null;
  } | null>(null);
  const pendingNavigationUrlRef = useRef<string | null>(null);

  // Function to check if there are unsaved changes
  // Compare working state with initial state (source of truth from API for selected SKU)
  const hasUnsavedChanges = useMemo(() => {
    const current = futureForecastDataState;
    const initial = initialFutureForecastDataRef.current;

    // If no data loaded yet, no unsaved changes
    if (current.length === 0 && initial.length === 0) return false;

    if (current.length !== initial.length) return true;

    for (let i = 0; i < current.length; i++) {
      const currentRow = current[i];
      const initialRow = initial[i];

      if (!initialRow || currentRow.metric !== initialRow.metric) return true;

      const currentWeeks = currentRow.weeks;
      const initialWeeks = initialRow.weeks;

      const weekKeys = new Set([
        ...Object.keys(currentWeeks),
        ...Object.keys(initialWeeks),
      ]);

      for (const weekKey of weekKeys) {
        const currentValue = currentWeeks[weekKey];
        const initialValue = initialWeeks[weekKey];

        // Compare values
        if (typeof currentValue !== typeof initialValue) return true;

        if (typeof currentValue === "object" && currentValue !== null) {
          if (
            typeof initialValue !== "object" ||
            initialValue === null ||
            "value" in currentValue !== "value" in initialValue
          )
            return true;
          if (
            "value" in currentValue &&
            "value" in initialValue &&
            currentValue.value !== initialValue.value
          )
            return true;
        } else if (currentValue !== initialValue) {
          return true;
        }
      }
    }

    // Also check frozen weeks
    const initialFrozenWeeks = initialFrozenWeeksRef.current;

    if (frozenWeeks.size !== initialFrozenWeeks.size) return true;
    for (const week of frozenWeeks) {
      if (!initialFrozenWeeks.has(week)) return true;
    }

    return false;
  }, [futureForecastDataState, frozenWeeks]);

  // Handle browser navigation (beforeunload) - for closing tab, refreshing, etc.
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (hasUnsavedChanges) {
        // Modern browsers require preventDefault and returnValue to be set
        e.preventDefault();
        // Modern browsers ignore custom messages, but we still need to set returnValue
        e.returnValue = "";
        return "";
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [hasUnsavedChanges]);

  // Handle Next.js client-side navigation
  useEffect(() => {
    const handleRouteChangeStart = (url: string) => {
      // Allow navigation if we're navigating after discarding changes
      if (isNavigatingAfterDiscardRef.current) {
        isNavigatingAfterDiscardRef.current = false;
        return;
      }
      if (hasUnsavedChanges && url !== router.asPath) {
        // Store the pending navigation URL
        pendingNavigationUrlRef.current = url;
        // Show the unsaved changes dialog
        setPendingAction({ type: "navigation", value: url });
        setShowUnsavedChangesDialog(true);
        // Prevent the route change by throwing an error
        // This is the documented Next.js pattern for preventing navigation
        router.events.emit("routeChangeError");
        throw "Route change aborted by user";
      }
    };

    router.events.on("routeChangeStart", handleRouteChangeStart);
    return () => {
      router.events.off("routeChangeStart", handleRouteChangeStart);
    };
  }, [hasUnsavedChanges, router]);

  // Handle navigation after user confirms discarding changes
  useEffect(() => {
    if (
      !showUnsavedChangesDialog &&
      pendingNavigationUrlRef.current &&
      pendingAction === null
    ) {
      const url = pendingNavigationUrlRef.current;
      pendingNavigationUrlRef.current = null;
      // Navigate to the pending URL
      router.push(url);
    }
  }, [showUnsavedChangesDialog, pendingAction, router]);

  const handleGenerateAllForecasts = () => {
    if (!selectedSKU) {
      toast({
        title: "No SKU Selected",
        description: "Please select a SKU to generate forecasts",
        variant: "destructive",
      });
      return;
    }
    // Refetch future forecast data with sku
    refetchFutureForecast();
    toast({
      title: "Generating Forecasts",
      description: "Generating forecasts for all SKUs...",
    });
  };

  // Handle workflow invocation
  const handleInvokeWorkflow = async () => {
    if (!demandSource) {
      toast({
        title: "No Demand Source Selected",
        description: "Please select a demand source to generate forecast",
        variant: "destructive",
      });
      return;
    }

    // Find the demand source name
    const source = demandSources.find((s) => s.id === demandSource);
    const sourceName = source?.display_name || `Workflow for ${demandSource}`;

    await invokeWorkflow(demandSource, sourceName, {
      invokingFromWorkbench: true,
    });
  };

  // Convert forecastDataState to API format for future weeks only
  const convertForecastDataToApiFormat = (): ForecastDataItem[] => {
    if (!selectedSKU || !demandSource) {
      return [];
    }

    const futureDataItems: ForecastDataItem[] = [];
    const futureWeekKeys = futureWeeks.map((week) => week.week);

    // Create a map of yr_wk_number to original API data items for quick lookup
    const apiDataMap = new Map<string, ForecastDataItem>();
    futureApiData.forEach((item) => {
      apiDataMap.set(item.yr_wk_number, item);
    });

    // Create mapping from week keys (W1, W2, etc.) to original API data items
    // Use futureWeeks order (which preserves API order) to ensure correct mapping
    const baseDataMap = new Map<string, ForecastDataItem>();
    futureWeeks.forEach((week) => {
      if (week.yr_wk_number) {
        const item = apiDataMap.get(week.yr_wk_number);
        if (item) {
          baseDataMap.set(week.week, item);
        }
      }
    });

    futureWeekKeys.forEach((weekKey) => {
      const baseItem = baseDataMap.get(weekKey);
      if (!baseItem) {
        // Skip if we can't find the base item
        return;
      }

      // Use the exact yr_wk_number from the original API data to preserve format
      const yrWkNumber = baseItem.yr_wk_number;

      // Extract values from futureForecastDataState (user's changes)
      const systemForecastRow = futureForecastDataState.find(
        (row) => row.metric === "System Forecast",
      );
      const finalForecastRow = futureForecastDataState.find(
        (row) => row.metric === "Final Forecast",
      );
      const safetyStockRow = futureForecastDataState.find(
        (row) => row.metric === "Safety Stock",
      );
      const adjustmentRow = futureForecastDataState.find(
        (row) => row.metric === "Adjustment",
      );
      const promotionRow = futureForecastDataState.find(
        (row) => row.metric === "Promotion",
      );
      const notesRow = futureForecastDataState.find(
        (row) => row.metric === "Notes",
      );

      // Extract values - use user's changes if present, otherwise preserve original API values
      // Demand is read-only, always use original
      const demand = baseItem.demand;

      // System Forecast - check if user changed it (compare with initial state)
      let systemForecast = baseItem.system_forecast;
      if (systemForecastRow?.weeks[weekKey]) {
        const value = systemForecastRow.weeks[weekKey];
        if (typeof value === "object" && value !== null && "value" in value) {
          systemForecast = value.value;
        } else if (typeof value === "number") {
          systemForecast = value;
        }
      }

      // Final Forecast - check if user changed it
      let finalForecast = baseItem.final_forecast;
      if (
        finalForecastRow?.weeks[weekKey] &&
        typeof finalForecastRow.weeks[weekKey] === "number"
      ) {
        finalForecast = finalForecastRow.weeks[weekKey];
      }

      // Safety Stock - check if user changed it
      let safetyStock = baseItem.safety_stock;
      if (
        safetyStockRow?.weeks[weekKey] &&
        typeof safetyStockRow.weeks[weekKey] === "number"
      ) {
        safetyStock = safetyStockRow.weeks[weekKey];
      }

      // Adjustments - check if user changed it
      let adjustments = baseItem.adjustments;
      const adjustmentValue = adjustmentRow?.weeks[weekKey];
      if (
        adjustmentValue &&
        typeof adjustmentValue === "string" &&
        adjustmentValue !== "-"
      ) {
        adjustments = parseInt(adjustmentValue.replace("+", "")) || 0;
      }

      // Promotions - check if user changed it
      let promotions = baseItem.promotions;
      if (promotionRow?.weeks[weekKey] === "Promotion") {
        promotions = true;
      } else if (promotionRow?.weeks[weekKey] === "-") {
        promotions = false;
      }

      // Notes - check if user changed it
      let notes = baseItem.notes || "";
      if (
        notesRow?.weeks[weekKey] &&
        typeof notesRow.weeks[weekKey] === "string"
      ) {
        const noteValue = notesRow.weeks[weekKey];
        notes = noteValue !== "-" ? noteValue : "";
      }

      // frozenWeeks is the source of truth for user's freeze/unfreeze actions
      // If week is in frozenWeeks, it's locked; otherwise, use original value
      const isLocked = frozenWeeks.has(weekKey);
      // Preserve all other original API values exactly as they were
      // Ensure forecasted_week_number is always included (required field)
      const forecastedWeekNumber = baseItem.forcasted_week_number ?? ""; // Fallback to 0 if undefined
      futureDataItems.push({
        yr_wk_number: yrWkNumber, // Preserve exact format from API
        sku: baseItem.sku || selectedSKU, // Use original SKU or fallback to selected
        system_forecast: systemForecast,
        final_forecast: finalForecast,
        safety_stock: safetyStock,
        adjustments: adjustments,
        promotions: promotions,
        is_locked: isLocked,
        demand: demand,
        is_frozen: baseItem.is_frozen, // Preserve original value
        notes: notes,
        forcasted_week_number: forecastedWeekNumber, // Always include forecasted_week_number
        customer_item_number: baseItem.customer_item_number, // Preserve original value
        item_name: baseItem.item_name ?? "",
        avg_13_week_sales: baseItem.avg_13_week_sales ?? 0,
        avg_52_week_fcst: baseItem.avg_52_week_fcst ?? 0,
        Seasonality: baseItem.Seasonality ?? 0,
        batch_group_identifier: baseItem.batch_group_identifier ?? "",
        Replenishment: baseItem.Replenishment ?? 0,
        store_count: baseItem.store_count ?? 0,
        avg_u_s_wk: baseItem.avg_u_s_wk ?? 0,
        adj_u_s_wk: baseItem.adj_u_s_wk ?? 0,
        holiday_weights: baseItem.holiday_weights ?? 0,
        number_of_holidays: baseItem.number_of_holidays ?? 0,
        promotion_weights: baseItem.promotion_weights ?? 0,
      });
    });

    return futureDataItems;
  };

  const handleSaveAll = async () => {
    if (!selectedSKU) {
      toast({
        title: "No SKU Selected",
        description: "Please select a SKU to save forecast data",
        variant: "destructive",
      });
      return;
    }

    if (!demandSource) {
      toast({
        title: "No Demand Source Selected",
        description: "Please select a demand source to save forecast data",
        variant: "destructive",
      });
      return;
    }

    if (futureWeeks.length === 0) {
      toast({
        title: "No Future Data",
        description: "No future forecast data available to save",
        variant: "destructive",
      });
      return;
    }

    try {
      const futureData = convertForecastDataToApiFormat();
      if (futureData.length === 0) {
        toast({
          title: "No Data to Save",
          description: "No forecast data to save",
          variant: "destructive",
        });
        return;
      }

      await saveForecastMutation.mutateAsync({
        mlBuilderId: demandSource,
        payload: {
          sku: selectedSKU,
          data: futureData,
        },
      });

      toast({
        title: "Saved Successfully",
        description: "All forecast data has been saved successfully",
      });

      // Update summary state and initial ref after successful save to clear unsaved changes flag
      setSummaryFutureForecastData(futureForecastDataState);
      initialFutureForecastDataRef.current = futureForecastDataState;
      // Update initial frozen weeks ref
      initialFrozenWeeksRef.current = new Set(frozenWeeks);
    } catch (error) {
      console.error("Error saving forecast data:", error);
      toast({
        title: "Save Failed",
        description: "Failed to save forecast data. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleRefresh = async () => {
    if (!demandSource) {
      toast({
        title: "No Demand Source Selected",
        description: "Please select a demand source to refresh",
        variant: "destructive",
      });
      return;
    }

    try {
      setIsRefreshing(true);
      toast({
        title: "Syncing",
        description: "Syncing data ...",
      });
      await refetchStatus();
      toast({
        title: "Syncing Successfully",
        description: "Data has been synced successfully",
      });
    } catch (error) {
      console.error("Error syncing data:", error);
      toast({
        title: "Syncing Failed",
        description: "Failed to sync data. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsRefreshing(false);
    }
  };

  // Helper function to calculate final forecast
  const isAdjustmentRow = (row: ForecastData) =>
    row.configKey === "adjustments" ||
    /^adjustment_\d+$/.test(row.configKey || "");

  const calculateFinalForecast = (
    forecastData: ForecastData[],
    week: string,
  ): number => {
    // Get system forecast
    const systemForecastRow = forecastData.find(
      (row) => row.configKey === "system_forecast",
    );
    let systemForecast = 0;
    if (systemForecastRow) {
      const value = systemForecastRow.weeks[week];
      if (typeof value === "object" && value !== null && "value" in value) {
        systemForecast = value.value;
      } else if (typeof value === "number") {
        systemForecast = value;
      }
    }

    // Sum ALL adjustment rows
    let totalAdjustment = 0;
    forecastData.filter(isAdjustmentRow).forEach((row) => {
      const value = row.weeks[week];
      if (typeof value === "string") {
        totalAdjustment += parseInt(value.replace("+", "")) || 0;
      } else if (typeof value === "number") {
        totalAdjustment += value;
      }
    });

    // Get safety stock
    const safetyStockRow = forecastData.find(
      (row) => row.configKey === "safety_stock",
    );
    let safetyStock = 0;
    if (safetyStockRow) {
      const value = safetyStockRow.weeks[week];
      if (typeof value === "number") {
        safetyStock = value;
      }
    }

    let baseForecast = systemForecast + totalAdjustment + safetyStock;

    // If Promotion is enabled, apply promotion weights:
    // final = base + (promotion_weights * base)
    const promotionRow = forecastData.find(
      (row) => row.configKey === "promotion",
    );
    const isPromotionEnabled = promotionRow?.weeks[week] === "Promotion";

    if (isPromotionEnabled) {
      const promoWeightsRow = forecastData.find(
        (row) => row.configKey === "promotion_weights",
      );
      let promoWeight = 0;
      if (promoWeightsRow) {
        const pw = promoWeightsRow.weeks[week];
        if (typeof pw === "number") {
          promoWeight = pw;
        } else if (typeof pw === "object" && pw !== null && "value" in pw) {
          promoWeight = pw.value;
        }
      }
      baseForecast = baseForecast + promoWeight * baseForecast;
    }

    return baseForecast;
  };

  // Future Data handlers
  const handleAdjustmentChange = (
    week: string,
    adjustment: number,
    justification: string,
    adjustmentKey?: string,
  ) => {
    const targetKey = adjustmentKey || "adjustments";
    setFutureForecastDataState((prev) => {
      // Update the specific adjustment row by configKey
      const updated = prev.map((row) => {
        if (row.configKey === targetKey) {
          return {
            ...row,
            weeks: {
              ...row.weeks,
              [week]:
                adjustment >= 0 ? `+${adjustment}` : adjustment.toString(),
            },
          };
        }
        return row;
      });

      // Get current note for this week
      const notesRow = updated.find((row) => row.configKey === "notes");
      const currentNote = notesRow?.weeks[week];
      const existingNote =
        typeof currentNote === "string" &&
        currentNote !== "-" &&
        currentNote !== "0"
          ? currentNote
          : "";

      // Append justification to existing note
      const updatedNote = existingNote
        ? `${existingNote}\n\nAdjustment justification: ${justification}`
        : `Adjustment justification: ${justification}`;

      // Update notes with appended justification
      const withNotes = updated.map((row) => {
        if (row.configKey === "notes") {
          return {
            ...row,
            weeks: {
              ...row.weeks,
              [week]: updatedNote || "-",
            },
          };
        }
        return row;
      });

      // Calculate final forecast from sum of ALL adjustments
      const finalForecast = calculateFinalForecast(withNotes, week);
      return withNotes.map((row) => {
        if (row.configKey === "final_forecast") {
          return {
            ...row,
            weeks: {
              ...row.weeks,
              [week]: finalForecast,
            },
          };
        }
        return row;
      });
    });
    toast({
      title: "Adjustment displayed in table",
      description: `Please press save button to confirm the changes`,
    });
  };

  const handleSafetyStockChange = (week: string, value: number) => {
    setFutureForecastDataState((prev) => {
      const updated = prev.map((row) => {
        if (row.configKey === "safety_stock") {
          return {
            ...row,
            weeks: {
              ...row.weeks,
              [week]: value,
            },
          };
        }
        return row;
      });

      const finalForecast = calculateFinalForecast(updated, week);
      return updated.map((row) => {
        if (row.configKey === "final_forecast") {
          return {
            ...row,
            weeks: {
              ...row.weeks,
              [week]: finalForecast,
            },
          };
        }
        return row;
      });
    });
    toast({
      title: "Safety Stock displayed in table",
      description: `Please press save button to confirm the changes`,
    });
  };

  const handleFrozenToggle = (week: string, frozen: boolean) => {
    setFrozenWeeks((prev) => {
      const newSet = new Set(prev);
      if (frozen) {
        newSet.add(week);
      } else {
        newSet.delete(week);
      }
      return newSet;
    });
    toast({
      title: frozen ? "Week Frozen" : "Week Unfrozen",
      description: `${week} is now ${frozen ? "frozen" : "editable"}`,
    });
  };

  const handlePromotionToggle = (week: string, enabled: boolean) => {
    setFutureForecastDataState((prev) => {
      const updated = prev.map((row) => {
        if (row.metric === "Promotion") {
          return {
            ...row,
            weeks: {
              ...row.weeks,
              [week]: enabled ? "Promotion" : "-",
            },
          };
        }
        return row;
      });

      const finalForecast = calculateFinalForecast(updated, week);
      return updated.map((row) => {
        if (row.configKey === "final_forecast") {
          return {
            ...row,
            weeks: {
              ...row.weeks,
              [week]: finalForecast,
            },
          };
        }
        return row;
      });
    });
  };

  const handleNoteChange = (week: string, note: string) => {
    setFutureForecastDataState((prev) =>
      prev.map((row) => {
        if (row.metric === "Notes") {
          return {
            ...row,
            weeks: {
              ...row.weeks,
              [week]: note || "-",
            },
          };
        }
        return row;
      }),
    );
    toast({
      title: "Note displayed in table",
      description: `Please press save button to confirm the changes`,
    });
  };

  // Filter data to show only Final Forecast row for final forecast view
  // Use summary data which has one row per SKU
  const finalForecastData = useMemo(() => {
    // In final forecast view, use summary data (one row per SKU)
    if (activeView === "final-forecast") {
      // Summary data already has one row per SKU with Final Forecast values
      return summaryFutureForecastData;
    }
    // In detailed view, use working state
    return futureForecastDataState.filter(
      (row) => row.metric === "Final Forecast",
    );
  }, [activeView, summaryFutureForecastData, futureForecastDataState]);
  return (
    <ResizableLayout
      forceSheet
      documentationData={{
        data: documentationQuery.data,
        isLoading: documentationQuery.isLoading,
        error: documentationQuery.error,
      }}
    >
      <div className="w-full space-y-6">
        {/* Header Section */}
        <div className="space-y-1">
          <h1 className="text-xl font-semibold text-gray-900 dark:text-gray-50 tracking-tight">
            Workbench
          </h1>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            View forecasts, analyze SKUs, and make adjustments
          </p>
        </div>

        {/* Main Content Area */}
        <div className="flex gap-4">
          {/* SKU Sidebar - Only visible in detailed view */}
          {activeView !== "final-forecast" && (
            <div className="flex-shrink-0 sticky top-[15px] self-start">
              <SKUSidebar
                mlBuilderId={demandSource}
                selectedSKU={selectedSKU}
                onSKUSelect={handleSKUChange}
                onGenerateAllForecasts={handleGenerateAllForecasts}
                onSaveAll={handleSaveAll}
                onGenerateForecast={handleInvokeWorkflow}
                isGenerating={isInvoking}
                isCollapsed={isSKUSidebarCollapsed}
                demandSource={demandSource}
                onDemandSourceChange={handleDemandSourceChange}
                hasFutureForecastData={futureForecastDataState.length > 0}
                versions={forecastVersions}
                selectedVersion={selectedVersion}
                onVersionChange={handleVersionChange}
              />
            </div>
          )}

          {/* Right Section - Workbench Header, Insights, and Tables */}
          <div className="flex-1 min-w-0 space-y-6">
            {/* Workbench Header */}
            <WorkbenchHeader
              activeView={activeView}
              onViewChange={handleViewChange}
              demandSource={demandSource}
              modelTrainedDate={modelTrainedDate}
              lastExecutionStatus={lastExecutionStatus}
              onRefresh={handleRefresh}
              isRefreshing={isRefreshing}
              isGenerating={isInvoking}
              isCollapsed={isSKUSidebarCollapsed}
              onToggleCollapse={() =>
                setIsSKUSidebarCollapsed(!isSKUSidebarCollapsed)
              }
            />

            {/* Insights & Recommendations - Only show in detailed view */}
            {activeView === "detailed" && (
              <div className="flex-shrink-0 self-start">
                <InsightsRecommendations
                  insightsText={insightsResponse?.data?.insights}
                  isLoading={isLoadingInsights}
                  error={insightsError}
                  sku={selectedSKU}
                  mlBuilderId={demandSource}
                  runIdentifierId={batchGroupIdentifier}
                  yrWkNb={firstWeekYrWkNb}
                  aggregatedColumn={selectedSKU}
                />
              </div>
            )}

            {/* Tables Section */}
            <div className="min-w-0">
              {activeView === "final-forecast" ? (
                <div className="grid grid-cols-1 ">
                  <FinalForecastView
                    isLoading={isLoadingSummaryFuture}
                    error={summaryFutureError}
                    weeks={summaryBaseFutureWeeks}
                    data={finalForecastData}
                    mlBuilderId={demandSource}
                    demandSource={demandSource}
                    onDemandSourceChange={handleDemandSourceChange}
                    versions={forecastVersions}
                    selectedVersion={selectedVersion}
                    onVersionChange={handleVersionChange}
                    isExecuted={selectedDemandSource?.is_executed ?? true}
                  />
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                  {/* Historical Forecasting Table */}
                  <div className="min-w-0 overflow-hidden">
                    {isLoadingHistoricalForecast ? (
                      <div className="bg-white dark:bg-background rounded-xl border border-gray-200 dark:border-gray-800 shadow-xl overflow-hidden">
                        {/* Header Skeleton */}
                        <div className="p-5 border-b border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/30">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <Skeleton className="h-10 w-10 rounded-lg" />
                              <div className="space-y-2">
                                <Skeleton className="h-6 w-40" />
                                <Skeleton className="h-4 w-32" />
                              </div>
                            </div>
                            <Skeleton className="h-8 w-32" />
                          </div>
                        </div>
                        {/* Table Skeleton */}
                        <div className="p-6">
                          <div className="overflow-x-auto">
                            {/* Header row */}
                            <div className="flex gap-4 pb-4 border-b border-gray-200 dark:border-gray-800 mb-4">
                              <Skeleton className="h-5 w-32 flex-shrink-0" />
                              {[...Array(6)].map((_, i) => (
                                <Skeleton
                                  key={i}
                                  className="h-5 w-24 flex-1 min-w-[120px]"
                                />
                              ))}
                            </div>
                            {/* Data rows */}
                            <div className="space-y-3">
                              {[...Array(9)].map((_, rowIndex) => (
                                <div key={rowIndex} className="flex gap-4 py-2">
                                  <Skeleton className="h-4 w-32 flex-shrink-0" />
                                  {[...Array(6)].map((_, colIndex) => (
                                    <Skeleton
                                      key={colIndex}
                                      className="h-4 w-24 flex-1 min-w-[120px]"
                                    />
                                  ))}
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                        {/* Footer with loading indicator */}
                        <div className="px-5 py-3 border-t border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/30">
                          <div className="flex items-center justify-center gap-2">
                            <Loader size={20} strokeWidth={6} />
                            <span className="text-xs text-gray-600 dark:text-gray-400 animate-pulse">
                              Loading historical forecast data...
                            </span>
                          </div>
                        </div>
                      </div>
                    ) : historicalForecastError ? (
                      <div className="bg-white dark:bg-background rounded-lg border border-red-200 dark:border-red-800 shadow-lg p-8 text-center">
                        <p className="text-red-600 dark:text-red-400">
                          Error loading historical forecast data:{" "}
                          {historicalForecastError?.message || "Unknown error"}
                        </p>
                      </div>
                    ) : (
                      <ForecastingTable
                        weeks={historicalWeeks}
                        data={historicalForecastData}
                        isFutureData={false}
                        isPublished={isPublished}
                      />
                    )}
                  </div>

                  {/* Future Data Table */}
                  <div className="min-w-0 overflow-hidden">
                    {isLoadingFutureForecast ? (
                      <div className="bg-white dark:bg-background rounded-xl border border-gray-200 dark:border-gray-800 shadow-xl overflow-hidden">
                        {/* Header Skeleton */}
                        <div className="p-5 border-b border-gray-200 dark:border-gray-800 bg-blue-50/30 dark:bg-blue-950/20">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <Skeleton className="h-10 w-10 rounded-lg" />
                              <div className="space-y-2">
                                <Skeleton className="h-6 w-40" />
                                <Skeleton className="h-4 w-32" />
                              </div>
                            </div>
                            <Skeleton className="h-8 w-32" />
                          </div>
                        </div>
                        {/* Table Skeleton */}
                        <div className="p-6">
                          <div className="overflow-x-auto">
                            {/* Header row */}
                            <div className="flex gap-4 pb-4 border-b border-gray-200 dark:border-gray-800 mb-4">
                              <Skeleton className="h-5 w-32 flex-shrink-0" />
                              {[...Array(6)].map((_, i) => (
                                <Skeleton
                                  key={i}
                                  className="h-5 w-24 flex-1 min-w-[120px]"
                                />
                              ))}
                            </div>
                            {/* Data rows */}
                            <div className="space-y-3">
                              {[...Array(9)].map((_, rowIndex) => (
                                <div key={rowIndex} className="flex gap-4 py-2">
                                  <Skeleton className="h-4 w-32 flex-shrink-0" />
                                  {[...Array(6)].map((_, colIndex) => (
                                    <Skeleton
                                      key={colIndex}
                                      className="h-4 w-24 flex-1 min-w-[120px]"
                                    />
                                  ))}
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                        {/* Footer with loading indicator */}
                        <div className="px-5 py-3 border-t border-gray-200 dark:border-gray-800 bg-blue-50/30 dark:bg-blue-950/20">
                          <div className="flex items-center justify-center gap-2">
                            <Loader size={20} strokeWidth={6} />
                            <span className="text-xs text-gray-600 dark:text-gray-400 animate-pulse">
                              Loading future forecast data...
                            </span>
                          </div>
                        </div>
                      </div>
                    ) : futureForecastError ? (
                      <div className="bg-white dark:bg-background rounded-lg border border-red-200 dark:border-red-800 shadow-lg p-8 text-center">
                        <p className="text-red-600 dark:text-red-400">
                          Error loading future forecast data:{" "}
                          {futureForecastError?.message || "Unknown error"}
                        </p>
                      </div>
                    ) : (
                      <ForecastingTable
                        weeks={futureWeeks}
                        data={futureForecastDataState}
                        isFutureData={true}
                        onAdjustmentChange={handleAdjustmentChange}
                        onSafetyStockChange={handleSafetyStockChange}
                        onFrozenToggle={handleFrozenToggle}
                        onPromotionToggle={handlePromotionToggle}
                        onNoteChange={handleNoteChange}
                        isPublished={isPublished}
                        onSave={handleSaveAll}
                      />
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Unsaved Changes Confirmation Dialog */}
        <Dialog
          open={showUnsavedChangesDialog}
          onOpenChange={setShowUnsavedChangesDialog}
        >
          <DialogContent size="sm">
            <DialogHeader>
              <DialogTitle>Unsaved Changes</DialogTitle>
              <DialogDescription>
                You have unsaved changes in the future forecast table. If you
                continue, your changes will be lost. Do you want to save your
                changes before continuing?
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={handleCancelUnsavedChanges}>
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={handleConfirmUnsavedChanges}
              >
                Discard Changes
              </Button>
              <Button
                onClick={async () => {
                  // Save changes first, then proceed
                  try {
                    await handleSaveAll();
                    handleConfirmUnsavedChanges();
                  } catch (error) {
                    // If save fails, don't proceed with the action
                    console.error("Failed to save changes:", error);
                  }
                }}
              >
                Save & Continue
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </ResizableLayout>
  );
}

WorkbenchPage.getLayout = function getLayout(page: ReactElement) {
  return <DashboardLayout centerChildren={true}>{page}</DashboardLayout>;
};
