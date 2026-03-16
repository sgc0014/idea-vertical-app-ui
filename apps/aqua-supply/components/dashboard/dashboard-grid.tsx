import { cn } from "@workspace/ui/lib/utils";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { Layout } from "react-grid-layout";
import { Responsive, WidthProvider } from "react-grid-layout";
import DrilldownDialog from "./charts/drilldown-dialog";
import {
  DynamicChartRenderer,
  type DynamicChartConfig,
} from "./dynamic-chart-renderer";

// Import CSS for react-grid-layout
import { useDashboardStore } from "@workspace/ui/context/dashboard-context";
import { ChevronDown, Grid3X3, LayoutGrid } from "lucide-react";
import "react-grid-layout/css/styles.css";
import { useTranslation } from "@workspace/ui/hooks/use-translation";
// Import custom dashboard grid styles

const ResponsiveGridLayout = WidthProvider(Responsive);

export type ChartType =
  | "number"
  | "advanced-metrics"
  | "data-table"
  | "echarts"
  | "lifecycle"
  | "po-assignment"
  | "forecasting-table";

export interface DashboardWidget {
  id: string;
  type: ChartType;
  title: string;
  description?: string;
  infoTag?: string;
  category?: string;
  config: DynamicChartConfig | any;
  data?: any;
  position: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  isResizable?: boolean;
  isDraggable?: boolean;
  isEditable?: boolean;
}

export interface DashboardGridProps {
  widgets: DashboardWidget[];
  categoryConfig: Record<
    string,
    { displayName: string; color: string; bgColor: string }
  >;
  className?: string;
  onWidgetDelete?: (widgetId: string) => void;
  isEditable?: boolean;
  globalTimePeriod?: string;
  setGlobalTimePeriod?: (period: string) => void;
}

