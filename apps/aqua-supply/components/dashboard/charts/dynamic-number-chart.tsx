import React, { useMemo } from "react";
import { cn } from "@/lib/utils";
import { getIconComponent, IconConfig } from "@/lib/icon-mapper";
import { FilterPanel, type FilterConfig } from "@/components/ui/filter-panel";

export interface NumberChartConfig {
  // Display configuration
  title?: string;
  subtitle?: string;
  prefix?: string;
  suffix?: string;
  unit?: string;
  decimalPlaces?: number;
  showTrend?: boolean;
  trendValue?: number;
  trendDirection?: "up" | "down" | "neutral";
  trendDescription?: string;

  // Styling configuration
  size?: "sm" | "md" | "lg" | "xl";
  alignment?: "left" | "center" | "right";
  color?: string;
  backgroundColor?: string;
  borderColor?: string;
  borderRadius?: number;

  // Typography configuration
  titleFontSize?: string;
  valueFontSize?: string;
  subtitleFontSize?: string;
  fontWeight?: "normal" | "medium" | "semibold" | "bold" | "extrabold";

  // Icon configuration
  icon?: IconConfig;

  // Animation configuration
  animateOnLoad?: boolean;
  animationDuration?: number;

  // Layout configuration
  padding?: string;
  margin?: string;
  width?: string;
  height?: string;

  // Filter configuration - maximum of 3 filters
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
  // Loading flags
  filtersLoading?: boolean;
  // Individual filter loading states
  filterLoadingStates?: Record<string, boolean>;

  // Drilldown callback
  onDrilldown?: (drilldownConfig: any, data?: any) => void;

