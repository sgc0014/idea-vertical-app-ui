import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { cn, roundToTwo } from "@workspace/ui/lib/utils";
import {
  smartFormat,
  extractValueAndUnit,
} from "@workspace/ui/lib/value-formatting-service";
import {
  CheckCircle,
  Circle,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  BarChart3,
  Package,
  TriangleAlert,
} from "lucide-react";
import {
  FilterPanel,
  type FilterConfig,
} from "@workspace/ui/components/filter-panel";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@workspace/ui/components/accordion";
import { InfoIcon } from "@workspace/ui/components/dashboard/info-icon";
import {
  AnomalyData,
  transformAnomalyToAlert,
} from "@/utilities/transform-root-cause-data";
import { useDashboardStore } from "@workspace/ui/context/dashboard-context";
import AnomaliesPagination from "@/components/ui/anomalies-pagination";

// Generic card data structure that matches the data morphing layer output
import { alertStageOptions } from "@/hooks/use-alert-management";
import AlertsTable from "@/components/alerts/system-alert-section/components/alerts-table";
import AcknowledgeButton from "@/components/alerts/system-alert-section/components/acknowledge-button";
import { useAlert } from "@/contexts/alert-context";
import { useTranslation } from "@workspace/ui/hooks/use-translation";
// Local-only filtering for lifecycle anomalies table

export interface LifecycleCardData {
  id: string;
  title: string;
  values: Record<string, any>; // Generic key-value pairs from field mappings
  metadata: Record<string, any>; // All additional data (labels, units, colors, etc.)
  yieldDirection?: "up" | "down" | "neutral";
  status?: "completed" | "in-progress" | "warning" | "pending";
  anomalies?: string[];
  drilldownConfig?: {
    enabled: boolean;
    title: string;
    description?: string;
    chartType:
      | "number"
      | "advanced-metrics"
      | "data-table"
      | "lifecycle"
      | "echarts";
    config: any;
    size?: "sm" | "md" | "lg" | "xl";
    data?: Array<{
      source: "cube" | "api" | "static";
      dateFilter?: string;
      cubeQuery?: {
        measures?: string[];
        dimensions: string[];
        filters?: Array<{
          member: string;
          operator: string;
          values?: string[];
        }>;
        timeDimensions?: Array<{
          dimension: string;
          dateRange?: [string, string];
          granularity?: string;
        }>;
        order?: Record<string, "asc" | "desc">;
        limit?: number;
      };
      apiEndpoint?: string;
      staticData?: any;
    }>;
  };
}

export interface LifecycleChartConfig {
  title?: string;
  titleIcon?: string; // Icon name to display beside the title
  subtitle?: string;
  infoTag?: string; // ID to scroll to in documentation panel
  cards: LifecycleCardData[];
  className?: string;
  style?: React.CSSProperties;
  // Loading flags
  filtersLoading?: boolean;
  cardsLoading?: boolean;
  // Individual filter loading states
  filterLoadingStates?: Record<string, boolean>;
  // Filters configuration - maximum of 3 filters
  filters?: FilterConfig[];
  // Filter options populated from dynamic-chart-renderer
  filterOptions?: Record<string, Array<{ label: string; value: string }>>;
  // Callback for filter value changes
  onFilterChange?: (filterLabel: string, newValue: string) => void;
  // Lazy loading callbacks for filter options
  onLoadMoreFilterOptions?: (
    filterLabel: string,
    page: number,
    limit: number,
    searchTerm?: string
  ) => Promise<{
    options: Array<{ label: string; value: string }>;
    hasMore: boolean;
    total?: number;
  }>;
  // Callback to update filter options (for lazy loading)
  onFilterOptionsUpdate?: (
    filterLabel: string,
    options: Array<{ label: string; value: string }>
  ) => void;
  // Callback to refetch recommendations data
  onRefetchRecommendations?: () => void;
  // Drilldown callback
  onDrilldown?: (drilldownConfig: any, data?: any) => void;
  // Recommendations configuration
  recommendations?: {
    title?: string;
    subtitle?: string;
    dataSource: {
      source: "cube" | "api";
      cubeQuery?: {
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
      };
      apiEndpoint?: string;
      method?: "GET" | "POST";
      headers?: Record<string, string>;
      body?: any;
    };
  };
  // Recommendations data and loading state (populated by dynamic-chart-renderer)
  recommendationsData?: {
    anomalies: AnomalyData[];
    anomalyCount: number;
  };
  recommendationsLoading?: boolean;
  // Configuration for rendering
  displayConfig?: {
    // Which values to display and their labels
    valueLabels?: Record<string, string>;
    // Which values should be treated as percentages
    percentageValues?: string[];
    // Which values should be treated as status indicators
    statusValues?: string[];
    // Color configuration
    colors?: {
      positive?: string;
      negative?: string;
      neutral?: string;
      status?: {
        completed?: string;
        "in-progress"?: string;
        warning?: string;
        pending?: string;
      };
    };
  };
  lifecycleConfig?: {
    borderColor?: string;
  };
}