export const DashboardGrid: React.FC<DashboardGridProps> = ({
  widgets,
  categoryConfig,
  className,
  onWidgetDelete,
  isEditable = false,
  globalTimePeriod,
  setGlobalTimePeriod,
}) => {
  const { t } = useTranslation();

  const [selectedWidget, setSelectedWidget] = useState<string | null>(null);
  const [drilldownConfig, setDrilldownConfig] = useState<any>(null);
  const [drilldownData, setDrilldownData] = useState<any>(null);
  const [isDrilldownOpen, setIsDrilldownOpen] = useState(false);
  const [isTabletOrBelow, setIsTabletOrBelow] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [isTimeFilterOpen, setIsTimeFilterOpen] = useState(false);
  const [layoutMode, setLayoutMode] = useState<"column" | "tab">("tab");
  const [selectedCategory, setSelectedCategory] = useState<string | "all">(
    "all"
  );
  const timeFilterRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const {
    lifecycleAnomaliesAccordionOpen,
    setLifecycleAnomaliesAccordionOpen,
  } = useDashboardStore();

  // Time period options
  const timePeriodOptions = [
    { label: "Today", value: "today" },
    { label: "Yesterday", value: "yesterday" },
    { label: "Last 7 Days", value: "last_7_days" },
    { label: "Last 30 Days", value: "last_30_days" },
    { label: "Last 90 Days", value: "last_90_days" },
    { label: "This Month", value: "this_month" },
    { label: "Last Month", value: "last_month" },
    { label: "This Year", value: "this_year" },
    { label: "All Time", value: "all_time" },
  ];

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        timeFilterRef.current &&
        !timeFilterRef.current.contains(event.target as Node)
      ) {
        setIsTimeFilterOpen(false);
      }
    };

    if (isTimeFilterOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => {
        document.removeEventListener("mousedown", handleClickOutside);
      };
    }
  }, [isTimeFilterOpen]);

  const handleWidgetClick = useCallback(
    (widgetId: string) => {
      if (isEditable) {
        setSelectedWidget(widgetId);
      }
    },
    [isEditable]
  );

  const handleDrilldown = useCallback((config: any, data?: any) => {
    setDrilldownConfig(config);
    setDrilldownData(data); // Store the data which contains lifecycleFilters
    setIsDrilldownOpen(true);
  }, []);

  const handleDrilldownClose = useCallback(() => {
    setIsDrilldownOpen(false);
    setDrilldownConfig(null);
    setDrilldownData(null); // Clear the data
  }, []);

  const handleWidgetDelete = useCallback(
    (widgetId: string) => {
      onWidgetDelete?.(widgetId);
      setSelectedWidget(null);
    },
    [onWidgetDelete]
  );

  useEffect(() => {
    return () => setLifecycleAnomaliesAccordionOpen(false);
  }, [setLifecycleAnomaliesAccordionOpen]);

  useEffect(() => {
    if (typeof window === "undefined" || !containerRef.current) {
      return;
    }

    const tabletBreakpoint = 1150;
    const mobileBreakpoint = 740;
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) {
        const width = entry.contentRect.width;
        setIsTabletOrBelow(width <= tabletBreakpoint);
        setIsMobile(width <= mobileBreakpoint);
      }
    });

    observer.observe(containerRef.current);

    return () => observer.disconnect();
  }, []);

  // Separate number widgets from other widgets
  const allNumberWidgets = widgets.filter((widget) => widget.type === "number");
  const otherWidgets = widgets.filter((widget) => widget.type !== "number");

  // Group number widgets by category
  const numberWidgetsByCategory = useMemo(() => {
    const grouped: Record<string, typeof allNumberWidgets> = {};

    allNumberWidgets.forEach((widget) => {
      const category = widget.category || "uncategorized";
      if (!grouped[category]) {
        grouped[category] = [];
      }
      grouped[category].push(widget);
    });

    // Sort categories based on the order in categoryConfig
    const orderedCategories = Object.keys(categoryConfig);
    const sortedGrouped: Record<string, typeof allNumberWidgets> = {};

    orderedCategories.forEach((cat) => {
      if (grouped[cat]) {
        sortedGrouped[cat] = grouped[cat];
      }
    });

    // Add any uncategorized widgets at the end
    if (grouped["uncategorized"]) {
      sortedGrouped["uncategorized"] = grouped["uncategorized"];
    }

    return sortedGrouped;
  }, [allNumberWidgets]);

  // Filter widgets for tab-based layout
  const filteredNumberWidgets = useMemo(() => {
    if (layoutMode === "column") return allNumberWidgets;

    if (selectedCategory === "all") {
      return allNumberWidgets;
    }

    return numberWidgetsByCategory[selectedCategory] || [];
  }, [layoutMode, selectedCategory, allNumberWidgets, numberWidgetsByCategory]);

  // Create layout for tab-based number widgets grid
  const tabBasedNumberLayout = useMemo(() => {
    if (layoutMode === "column" || filteredNumberWidgets.length === 0) {
      return [];
    }

    const idCounts = new Map<string, number>();
    const entries = filteredNumberWidgets.map((widget, index) => {
      const baseId = widget?.id ?? `number-widget-${index}`;
      const count = (idCounts.get(baseId) ?? 0) + 1;
      idCounts.set(baseId, count);
      const uniqueId = count === 1 ? baseId : `${baseId}-${count}`;
      const height = Math.max(1, Math.round(widget?.position?.height || 1));
      return { widget, uniqueId, height, index };
    });

    const columns = isMobile ? 2 : isTabletOrBelow ? 4 : 5;
    const layout: Layout[] = [];
    let cumulativeY = 0;

    for (let rowStart = 0; rowStart < entries.length; rowStart += columns) {
      const rowEntries = entries.slice(rowStart, rowStart + columns);
      const rowHeight = rowEntries.reduce(
        (maxHeight, entry) => Math.max(maxHeight, entry.height),
        1
      );

      rowEntries.forEach((entry, columnIndex) => {
        layout.push({
          i: entry.uniqueId,
          x: columnIndex,
          y: cumulativeY,
          w: 1,
          h: entry.height + 0.2,
          static: false,
          isDraggable: false,
          isResizable: false,
        });
      });

      cumulativeY += rowHeight;
    }

    return layout;
  }, [layoutMode, filteredNumberWidgets, isTabletOrBelow, isMobile]);

  // Create layout for other widgets
  const otherLayout = useMemo<Layout[]>(() => {
    if (!Array.isArray(otherWidgets) || otherWidgets.length === 0) {
      return [];
    }

    try {
      const processedIds = new Set();
      return otherWidgets.map((widget, index) => {
        const { id, position, type, config } = widget;

        if (!id || !position) {
          console.warn(
            `Other widget at index ${index} is missing required data:`,
            {
              id,
              position,
            }
          );
          return {
            i: `fallback-${index}`,
            x: 0,
            y: 0,
            w: 1,
            h: 1,
            isDraggable: false,
            isResizable: false,
            static: false,
          };
        }

        if (processedIds.has(id)) {
          console.warn(`Duplicate other widget ID found: ${id}`);
          return {
            i: `${id}-${index}`,
            x: Math.max(0, position?.x || 0),
            y: Math.max(0, position?.y || 0),
            w: Math.max(1, Math.min(12, position?.width || 1)),
            h: Math.max(1, position?.height || 1),
            isDraggable: false,
            isResizable: false,
            static: false,
          };
        }

        processedIds.add(id);

        // Adjust height for lifecycle widgets when accordion is open
        let adjustedHeight = Math.max(1, position?.height || 1);

        if (type === "lifecycle" && lifecycleAnomaliesAccordionOpen) {
          adjustedHeight = 5.3;
        } else if (type === "data-table") {
          const hasExportCopyButtons =
            config?.dataTableConfig?.exportConfig?.enabled ||
            config?.dataTableConfig?.copyConfig?.enabled;

          if (hasExportCopyButtons) {
            adjustedHeight = Math.max(1, position?.height || 1) + 0.5;
          } else {
            adjustedHeight = Math.max(1, position?.height || 1);
          }
        } else {
          adjustedHeight = Math.max(1, position?.height || 1);
        }

        return {
          i: id,
          x: Math.max(0, position?.x || 0),
          y: Math.max(0, position?.y || 0),
          w: Math.max(1, Math.min(12, position?.width || 1)),
          h: adjustedHeight,
          isDraggable: false,
          isResizable: false,
          static: false,
        };
      });
    } catch (error) {
      console.error("Error processing other widgets layout:", error);
      return [];
    }
  }, [otherWidgets, lifecycleAnomaliesAccordionOpen]);

  // Early return if no widgets
  if (!Array.isArray(widgets) || widgets.length === 0) {
    return (
      <div className={cn("w-full", className)}>
        {/* Dashboard Header */}
        {isEditable && (
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-bold text-text">{t("Dashboard")}</h1>
              <p className="text-sm text-muted-foreground">
                {Array.isArray(widgets) ? widgets.length : 0} widgets
              </p>
            </div>

            <button
              onClick={() => {
                // Handle add widget
              }}
              className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
            >
              {t("Add Widget")}
            </button>
          </div>
        )}

        {/* Empty State */}
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mb-4">
            <svg
              className="w-8 h-8 text-muted-foreground"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
              />
            </svg>
          </div>
          <h3 className="text-lg font-medium text-text mb-2">
            {t("No widgets yet")}
          </h3>
          <p className="text-sm text-muted-foreground mb-4">
            {t("Add your first widget to start building your dashboard")}
          </p>
          {isEditable && (
            <button
              onClick={() => {
                // Handle add widget
              }}
              className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
            >
              {t("Add Widget")}
            </button>
          )}
        </div>
      </div>
    );
  }

  const renderWidget = (
    widget: DashboardWidget,
    index: number,
    overrideId?: string,
    category?: string
  ) => {
    // Safety check to prevent rendering issues
    if (!widget) {
      console.warn("Invalid widget data:", widget);
      return null;
    }

    const widgetId = overrideId ?? widget.id ?? `widget-${index}`;
    const widgetDataId = widget.id ?? widgetId;
    const { type, config } = widget;
    const widgetCategory = category || widget.category;

    const widgetClasses = cn(
      "relative rounded-lg overflow-visible bg-background",
      "transition-all duration-200",
      isEditable && "hover:shadow-md cursor-pointer",
      selectedWidget === widgetId && "ring-2 ring-primary ring-opacity-50"
    );

    const renderChart = () => {
      return (
        <DynamicChartRenderer
          config={{
            chartType: type as any,
            ...config,
            infoTag: widget.infoTag,
            onNumberChartClick: () => {},
            onAdvancedMetricsClick: () => {},
            onDataTableRowClick: () => {},
          }}
          onDrilldown={handleDrilldown}
          style={{ width: "100%" }}
          globalTimePeriod={globalTimePeriod}
        />
      );
    };

    return (
      <div
        key={widgetId}
        className={widgetClasses}
        onClick={() => handleWidgetClick(widgetId)}
        data-grid-id={widgetId}
        style={{
          // Ensure proper stacking context for dropdowns
          isolation: "isolate",
          ...(type === "number"
            ? {
                margin: "0 auto",
              }
            : {}),
        }}
      >
        {/* Widget Actions */}
        {isEditable && selectedWidget === widgetId && (
          <div className="absolute top-2 right-2 flex items-center gap-2 z-10">
            <button
              onClick={(e) => {
                e.stopPropagation();
                // Handle edit
              }}
              className="p-1 text-muted-foreground hover:text-text bg-background rounded shadow-sm"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                />
              </svg>
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleWidgetDelete(widgetDataId);
              }}
              className="p-1 text-red-400 hover:text-red-600 bg-background rounded shadow-sm"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                />
              </svg>
            </button>
          </div>
        )}

        {/* Widget Content */}
        <div
          className={cn(
            "w-full p-0 overflow-visible",
            type === "number" && "h-full",
            type === "data-table" && "h-full",
            type === "lifecycle" && "h-full",
            type === "number" && widgetCategory && "pb-8"
          )}
        >
          {renderChart()}
        </div>
      </div>
    );
  };

  return (
    <div ref={containerRef} className={cn("w-full", className)}>
      {/* Dashboard Header */}
      {isEditable && (
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-text">Dashboard</h1>
            <p className="text-sm text-muted-foreground">
              {Array.isArray(widgets) ? widgets.length : 0} widgets
            </p>
          </div>

          <button
            onClick={() => {
              // Handle add widget
            }}
            className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
          >
            Add Widget
          </button>
        </div>
      )}

      {/* Number Widgets Section with Category Columns */}
      {allNumberWidgets.length > 0 && (
        <div className="w-full mb-8">
          <div className="border border-border rounded-lg md:p-6 p-2 bg-card shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-foreground">
                {t("Key Metrics")}
              </h2>

              <div className="flex items-center gap-3">
                {/* Layout Toggle Button */}
                <div className="flex items-center gap-2 border border-border rounded-lg p-1 bg-background">
                  <button
                    onClick={() => setLayoutMode("column")}
                    className={cn(
                      "flex items-center gap-2 px-3 py-1.5 rounded text-sm transition-colors",
                      layoutMode === "column"
                        ? "bg-primary text-white"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                    title={t("Column Layout")}
                  >
                    <Grid3X3 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setLayoutMode("tab")}
                    className={cn(
                      "flex items-center gap-2 px-3 py-1.5 rounded text-sm transition-colors",
                      layoutMode === "tab"
                        ? "bg-primary text-white"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                    title={t("Tab Layout")}
                  >
                    <LayoutGrid className="w-4 h-4" />
                  </button>
                </div>

                {/* Global Time Filter */}
                {setGlobalTimePeriod && (
                  <>
                    <div className="relative" ref={timeFilterRef}>
                      <button
                        onClick={() => setIsTimeFilterOpen(!isTimeFilterOpen)}
                        className="flex items-center gap-2 px-4 py-2 bg-background border border-border rounded-lg text-sm hover:bg-muted transition-colors md:min-w-[180px] min-w-[140px] justify-between"
                      >
                        <span>
                          {t(
                            timePeriodOptions.find(
                              (opt) => opt.value === globalTimePeriod
                            )?.label ?? "Select period",
                          
                          ) || t("Select period")}
                        </span>
                        <ChevronDown className="w-4 h-4 text-muted-foreground" />
                      </button>

                      {isTimeFilterOpen && (
                        <div className="absolute top-full left-0 mt-1 bg-background border border-border rounded-lg shadow-lg z-50 min-w-[180px]">
                          {timePeriodOptions.map((option) => (
                            <button
                              key={option.value}
                              onClick={() => {
                                setGlobalTimePeriod(option.value);
                                setIsTimeFilterOpen(false);
                              }}
                              className={`w-full text-left px-4 py-2 text-sm hover:bg-muted transition-colors ${
                                globalTimePeriod === option.value
                                  ? "bg-muted font-medium"
                                  : ""
                              }`}
                            >
                              {t(option.label)}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
            </div>
            {/* Conditional Layout Rendering */}
            {layoutMode === "column" ? (
              /* Category Columns Layout */
              <div className="w-full">
                <div className="flex overflow-x-auto gap-4 justify-start min-w-[264px]">
                  {Object.entries(numberWidgetsByCategory).map(
                    ([category, categoryWidgets]) => {
                      const config = categoryConfig[category] || {
                        displayName: category,
                        color: "#6b7280",
                        bgColor: "#6b7280",
                      };

                      if (categoryWidgets.length === 0) return null;

                      return (
                        <div
                          key={category}
                          className="flex-1 min-w-[264px] max-w-full flex flex-col"
                        >
                          {/* Category Tab */}
                          <div
                            className="rounded-full text-center px-4 py-2 mb-4 text-white font-semibold text-sm"
                            style={{
                              backgroundColor: config.bgColor,
                              color: config.color,
                            }}
                          >
                            {t(config.displayName)}
                          </div>

                          {/* Widgets Column */}
                          <div className="flex flex-col gap-4  bg-background">
                            {categoryWidgets.map((widget, index) => {
                              const baseId =
                                widget?.id ?? `number-widget-${index}`;
                              return (
                                <div key={baseId} className="w-full">
                                  {renderWidget(
                                    widget,
                                    index,
                                    baseId,
                                    category
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    }
                  )}
                </div>
              </div>
            ) : (
              /* Tab-based Layout */
              <div className="w-full">
                {/* Category Tabs */}
                <div className="flex flex-wrap gap-2 mb-4 pb-2 border-b border-border">
                  <button
                    onClick={() => setSelectedCategory("all")}
                    className={cn(
                      "px-4 py-2 rounded-lg text-sm font-medium transition-colors",
                      selectedCategory === "all"
                        ? "bg-primary text-white"
                        : "bg-background text-muted-foreground hover:bg-muted hover:text-foreground"
                    )}
                  >
                    {t("All")}
                  </button>
                  {Object.entries(numberWidgetsByCategory).map(
                    ([category, categoryWidgets]) => {
                      const config = categoryConfig[category] || {
                        displayName: category,
                        color: "#6b7280",
                        bgColor: "#6b7280",
                      };

                      if (categoryWidgets.length === 0) return null;

                      return (
                        <button
                          key={category}
                          onClick={() => setSelectedCategory(category)}
                          className={cn(
                            "px-4 py-2 rounded-full text-sm font-medium transition-colors",
                            selectedCategory === category
                              ? "text-white"
                              : "bg-background text-muted-foreground hover:bg-muted hover:text-foreground"
                          )}
                          style={{
                            backgroundColor:
                              selectedCategory === category
                                ? config.bgColor
                                : undefined,
                            color:
                              selectedCategory === category
                                ? config.color
                                : undefined,
                          }}
                        >
                          {t(config.displayName)}
                        </button>
                      );
                    }
                  )}
                </div>

                {/* Grid Layout */}
                {filteredNumberWidgets.length > 0 ? (
                  <div className="w-full relative">
                    <ResponsiveGridLayout
                      className="layout"
                      layouts={{
                        lg: tabBasedNumberLayout,
                        md: tabBasedNumberLayout,
                        sm: tabBasedNumberLayout,
                        xs: tabBasedNumberLayout,
                        xxs: tabBasedNumberLayout,
                      }}
                      breakpoints={{
                        lg: 1200,
                        md: 996,
                        sm: 768,
                        xs: 480,
                        xxs: 0,
                      }}
                      cols={(() => {
                        const activeColumns = isMobile ? 2 : isTabletOrBelow ? 4 : 5;
                        return {
                          lg: activeColumns,
                          md:  activeColumns,
                          sm: activeColumns,
                          xs: activeColumns,
                          xxs: activeColumns,
                        };
                      })()}
                      isDraggable={false}
                      isResizable={false}
                      preventCollision={true}
                      margin={[16, 16]}
                      containerPadding={[0, 0]}
                      useCSSTransforms={true}
                      transformScale={1}
                      autoSize={true}
                      measureBeforeMount={false}
                      isBounded={true}
                      isDroppable={false}
                      style={{ position: "relative", zIndex: 1 }}
                    >
                      {(() => {
                        const idCounts = new Map<string, number>();
                        return filteredNumberWidgets.map((widget, index) => {
                          const baseId = widget?.id ?? `number-widget-${index}`;
                          const count = (idCounts.get(baseId) ?? 0) + 1;
                          idCounts.set(baseId, count);
                          const uniqueId =
                            count === 1 ? baseId : `${baseId}-${count}`;
                          return renderWidget(widget, index, uniqueId);
                        });
                      })()}
                    </ResponsiveGridLayout>
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    {t("No widgets found for the selected category.")}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Other Widgets Section */}
      {otherWidgets.length > 0 && (
        <div className="w-full relative">
          <ResponsiveGridLayout
            className="layout"
            layouts={{ lg: otherLayout }}
            breakpoints={{ lg: 1200, md: 996, sm: 768, xs: 480, xxs: 0 }}
            cols={{ lg: 12, md: 10, sm: 6, xs: 4, xxs: 2 }}
            isDraggable={false}
            isResizable={false}
            preventCollision={true}
            margin={[16, 16]}
            containerPadding={[0, 0]}
            useCSSTransforms={true}
            transformScale={1}
            autoSize={true}
            measureBeforeMount={false}
            isBounded={true}
            isDroppable={false}
            style={{ position: "relative", zIndex: 1 }}
          >
            {otherWidgets
              .map((widget, index) => renderWidget(widget, index))
              .filter(Boolean)}
          </ResponsiveGridLayout>
        </div>
      )}

      {/* Portal container for dropdowns to ensure proper z-index */}
      <div id="dashboard-dropdown-portal" className="relative z-[9999]" />

      {/* Drilldown Dialog */}
      <DrilldownDialog
        isOpen={isDrilldownOpen}
        onClose={handleDrilldownClose}
        drilldownConfig={drilldownConfig}
        globalTimePeriod={globalTimePeriod}
        lifecycleFilters={drilldownData?.lifecycleFilters}
      />
    </div>
  );
};

export default DashboardGrid;