  // Drilldown configuration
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

export interface DynamicNumberChartProps {
  data: number;
  config: NumberChartConfig;
  className?: string;
  style?: React.CSSProperties;
  onValueClick?: (value: number) => void;
  loading?: boolean;
  // Filter-related props
  filterOptions?: Record<string, Array<{ label: string; value: string }>>;
  filterValues?: Record<string, string>; // Add this prop to receive current filter values
  onFilterChange?: (filterLabel: string, newValue: string) => void;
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
  onFilterOptionsUpdate?: (
    filterLabel: string,
    options: Array<{ label: string; value: string }>
  ) => void;
  // Drilldown callback
  onDrilldown?: (drilldownConfig: any, data?: any) => void;
}

export const DynamicNumberChart: React.FC<DynamicNumberChartProps> = ({
  data,
  config,
  className,
  style,
  onValueClick,
  loading = false,
  filterOptions,
  filterValues,
  onFilterChange,
  onLoadMoreFilterOptions,
  onFilterOptionsUpdate,
  onDrilldown,
}) => {
  // Check if drilldown is enabled and has actual configuration
  const hasDrilldown =
    config.drilldownConfig?.enabled && config.drilldownConfig;
  // Only show cursor pointer when there's an actual drilldown configuration
  // Remove onValueClick from isClickable since it's not a drilldown feature
  const isClickable = hasDrilldown;

  // Debug drilldown configuration
  console.log("DynamicNumberChart drilldown debug:", {
    hasDrilldown,
    isClickable,
    drilldownConfig: config.drilldownConfig,
    onDrilldown: !!onDrilldown,
    drilldownEnabled: config.drilldownConfig?.enabled,
    onValueClick: !!onValueClick,
    willShowCursor: isClickable,
  });

  // Handle chart click for drilldown or value click
  const handleChartClick = () => {
    console.log("DynamicNumberChart clicked:", {
      hasDrilldown,
      drilldownConfig: config.drilldownConfig,
      onDrilldown: !!onDrilldown,
      onValueClick: !!onValueClick,
    });

    if (hasDrilldown && config.drilldownConfig && onDrilldown) {
      console.log("Triggering drilldown:", config.drilldownConfig);
      onDrilldown(config.drilldownConfig, { value: data, config });
    } else if (onValueClick) {
      onValueClick(data);
    }
  };

  // Debug filter props and component re-renders
  React.useEffect(() => {
    console.log("DynamicNumberChart render/update:", {
      data,
      loading,
      filters: config.filters,
      filterOptions: Object.keys(filterOptions || {}),
      filterValues,
      selectedFilterValues:
        filterValues ||
        (config.filters
          ? config.filters.reduce(
              (acc, filter) => {
                acc[filter.label] = filter.value;
                return acc;
              },
              {} as Record<string, string>
            )
          : {}),
    });
  }, [data, loading, config.filters, filterOptions, filterValues]);

  // Debug when loading state changes
  React.useEffect(() => {
    console.log("DynamicNumberChart loading state changed:", {
      loading,
      data,
      hasFilters: config.filters && config.filters.length > 0,
    });
  }, [loading, data, config.filters]);

  // Merge config with defaults - wrapped in useMemo to fix dependency issue
  const finalConfig = useMemo(
    () => ({
      size: "md",
      alignment: "left",
      color: "text-foreground",
      backgroundColor: "bg-background",
      borderColor: "border-border",
      titleFontSize: "text-sm",
      valueFontSize: "text-6xl",
      subtitleFontSize: "text-xs",
      showTrend: false,
      fontWeight: "semibold",
      animateOnLoad: true,
      animationDuration: 1000,
      padding: "1rem",
      borderRadius: 8,
      ...config,
    }),
    [config]
  );

  // Format the number based on configuration - moved before early return to fix conditional hook call
  const formattedValue = useMemo(() => {
    const {
      decimalPlaces = 0,
      prefix = "",
      suffix = "",
      unit = "",
    } = finalConfig;
    const formatted = Number(data).toFixed(decimalPlaces);
    return { value: `${prefix}${formatted}${suffix}`, unit };
  }, [data, finalConfig]);

  // Don't show skeleton for entire component - only show loading state for the number value
  // This keeps the filter panel and card structure stable while data loads

  // Size classes mapping
  const sizeClasses: Record<
    string,
    { container: string; title: string; value: string; subtitle: string }
  > = {
    sm: {
      container: "p-3",
      title: "text-xs font-medium",
      value: "text-4xl font-bold",
      subtitle: "text-xs",
    },
    md: {
      container: "p-4",
      title: "text-sm font-medium",
      value: "text-6xl font-bold",
      subtitle: "text-xs",
    },
    lg: {
      container: "p-6",
      title: "text-base font-medium",
      value: "text-8xl font-bold",
      subtitle: "text-sm",
    },
    xl: {
      container: "p-8",
      title: "text-lg font-medium",
      value: "text-9xl font-bold",
      subtitle: "text-base",
    },
  };

  // Alignment classes
  const alignmentClasses: Record<string, string> = {
    left: "text-left",
    center: "text-center",
    right: "text-right",
  };

  // Font weight classes
  const fontWeightClasses: Record<string, string> = {
    normal: "font-normal",
    medium: "font-medium",
    semibold: "font-semibold",
    bold: "font-bold",
    extrabold: "font-extrabold",
  };

  // Trend indicator component
  const TrendIndicator = () => {
    if (!finalConfig.showTrend || finalConfig.trendValue === undefined)
      return null;

    const {
      trendDirection = "neutral",
      trendValue,
      trendDescription,
    } = finalConfig;

    const getTrendColor = () => {
      if (trendDirection === "up") return "text-green-600";
      if (trendDirection === "down") return "text-red-600";
      return "text-gray-600";
    };

    const getTrendIcon = () => {
      if (trendDirection === "up") return "↗";
      if (trendDirection === "down") return "↘";
      return "→";
    };

    return (
      <div className={cn("flex gap-1", getTrendColor())}>
        <div className="flex items-center gap-1">
          <span className="text-sm">{getTrendIcon()}</span>
          <span className="text-sm font-medium">
            {trendValue > 0 ? "+" : ""}
            {trendValue}%
          </span>
        </div>
        {trendDescription && (
          <span className="text-xs text-gray-500 dark:text-gray-400">
            {trendDescription}
          </span>
        )}
      </div>
    );
  };

  // Animation styles
  const animationStyles = finalConfig.animateOnLoad
    ? {
        animation: `fadeInUp ${finalConfig.animationDuration}ms ease-out`,
      }
    : {};

  return (
    <>
      {config.filters && config.filters.length > 0 ? (
        // With filters - use container structure like lifecycle chart
        <div className={cn("w-full overflow-visible", className)} style={style}>
          {/* Container with background */}
          <div
            className="bg-background rounded-lg p-4 relative overflow-visible border"
            style={{
              borderColor: finalConfig.borderColor || "hsl(var(--border))",
              borderWidth: "1px",
            }}
          >
            {/* Filters positioned above the card */}
            <div className="mb-4 flex justify-end w-full">
              <div className="max-w-full overflow-hidden">
                <FilterPanel
                  filters={config.filters}
                  filterOptions={filterOptions || {}}
                  filterValues={
                    filterValues ||
                    config.filters.reduce(
                      (acc, filter) => {
                        acc[filter.label] = filter.value;
                        return acc;
                      },
                      {} as Record<string, string>
                    )
                  }
                  onFilterChange={onFilterChange || (() => {})}
                  onLoadMoreFilterOptions={onLoadMoreFilterOptions}
                  onFilterOptionsUpdate={onFilterOptionsUpdate}
                  loading={false}
                  filterLoadingStates={config.filterLoadingStates}
                  maxFilters={3}
                />
              </div>
            </div>

            {/* Number card container */}
            <div
              className={cn(
                "relative rounded-lg border transition-all duration-200 hover:shadow-md overflow-hidden w-full p-4",
                sizeClasses[finalConfig.size || "md"].container,
                alignmentClasses[finalConfig.alignment || "center"],
                fontWeightClasses[finalConfig.fontWeight || "semibold"],
                isClickable && "cursor-pointer"
              )}
              style={{
                backgroundColor: finalConfig.backgroundColor || undefined,
                borderColor: finalConfig.borderColor || "hsl(var(--border))",
                borderWidth: "1px",
                borderRadius: `${finalConfig.borderRadius || 8}px`,
                padding: finalConfig.padding,
                margin: finalConfig.margin,
                width: finalConfig.width,
                height: finalConfig.height,
                color: finalConfig.color || undefined,
                ...animationStyles,
              }}
              onClick={handleChartClick}
              title={
                hasDrilldown ? "Click to view drilled down view" : undefined
              }
            >
              {/* Main container with flex column to enable bottom positioning */}
              <div className="flex flex-col h-full">
                {/* Main Value and Icon Row - Top */}
                <div className="flex items-center justify-between mb-3">
                  <div
                    className={cn(
                      "leading-tight text-gray-900 dark:text-gray-100 font-bold",
                      !finalConfig.valueFontSize &&
                        sizeClasses[finalConfig.size || "md"].value,
                      onValueClick && "cursor-pointer hover:opacity-80"
                    )}
                    style={{
                      fontSize: finalConfig.valueFontSize || undefined,
                    }}
                  >
                    {loading ? (
                      <div className="flex items-center justify-center">
                        <div className="animate-pulse bg-muted rounded h-16 w-32"></div>
                      </div>
                    ) : (
                      <>
                        {formattedValue.value}
                        {formattedValue.unit && (
                          <span className="text-gray-600 ml-1">
                            {formattedValue.unit}
                          </span>
                        )}
                      </>
                    )}
                  </div>

                  {/* Icon aligned with main value */}
                  {finalConfig.icon && finalConfig.icon.name && (
                    <div className="flex-shrink-0">
                      {(() => {
                        const IconComponent = getIconComponent(
                          finalConfig.icon.name
                        );
                        if (!IconComponent) return null;

                        return (
                          <IconComponent
                            size={finalConfig.icon.size || 20}
                            className={cn(
                              "text-gray-400 dark:text-gray-500",
                              finalConfig.icon.color &&
                                `text-[${finalConfig.icon.color}]`
                            )}
                          />
                        );
                      })()}
                    </div>
                  )}
                </div>

                {/* Spacer to push title and subtitle to bottom */}
                <div className="flex-1" />

                {/* Title and Subtitle - Bottom */}
                <div className="mt-auto">
                  {/* Title */}
                  {finalConfig.title && (
                    <div
                      className={cn(
                        "text-gray-900 dark:text-gray-100 mb-2",
                        !finalConfig.titleFontSize &&
                          sizeClasses[finalConfig.size || "md"].title
                      )}
                      style={{
                        fontSize: finalConfig.titleFontSize || undefined,
                      }}
                    >
                      {finalConfig.title}
                    </div>
                  )}

                  {/* Subtitle */}
                  {finalConfig.subtitle && (
                    <div
                      className={cn(
                        "text-gray-600 dark:text-gray-400 font-normal",
                        !finalConfig.subtitleFontSize &&
                          sizeClasses[finalConfig.size || "md"].subtitle
                      )}
                      style={{
                        fontSize: finalConfig.subtitleFontSize || undefined,
                      }}
                    >
                      {loading ? (
                        <div className="animate-pulse bg-muted rounded h-3 w-24"></div>
                      ) : (
                        finalConfig.subtitle
                      )}
                    </div>
                  )}

                  {/* Trend Indicator */}
                  {finalConfig.showTrend &&
                    finalConfig.trendValue !== undefined && (
                      <div className="mt-2">
                        <TrendIndicator />
                      </div>
                    )}
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        // Without filters - render number card directly
        <div
          className={cn(
            "relative rounded-lg border bg-background-second transition-all duration-200 hover:shadow-md overflow-hidden w-full p-4",
            sizeClasses[finalConfig.size || "md"].container,
            alignmentClasses[finalConfig.alignment || "center"],
            fontWeightClasses[finalConfig.fontWeight || "semibold"],
            isClickable && "cursor-pointer",
            className
          )}
          style={{
            borderColor: finalConfig.borderColor || "hsl(var(--border))",
            borderWidth: "1px",
            borderRadius: `${finalConfig.borderRadius || 8}px`,
            padding: finalConfig.padding,
            margin: finalConfig.margin,
            width: finalConfig.width,
            height: finalConfig.height,
            color: finalConfig.color || undefined,
            ...animationStyles,
            ...style,
          }}
          onClick={handleChartClick}
          title={hasDrilldown ? "Click to view drilled down view" : undefined}
        >
          {/* Main container with flex column to enable bottom positioning */}
          <div className="flex flex-col h-full">
            {/* Main Value and Icon Row - Top */}
            <div className="flex items-center justify-between mb-3">
              <div
                className={cn(
                  "leading-tight text-text font-bold",
                  !finalConfig.valueFontSize &&
                    sizeClasses[finalConfig.size || "md"].value,
                  onValueClick && "cursor-pointer hover:opacity-80"
                )}
                style={{
                  fontSize: finalConfig.valueFontSize || undefined,
                }}
              >
                {loading ? (
                  <div className="flex items-center justify-center">
                    <div className="animate-pulse bg-muted rounded h-16 w-32"></div>
                  </div>
                ) : (
                  <>
                    {formattedValue.value}
                    {formattedValue.unit && (
                      <span className="text-gray-600 dark:text-gray-500 ml-1">
                        {formattedValue.unit}
                      </span>
                    )}
                  </>
                )}
              </div>

              {/* Icon aligned with main value */}
              {finalConfig.icon && finalConfig.icon.name && (
                <div className="flex-shrink-0">
                  {(() => {
                    const IconComponent = getIconComponent(
                      finalConfig.icon.name
                    );
                    if (!IconComponent) return null;

                    return (
                      <IconComponent
                        size={finalConfig.icon.size || 20}
                        className={cn(
                          finalConfig.icon.color &&
                            `text-[${finalConfig.icon.color}]`
                        )}
                      />
                    );
                  })()}
                </div>
              )}
            </div>

            {/* Spacer to push title and subtitle to bottom */}
            <div className="flex-1" />

            {/* Title and Subtitle - Bottom */}
            <div className="mt-auto">
              {/* Title */}
              {finalConfig.title && (
                <div
                  className={cn(
                    "text-text mb-2",
                    !finalConfig.titleFontSize &&
                      sizeClasses[finalConfig.size || "md"].title
                  )}
                  style={{
                    fontSize: finalConfig.titleFontSize || undefined,
                  }}
                >
                  {finalConfig.title}
                </div>
              )}

              {/* Subtitle */}
              {finalConfig.subtitle && (
                <div
                  className={cn(
                    "text-gray-600 dark:text-gray-400 font-normal",
                    !finalConfig.subtitleFontSize &&
                      sizeClasses[finalConfig.size || "md"].subtitle
                  )}
                  style={{
                    fontSize: finalConfig.subtitleFontSize || undefined,
                  }}
                >
                  {loading ? (
                    <div className="animate-pulse bg-muted rounded h-3 w-24"></div>
                  ) : (
                    finalConfig.subtitle
                  )}
                </div>
              )}

              {/* Trend Indicator */}
              {finalConfig.showTrend &&
                finalConfig.trendValue !== undefined && (
                  <div className="mt-2">
                    <TrendIndicator />
                  </div>
                )}
            </div>
          </div>
        </div>
      )}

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
    </>
  );
};

export default DynamicNumberChart;