export interface LifecycleChartProps {
  config: LifecycleChartConfig;
  className?: string;
  style?: React.CSSProperties;
}

const LifecycleCard: React.FC<{
  card: LifecycleCardData;
  displayConfig?: LifecycleChartConfig["displayConfig"];
  // selectedLotNumber?: string;
  animationDelay?: number;
  stepNumber?: number;
  onDrilldown?: (drilldownConfig: any, data?: any) => void;
  filterValues?: Record<string, string>;
}> = ({
  card,
  displayConfig,
  // selectedLotNumber,
  animationDelay,
  stepNumber,
  onDrilldown,
  filterValues,
}) => {
  const { t } = useTranslation();
  const getStatusIcon = () => {
    // Get status from card.status or from values.value4 (status value)
    const status = (card.status || card.values?.value4 || "pending") as
      | "completed"
      | "in-progress"
      | "warning"
      | "pending";
    const statusColors = displayConfig?.colors?.status;
    const iconColor = statusColors?.[status] || "#6b7280";

    switch (status) {
      case "completed":
        return <CheckCircle className="w-5 h-5" style={{ color: iconColor }} />;
      case "in-progress":
        return <Circle className="w-5 h-5" style={{ color: iconColor }} />;
      case "warning":
        return (
          <AlertTriangle className="w-5 h-5" style={{ color: iconColor }} />
        );
      default:
        return <></>;
    }
  };

  const getValuePrefix = (value: any, key: string) => {
    if (
      typeof value === "number" &&
      displayConfig?.percentageValues?.includes(key)
    ) {
      return value > 0 ? "+" : "";
    }
    return "";
  };

  const formatValue = (value: any, key: string) => {
    // Handle null, undefined, or empty values - show 0 instead of N/A
    if (value === null || value === undefined || value === "") {
      return { value: "0", unit: "" };
    }

    // Get the unit from metadata
    const unit =
      card.metadata?.measureUnits?.[key] ||
      card.metadata?.[`${key}_unit`] ||
      "";

    // For percentage values, use percentage formatting
    if (displayConfig?.percentageValues?.includes(key)) {
      const formattedValue = `${getValuePrefix(value, key)}${smartFormat(value, key, unit)}`;
      return extractValueAndUnit(formattedValue);
    }

    // For temperature values, handle specially to avoid double units
    if (
      key.toLowerCase().includes("temperature") ||
      key.toLowerCase().includes("temp") ||
      unit.includes("°")
    ) {
      // For temperature, format the number with commas and use the configured unit
      const numValue =
        typeof value === "number"
          ? roundToTwo(value)
          : roundToTwo(parseFloat(value));
      const formattedValue = isNaN(numValue)
        ? String(value)
        : numValue.toLocaleString(undefined, {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          });
      return { value: formattedValue, unit };
    }

    // For other values, use smart formatting for the value but keep the configured unit
    if (typeof value === "number" || typeof value === "string") {
      // Use smart formatting for consistent decimal handling
      const formattedValue = smartFormat(roundToTwo(Number(value)), key, unit);
      // Extract the formatted value but use our configured unit
      const { value: extractedValue } = extractValueAndUnit(formattedValue);

      return { value: extractedValue, unit };
    }

    return { value: String(value), unit };
  };

  // Get card styling from metadata
  const cardStyle = card.metadata?.cardStyle || {};
  const backgroundColor = cardStyle.backgroundColor || "hsl(var(--background))";

  // Extract main values for the side-by-side layout
  const mainValues = Object.entries(card.values || {})
    .filter(([key]) => {
      // Skip status values only
      if (displayConfig?.statusValues?.includes(key)) return false;
      return true;
    })
    .slice(0, 3); // Take first 3 values to include yield values

  // Get yield direction for arrow icon
  const getYieldArrow = (value: number, key: string) => {
    // For yield-related values, green only if above 100%
    if (key.toLowerCase().includes("yield")) {
      if (value > 100) {
        return <TrendingUp className="w-7 h-7 text-green-600" />;
      } else if (value < 0) {
        return <TrendingDown className="w-7 h-7 text-red-600" />;
      }
      return <TrendingDown className="w-7 h-7 text-red-600" />;
    }

    // For other percentage values, always show red downward trend
    return <TrendingDown className="w-7 h-7 text-red-600" />;
  };

  // Check if a value is a percentage
  const isPercentageValue = (key: string, value: any) => {
    const unit = card.metadata?.measureUnits?.[key] || "";

    // Exclude temperature values (they have degree symbols and shouldn't show trend icons)
    if (
      key.toLowerCase().includes("temperature") ||
      key.toLowerCase().includes("temp") ||
      unit.includes("°")
    ) {
      return false;
    }

    // Check if unit is explicitly "%" - this is the primary indicator
    if (unit === "%") {
      return true;
    }

    // Convert string values to numbers for comparison
    const numericValue =
      typeof value === "string"
        ? roundToTwo(parseFloat(value))
        : roundToTwo(value);
    const isNumericValue =
      typeof numericValue === "number" && !isNaN(numericValue);

    // Only apply yield logic if there's NO unit specified (fallback case)
    // This prevents treating "kg" values as percentages just because they have "yield" in the key
    if (!unit && isNumericValue && key.toLowerCase().includes("yield")) {
      // Check if the value falls within percentage range (0-100)
      if (numericValue >= 0 && numericValue <= 100) {
        return true;
      }
    }

    return false;
  };

  // Check if drilldown is enabled
  const hasDrilldown = card.drilldownConfig?.enabled && card.drilldownConfig;

  // Handle card click for drilldown
  const handleCardClick = () => {
    if (hasDrilldown && card.drilldownConfig && onDrilldown) {
      onDrilldown(card.drilldownConfig, {
        card,
        values: card.values,
        // Pass filter values to drilldown (from parent lifecycle chart)
        lifecycleFilters: filterValues,
      });
    }
  };

  return (
    <div
      className={cn(
        "rounded-2xl p-1  relative bg-background overflow-hidden",
        hasDrilldown &&
          "cursor-pointer hover:shadow-lg transition-shadow duration-200"
      )}
      style={{
        opacity: 0,
        transform: "translateY(20px)",
        animation: `fadeInUp 800ms ease-out ${animationDelay}ms forwards`,
        background: `linear-gradient(180deg, ${backgroundColor} 0%, rgba(255, 255, 255, 1) 100%)`,
      }}
      onClick={handleCardClick}
    >
      {/* Header Section with Colored Background */}
      <div className="p-3 text-white relative text-center rounded-2xl mb-4">
        {/* Process Step Number */}
        {stepNumber && (
          <div className="inline-flex items-center justify-center w-6 h-6 bg-black text-white text-sm font-bold rounded-full mr-3">
            {stepNumber}
          </div>
        )}
        <br />

        {/* Title */}
        <span className="font-semibold text-sm text-black">{t(card.title)}</span>

        {/* Status Icon */}
        <div className="absolute top-3 right-3">{getStatusIcon()}</div>
      </div>

      {/* Body Section with White Background */}
      <div className="p-4">
        {/* Main Values - Vertical Stack Layout */}
        {mainValues.length > 0 && (
          <div className="space-y-4 mb-4">
            {mainValues.map(([key, value]) => {
              const label =
                card.metadata?.measureLabels?.[key] ||
                displayConfig?.valueLabels?.[key] ||
                card.metadata?.[`${key}_label`] ||
                key;
              const { value: formattedValue, unit } = formatValue(
                roundToTwo(Number(value)),
                key
              );
              const isPercentage = isPercentageValue(key, value);

              return (
                <div key={key} className="flex items-end justify-between">
                  <div className="text-start">
                    <div className="text-xs text-gray-500 mb-1">{t(label)}</div>
                    <div
                      className={cn(
                        "text-2xl font-bold text-text",
                        isPercentage
                          ? (() => {
                              const numericValue =
                                typeof value === "string"
                                  ? parseFloat(value)
                                  : value;
                              // For yield-related values, green only if above 100%
                              if (key.toLowerCase().includes("yield")) {
                                if (numericValue > 100) return "text-green-600";
                                if (numericValue < 0) return "text-red-600";
                                return "text-red-600";
                              }
                              // For other percentage values, always use red
                              return "text-red-600";
                            })()
                          : ""
                      )}
                    >
                      {isPercentage &&
                        key.toLowerCase().includes("yield") &&
                        (typeof value === "string"
                          ? parseFloat(value)
                          : value) > 100 &&
                        "+"}
                      {formattedValue}
                      {unit && (
                        <span
                          className={cn(
                            "ml-1",
                            isPercentage
                              ? (() => {
                                  const numericValue =
                                    typeof value === "string"
                                      ? parseFloat(value)
                                      : value;
                                  // For yield-related values, green only if above 100%
                                  if (key.toLowerCase().includes("yield")) {
                                    if (numericValue > 100)
                                      return "text-green-600";
                                    if (numericValue < 0) return "text-red-600";
                                    return "text-red-600";
                                  }
                                  // For other percentage values, always use red
                                  return "text-red-600";
                                })()
                              : "text-gray-600"
                          )}
                        >
                          {unit}
                        </span>
                      )}
                    </div>
                  </div>
                  {/* Show trend icon for percentage values */}
                  {isPercentage && (
                    <div className="flex-shrink-0">
                      {getYieldArrow(
                        typeof value === "string" ? parseFloat(value) : value,
                        key
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Yield Value - Below main values with trend icon */}
        {/* Removed yield value and trend icon section */}
      </div>
    </div>
  );
};

const LifecycleAnomalies: React.FC<{
  data?: {
    anomalies: AnomalyData[];
    anomalyCount: number;
  };
  loading?: boolean;
  filter?: Record<string, string>;
}> = ({ data, loading = false }) => {
  const { t } = useTranslation();
  const { acknowledgeAlert, isUpdatingStatus } = useAlert();
  const { setLifecycleAnomaliesAccordionOpen } = useDashboardStore();

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Local state for anomalies with updated status
  const [localAnomalies, setLocalAnomalies] = useState<AnomalyData[]>([]);
  const [columnFilters, setColumnFilters] = useState<
    Record<string, string | number | Array<string | number> | null>
  >({});
  const handleAccordionChange = (value: string) => {
    setLifecycleAnomaliesAccordionOpen(value === "item-1");
  };

  // Apply column filters to local anomalies before pagination
  const filteredAnomalies = useMemo(() => {
    if (!localAnomalies || localAnomalies.length === 0) return [];

    const satisfies = (alert: any) => {
      if (columnFilters.severity && columnFilters.severity !== "all") {
        if (Array.isArray(columnFilters.severity)) {
          const severityLower = alert.severity?.toLowerCase();
          const filterValuesLower = columnFilters.severity.map((v) =>
            String(v).toLowerCase()
          );
          if (!filterValuesLower.includes(severityLower)) return false;
        } else {
          const severityLower = alert.severity?.toLowerCase();
          const filterValueLower = String(columnFilters.severity).toLowerCase();
          if (severityLower !== filterValueLower) return false;
        }
      }

      if (columnFilters.type && columnFilters.type !== "all") {
        if (Array.isArray(columnFilters.type)) {
          const typeLower = alert.type?.toLowerCase();
          const filterValuesLower = columnFilters.type.map((v) =>
            String(v).toLowerCase()
          );
          if (!filterValuesLower.includes(typeLower)) return false;
        } else {
          const typeLower = alert.type?.toLowerCase();
          const filterValueLower = String(columnFilters.type).toLowerCase();
          if (typeLower !== filterValueLower) return false;
        }
      }

      if (columnFilters.stage && columnFilters.stage !== "all") {
        if (Array.isArray(columnFilters.stage)) {
          if (!columnFilters.stage.includes(alert.stage)) return false;
        } else {
          if (alert.stage !== columnFilters.stage) return false;
        }
      }

      if (columnFilters.lot && columnFilters.lot !== "all") {
        if (Array.isArray(columnFilters.lot)) {
          if (!alert.lot || !columnFilters.lot.includes(alert.lot))
            return false;
        } else {
          if (alert.lot !== columnFilters.lot) return false;
        }
      }

      if (columnFilters.customer_po && columnFilters.customer_po !== "all") {
        if (Array.isArray(columnFilters.customer_po)) {
          if (
            !alert.customer_po ||
            !columnFilters.customer_po.includes(alert.customer_po)
          )
            return false;
        } else {
          if (alert.customer_po !== columnFilters.customer_po) return false;
        }
      }

      if (columnFilters.product_sku && columnFilters.product_sku !== "all") {
        if (Array.isArray(columnFilters.product_sku)) {
          if (
            !alert.product_sku ||
            !columnFilters.product_sku.includes(alert.product_sku)
          )
            return false;
        } else {
          if (alert.product_sku !== columnFilters.product_sku) return false;
        }
      }

      return true;
    };

    return localAnomalies.filter((a) => satisfies(transformAnomalyToAlert(a)));
  }, [localAnomalies, columnFilters]);

  // Calculate pagination values based on filtered anomalies
  const totalCount = filteredAnomalies.length || 0;
  const totalPages = Math.ceil(totalCount / pageSize);
  const hasNextPage = currentPage < totalPages;
  const hasPreviousPage = currentPage > 1;

  // Sync local anomalies with data prop
  useEffect(() => {
    if (data?.anomalies) {
      setLocalAnomalies(data.anomalies);
    }
  }, [data?.anomalies]);

  // Get paginated anomalies from locally filtered state
  const paginatedAnomalies = useMemo(() => {
    if (!filteredAnomalies || filteredAnomalies.length === 0) return [];

    const startIndex = (currentPage - 1) * pageSize;
    const endIndex = startIndex + pageSize;
    return filteredAnomalies.slice(startIndex, endIndex);
  }, [filteredAnomalies, currentPage, pageSize]);

  // Reset to first page when data changes (only when new data is loaded, not when status updates)
  useEffect(() => {
    setCurrentPage(1);
  }, [data?.anomalyCount]);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const handlePageSizeChange = (newPageSize: number) => {
    setPageSize(newPageSize);
    setCurrentPage(1); // Reset to first page when page size changes
  };

  // Custom acknowledge handler that updates local anomalies status
  const handleAcknowledge = useCallback(
    (alert: any, status: any) => {
      acknowledgeAlert(alert, status);

      // Update local anomalies status immediately
      setLocalAnomalies((prevAnomalies) =>
        prevAnomalies.map((anomaly) => {
          const anomalyId = anomaly["ANOMALY_NUMBER.id"];
          if (anomalyId === alert.id) {
            return {
              ...anomaly,
              "ANOMALY_NUMBER.status": status.toUpperCase(),
            };
          }
          return anomaly;
        })
      );
    },
    [acknowledgeAlert]
  );

  const handleColumnFilterQuery = useCallback(
    async (
      columnKey: string,
      page: number,
      limit: number,
      searchTerm?: string
    ): Promise<{
      options: Array<{ label: string; value: string | number }>;
      hasMore: boolean;
      total?: number;
    }> => {
      // Build unique options from local anomalies
      const alerts = localAnomalies.map((a) => transformAnomalyToAlert(a));

      const valueExtractor: Record<
        string,
        (a: any) => string | number | undefined
      > = {
        severity: (a) => a.severity,
        type: (a) => a.type,
        stage: (a) => a.stage,
        lot: (a) => a.lot,
        customer_po: (a) => a.customer_po,
        product_sku: (a) => a.product_sku,
      };

      const extract = valueExtractor[columnKey];
      if (!extract) {
        return { options: [], hasMore: false, total: 0 };
      }

      const uniqueValues = new Set<string | number>();
      for (const alert of alerts) {
        const val = extract(alert);
        if (val !== undefined && val !== null && String(val).trim() !== "") {
          uniqueValues.add(val);
        }
      }

      let values = Array.from(uniqueValues).map((v) => ({
        label: String(v),
        value: v,
      }));

      if (searchTerm && searchTerm.trim() !== "") {
        const term = searchTerm.toLowerCase();
        values = values.filter((opt) => opt.label.toLowerCase().includes(term));
      }

      values.sort((a, b) =>
        a.label < b.label ? -1 : a.label > b.label ? 1 : 0
      );

      const total = values.length;
      const start = (page - 1) * limit;
      const end = start + limit;
      const pageOptions = values.slice(start, end);
      const hasMore = end < total;

      return { options: pageOptions, hasMore, total };
    },
    [localAnomalies]
  );
  return (
    <div>
      <Accordion
        type="single"
        collapsible
        id="lifecycle-anomalies-accordion"
        value={undefined}
        onValueChange={handleAccordionChange}
      >
        <AccordionItem
          value="item-1"
          className="border-0 bg-gray-50 rounded-xl"
        >
          <AccordionTrigger className="bg-gray-50 p-3 rounded-xl w-full">
            <div className="flex gap-2 items-center">
              <TriangleAlert className="w-4 h-4 text-red-500" />
              <span className="text-sm">
                {`${totalCount} ${t("anomalies detected in current batch")}`}
              </span>
            </div>
          </AccordionTrigger>
          <AccordionContent className="p-0">
            <div className="max-h-[383px] overflow-y-auto">
              <div className="p-4 space-y-4">
                {loading ? (
                  <div className="flex items-center justify-center py-8">
                    <div className="w-4 h-4 border-2 border-border border-t-transparent rounded-full animate-spin"></div>
                    <span className="ml-2 text-sm text-muted-foreground">
                      {t("Loading anomalies...")}
                    </span>
                  </div>
                ) : paginatedAnomalies.length > 0 ? (
                  <AlertsTable
                    alerts={paginatedAnomalies.map((a) =>
                      transformAnomalyToAlert(a)
                    )}
                    alertStageOptions={alertStageOptions}
                    maxHeight="400px"
                    columnFilters={columnFilters}
                    onColumnFilterChange={setColumnFilters}
                    onLoadMoreFilterOptions={handleColumnFilterQuery}
                    actionButtons={(alert) => (
                      <AcknowledgeButton
                        alert={alert}
                        isUpdatingStatus={isUpdatingStatus}
                        onAcknowledge={handleAcknowledge}
                      />
                    )}
                  />
                ) : (
                  <div className="flex items-center justify-center py-8">
                    <span className="text-sm text-muted-foreground">
                      {t("No anomalies found")}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Pagination */}
            {totalCount > 0 && (
              <AnomaliesPagination
                currentPage={currentPage}
                totalPages={totalPages}
                totalCount={totalCount}
                pageSize={pageSize}
                hasNextPage={hasNextPage}
                hasPreviousPage={hasPreviousPage}
                onPageChange={handlePageChange}
                onPageSizeChange={handlePageSizeChange}
                isLoading={loading}
                showPageSizeSelector={true}
              />
            )}
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  );
};

// Lifecycle card skeleton component
const LifecycleCardSkeleton: React.FC<{ animationDelay?: number }> = ({
  animationDelay = 0,
}) => {
  return (
    <div
      className="rounded-lg border border-border relative bg-background overflow-hidden"
      style={{
        opacity: 0,
        transform: "translateY(20px)",
        animation: `fadeInUp 800ms ease-out ${animationDelay}ms forwards`,
      }}
    >
      {/* Header Section Skeleton */}
      <div className="p-3 bg-blue-200 relative rounded-lg mb-3.2">
        <div className="flex items-center">
          <div className="w-6 h-6 bg-gray-400 rounded-full mr-3" />
          <div className="h-4 w-24 bg-gray-400 rounded" />
        </div>
        <div className="absolute top-3 right-3 w-5 h-5 bg-gray-400 rounded-full" />
      </div>

      {/* Body Section Skeleton */}
      <div className="p-4">
        {/* Main Values Vertical Stack Skeleton */}
        <div className="space-y-3 mb-3">
          <div className="flex items-end justify-between">
            <div className="text-start">
              <div className="h-3 w-16 bg-gray-300 rounded mb-1" />
              <div className="h-6 w-20 bg-gray-300 rounded" />
            </div>
            {/* Only show trend icon placeholder for percentage-like values */}
            <div className="w-6 h-6 bg-gray-300 rounded flex-shrink-0" />
          </div>
          <div className="flex items-end justify-between">
            <div className="text-start">
              <div className="h-3 w-16 bg-gray-300 rounded mb-1" />
              <div className="h-6 w-20 bg-gray-300 rounded" />
            </div>
            {/* Only show trend icon placeholder for percentage-like values */}
            <div className="w-6 h-6 bg-gray-300 rounded flex-shrink-0" />
          </div>
          <div className="flex items-end justify-between">
            <div className="text-start">
              <div className="h-3 w-16 bg-gray-300 rounded mb-1" />
              <div className="h-6 w-20 bg-gray-300 rounded" />
            </div>
            {/* Only show trend icon placeholder for percentage-like values */}
            <div className="w-6 h-6 bg-gray-300 rounded flex-shrink-0" />
          </div>
        </div>
      </div>
    </div>
  );
};

// Recommendations skeleton component
const RecommendationsSkeleton: React.FC = () => {
  return (
    <div className="bg-muted/50 rounded-lg p-4">
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <div className="w-4 h-4 border-2 border-border border-t-transparent rounded-full animate-spin"></div>
        Loading anomalies...
      </div>
    </div>
  );
};

export const LifecycleChart: React.FC<LifecycleChartProps> = ({
  config,
  className,
  style,
}) => {
  const { t } = useTranslation();
  const { setLifecycleAnomaliesAccordionOpen } = useDashboardStore();
  const [filterValues, setFilterValues] = useState<Record<string, string>>(
    () => {
      // Initialize with empty values - let user choose
      const initialValues: Record<string, string> = {};
      config.filters?.forEach((filter) => {
        initialValues[filter.label] = ""; // Start with empty values
      });
      return initialValues;
    }
  );

  // Function to get the title icon component
  const getTitleIcon = (iconName?: string) => {
    if (!iconName) {
      return null;
    }

    const iconMap: Record<string, React.ComponentType<any>> = {
      BarChart3: BarChart3,
      Package: Package,
      // Add more icons as needed
    };

    const IconComponent = iconMap[iconName];

    if (IconComponent) {
      const iconElement = <IconComponent className="w-5 h-5 mr-2" />;
      return iconElement;
    } else {
      return null;
    }
  };

  const handleFilterChange = (filterLabel: string, newValue: string) => {
    setLifecycleAnomaliesAccordionOpen(false);
    // Update local state

    setFilterValues((prev) => {
      const newValues = {
        ...prev,
        [filterLabel]: newValue,
      };
      return newValues;
    });

    // Call the onFilterChange callback from the renderer to update queries
    if (config.onFilterChange) {
      config.onFilterChange(filterLabel, newValue);
    }
  };

  // Update filter values when config filter structure changes (not values)
  // Only sync when filters are added/removed, not when their values change
  // This prevents overwriting user selections when parent updates config
  const prevFiltersRef = useRef<FilterConfig[] | undefined>(config.filters);
  useEffect(() => {
    const prevFilters = prevFiltersRef.current;
    const currentFilters = config.filters;

    // Check if filter structure changed (added/removed filters)
    const prevLabels = new Set(prevFilters?.map((f) => f.label) || []);
    const currentLabels = new Set(currentFilters?.map((f) => f.label) || []);
    const structureChanged =
      prevLabels.size !== currentLabels.size ||
      Array.from(prevLabels).some((label) => !currentLabels.has(label)) ||
      Array.from(currentLabels).some((label) => !prevLabels.has(label));

    if (structureChanged) {
      // Only update when structure changes, merge with existing values
      setFilterValues((prevFilterValues) => {
        const newFilterValues: Record<string, string> = { ...prevFilterValues };
        currentFilters?.forEach((filter) => {
          // Only set if this is a new filter (not in previous state)
          if (!prevLabels.has(filter.label)) {
            newFilterValues[filter.label] = filter.value || "";
          }
          // Keep existing value if filter already exists
        });
        // Remove filters that no longer exist
        Object.keys(newFilterValues).forEach((label) => {
          if (!currentLabels.has(label)) {
            delete newFilterValues[label];
          }
        });
        return newFilterValues;
      });
      prevFiltersRef.current = currentFilters;
    } else {
      // Update ref even if structure didn't change
      prevFiltersRef.current = currentFilters;
    }
  }, [config.filters]);

  return (
    <div
      className={cn("w-full overflow-visible h-full", className)}
      style={style}
    >
      {/* Container with background */}
      <div
        className="bg-background-second rounded-2xl h-full border p-4 relative overflow-visible"
        style={{
          borderColor:
            config.lifecycleConfig?.borderColor || "hsl(var(--border))",
          borderWidth: "1px",
        }}
      >
        {/* Header */}
        <div className="mb-4 flex items-center justify-between">
          <div className="min-w-0 flex-1 overflow-hidden">
            {config.title && (
              <h2 className="md:text-lg font-semibold text-text flex items-center gap-2 overflow-hidden">
                {(() => {
                  const icon = getTitleIcon(config.titleIcon);
                  return icon;
                })()}
                <span className="truncate block overflow-hidden text-ellipsis whitespace-nowrap">
                  {t(config.title)}
                </span>
                <InfoIcon infoTag={config.infoTag} />
              </h2>
            )}
            {config.subtitle && (
              <p className="text-sm text-text truncate overflow-hidden text-ellipsis whitespace-nowrap">
                {t(config.subtitle).replace(
                  "{{lotNumber}}",
                  filterValues["Lot Number"] || t("No Lot Selected")
                )}  
              </p>
            )}
          </div>

          {/* Filters */}
          {config.filters && config.filters.length > 0 && (
            <div className="max-w-full overflow-visible flex-shrink-0 relative">
              <FilterPanel
                filters={config.filters}
                filterOptions={config.filterOptions}
                filterValues={filterValues}
                onFilterChange={handleFilterChange}
                onLoadMoreFilterOptions={config.onLoadMoreFilterOptions}
                onFilterOptionsUpdate={config.onFilterOptionsUpdate}
                loading={config.filtersLoading}
                filterLoadingStates={config.filterLoadingStates}
                maxFilters={4}
              />
            </div>
          )}
        </div>

        {/* Cards */}
        <div
          className={`flex overflow-x-auto gap-4 w-full pb-2 scrollbar-hide hover:scrollbar-default ${
            config.recommendationsLoading ||
            (!!config.recommendationsData?.anomalyCount &&
              config.recommendationsData?.anomalyCount > 0 &&
              Object.values(filterValues).some(
                (value) => value && value.trim() !== ""
              ))
              ? "pb-8"
              : ""
          }`}
        >
          {config.cardsLoading || !config.cards || config.cards.length === 0
            ? Array.from({ length: 6 }).map((_, index: number) => (
                <div key={index} className="flex-shrink-0 w-[260px]">
                  <LifecycleCardSkeleton animationDelay={index * 100} />
                </div>
              ))
            : config.cards.map((card, index) => (
                <div key={card.id} className="flex-shrink-0 w-[260px]">
                  <LifecycleCard
                    key={`${card.id}-${filterValues["Lot Number"] || "no-lot"}-${filterValues["Customer PO"] || "no-po"}`}
                    card={card}
                    displayConfig={config.displayConfig}
                    // selectedLotNumber={filterValues["Lot Number"]}
                    animationDelay={index * 100}
                    stepNumber={index + 1} // Pass step number
                    onDrilldown={config.onDrilldown}
                    filterValues={filterValues}
                  />
                </div>
              ))}
        </div>

        {/* Recommendations */}
        {/* {(anamolyData?.data?.total_anomaly_records ?? 0) > 0 && (
          <div className="w-full mt-6">
            {config.recommendationsLoading ? (
              <RecommendationsSkeleton />
            ) : ( */}

        {config.recommendationsLoading ? (
          <RecommendationsSkeleton />
        ) : (
          !!config.recommendationsData?.anomalyCount &&
          config.recommendationsData?.anomalyCount > 0 &&
          // Only show anomalies if at least one filter is applied
          Object.values(filterValues).some(
            (value) => value && value.trim() !== ""
          ) && (
            <LifecycleAnomalies
              data={config.recommendationsData}
              loading={config.recommendationsLoading}
              filter={filterValues}
            />
          )
        )}
      </div>

      {/* Animation keyframes */}
      <style jsx>{`
        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </div>
  );
};

export default LifecycleChart;
