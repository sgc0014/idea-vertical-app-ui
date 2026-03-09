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
import {
  ForecastingSidePanel,
  useForecastingSidePanel,
} from "@workspace/ui/components/dashboard/charts/forecasting-side-panel";

// Import CSS for react-grid-layout
import { useDashboardStore } from "@workspace/ui/context/dashboard-context";
import "react-grid-layout/css/styles.css";
import { useTranslation } from "@workspace/ui/hooks/use-translation";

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
  className?: string;
  onWidgetDelete?: (widgetId: string) => void;
  isEditable?: boolean;
}

export const DashboardGrid: React.FC<DashboardGridProps> = ({
  widgets,
  className,
  onWidgetDelete,
  isEditable = false,
}) => {
  const { t } = useTranslation();

  const [selectedWidget, setSelectedWidget] = useState<string | null>(null);
  const [drilldownConfig, setDrilldownConfig] = useState<any>(null);
  const [isDrilldownOpen, setIsDrilldownOpen] = useState(false);
  const [isTabletOrBelow, setIsTabletOrBelow] = useState(false);
  // Measured pixel heights for forecasting-table widgets (to compute dynamic grid h)
  const [forecastingTableHeightsPx, setForecastingTableHeightsPx] = useState<
    Record<string, number>
  >({});
  const forecastingObserversRef = useRef<Map<string, ResizeObserver>>(
    new Map()
  );
  // Cleanup all observers on unmount
  useEffect(
    () => () => forecastingObserversRef.current.forEach((o) => o.disconnect()),
    []
  );
  const {
    lifecycleAnomaliesAccordionOpen,
    setLifecycleAnomaliesAccordionOpen,
  } = useDashboardStore();

  // Extract panel data query from forecasting table widgets
  const panelDataQuery = widgets.find(
    (w) =>
      w.type === "forecasting-table" &&
      w.config?.forecastingTableConfig?.sidePanel?.panelDataQuery
  )?.config?.forecastingTableConfig?.sidePanel?.panelDataQuery;

  // Side panel state management with query configuration
  const sidePanelState = useForecastingSidePanel(panelDataQuery);

  const handleWidgetClick = useCallback(
    (widgetId: string) => {
      if (isEditable) {
        setSelectedWidget(widgetId);
      }
    },
    [isEditable]
  );

  const handleDrilldown = useCallback((config: any) => {
    setDrilldownConfig(config);
    setIsDrilldownOpen(true);
  }, []);

  const handleDrilldownClose = useCallback(() => {
    setIsDrilldownOpen(false);
    setDrilldownConfig(null);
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
    if (typeof window === "undefined") {
      return;
    }

    const tabletBreakpoint = 1150;
    const updateViewportState = () => {
      setIsTabletOrBelow(window.innerWidth <= tabletBreakpoint);
    };

    updateViewportState();

    window.addEventListener("resize", updateViewportState);
    return () => {
      window.removeEventListener("resize", updateViewportState);
    };
  }, []);

  // Separate number widgets from other widgets
  const allNumberWidgets = widgets.filter((widget) => widget.type === "number");
  const otherWidgets = widgets.filter((widget) => widget.type !== "number");

  // Create layout for number widgets grid
  const numberLayout = useMemo(() => {
    if (allNumberWidgets.length === 0) {
      return [];
    }

    const idCounts = new Map<string, number>();
    const entries = allNumberWidgets.map((widget, index) => {
      const baseId = widget?.id ?? `number-widget-${index}`;
      const count = (idCounts.get(baseId) ?? 0) + 1;
      idCounts.set(baseId, count);
      const uniqueId = count === 1 ? baseId : `${baseId}-${count}`;
      const height = Math.max(1, Math.round(widget?.position?.height || 1));
      return { widget, uniqueId, height, index };
    });

    const columns = isTabletOrBelow ? 3 : 5;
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
  }, [allNumberWidgets, isTabletOrBelow]);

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
        console.log("widget",widget)

        let adjustedHeight = Math.max(1, position?.height || 1);
        if (type === "lifecycle" && lifecycleAnomaliesAccordionOpen) {
          adjustedHeight = 5;
        } else if (type === "data-table") {
          const hasExportCopyButtons =
            config?.dataTableConfig?.exportConfig?.enabled ||
            config?.dataTableConfig?.copyConfig?.enabled;

          if (hasExportCopyButtons) {
            adjustedHeight = Math.max(1, position?.height || 1) + 0.5;
          }
        
        } else if (type === "forecasting-table" && widget?.config?.forecastingTableConfig?.expandable) {
          const measuredPx = forecastingTableHeightsPx[id];
          if (measuredPx && measuredPx > 0) {
            // react-grid-layout default rowHeight=150, margin_y=16
            // h = ceil((px + margin) / (rowHeight + margin)) + 1 buffer unit
            // The +1 ensures the widget never crowds the section below it.
            const ROW_HEIGHT = 160;
            const MARGIN_Y = 16;
            adjustedHeight =
              Math.ceil((measuredPx + MARGIN_Y) / (ROW_HEIGHT + MARGIN_Y)) + 1 ;
          }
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
  }, [otherWidgets, lifecycleAnomaliesAccordionOpen, forecastingTableHeightsPx]);

  // Early return if no widgets
  if (!Array.isArray(widgets) || widgets.length === 0) {
    return (
      <div className={cn("w-full", className)}>
        {isEditable && (
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-bold text-text">
                {t("Dashboard")}
              </h1>
              <p className="text-sm text-muted-foreground">
                {Array.isArray(widgets) ? widgets.length : 0} widgets
              </p>
            </div>

            <button
              onClick={() => {}}
              className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
            >
              {t("Add Widget")}
            </button>
          </div>
        )}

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
              onClick={() => {}}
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
    overrideId?: string
  ) => {
    if (!widget) {
      console.warn("Invalid widget data:", widget);
      return null;
    }

    const widgetId = overrideId ?? widget.id ?? `widget-${index}`;
    const widgetDataId = widget.id ?? widgetId;
    const { type, config } = widget;

    const widgetClasses = cn(
      "relative rounded-lg overflow-visible bg-background",
      "transition-all duration-200",
      isEditable && "hover:shadow-md cursor-pointer",
      selectedWidget === widgetId && "ring-2 ring-primary ring-opacity-50"
    );

    const renderChart = () => {
      const enhancedConfig = {
        chartType: type as any,
        ...config,
        infoTag: widget.infoTag,
        onNumberChartClick: () => {},
        onAdvancedMetricsClick: () => {},
        onDataTableRowClick: () => {},
      };

      if (type === "forecasting-table" && config.forecastingTableConfig) {
        enhancedConfig.forecastingTableConfig = {
          ...config.forecastingTableConfig,
          onRowClick: sidePanelState.handleRowClick,
        };
      }

      return (
        <DynamicChartRenderer
          config={enhancedConfig}
          onDrilldown={handleDrilldown}
          style={{ width: "100%" }}
        />
      );
    };

    // For forecasting-table: attach a ResizeObserver so the grid h auto-updates
    const forecastingRefCallback =
      type === "forecasting-table"
        ? (node: HTMLDivElement | null) => {
            const existing = forecastingObserversRef.current.get(widgetId);
            if (existing) {
              existing.disconnect();
              forecastingObserversRef.current.delete(widgetId);
            }
            if (!node) return;
            const obs = new ResizeObserver((entries) => {
              const h = entries[0]?.contentRect?.height;
              if (h) {
                setForecastingTableHeightsPx((prev) =>
                  prev[widgetId] === h ? prev : { ...prev, [widgetId]: h }
                );
              }
            });
            obs.observe(node);
            forecastingObserversRef.current.set(widgetId, obs);
          }
        : undefined;

    return (
      <div
        key={widgetId}
        className={widgetClasses}
        onClick={() => handleWidgetClick(widgetId)}
        data-grid-id={widgetId}
        style={{
          isolation: "isolate",
          ...(type === "number"
            ? {
                margin: "0 auto",
              }
            : {}),
        }}
      >
        {isEditable && selectedWidget === widgetId && (
          <div className="absolute top-2 right-2 flex items-center gap-2 z-10">
            <button
              onClick={(e) => {
                e.stopPropagation();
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

        {/* Inner div is the ResizeObserver target for forecasting-table —
            RGL injects height directly on the outer div via cloneElement,
            so we must measure the inner content div (no explicit height set)
            which auto-sizes to its actual content. */}
        <div
          ref={forecastingRefCallback}
          className={cn(
            "w-full p-0 overflow-visible",
            type === "number" && "h-full",
            type === "data-table" && "h-full",
            type === "lifecycle" && "h-full"
          )}
        >
          {renderChart()}
        </div>
      </div>
    );
  };

  return (
    <div className={cn("w-full", className)}>
      {isEditable && (
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-text">Dashboard</h1>
            <p className="text-sm text-muted-foreground">
              {Array.isArray(widgets) ? widgets.length : 0} widgets
            </p>
          </div>

          <button
            onClick={() => {}}
            className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
          >
            Add Widget
          </button>
        </div>
      )}

      {/* Number Widgets Section */}
      {allNumberWidgets.length > 0 && (
        <div className="w-full mb-8">
          <div className="border border-border rounded-lg md:p-6 p-2 bg-card shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-foreground">
                {t("Key Metrics")}
              </h2>
            </div>

            <div className="w-full relative">
              <ResponsiveGridLayout
                className="layout"
                layouts={{
                  lg: numberLayout,
                  md: numberLayout,
                  sm: numberLayout,
                  xs: numberLayout,
                  xxs: numberLayout,
                }}
                breakpoints={{
                  lg: 1200,
                  md: 992,
                  sm: 768,
                  xs: 576,
                  xxs: 0,
                }}
                cols={{
                  lg: isTabletOrBelow ? 3 : 5,
                  md: isTabletOrBelow ? 3 : 4,
                  sm: 3,
                  xs: 2,
                  xxs: 2,
                }}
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
                  return allNumberWidgets.map((widget, index) => {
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

      {/* Portal container for dropdowns */}
      <div id="dashboard-dropdown-portal" className="relative z-[9999]" />

      {/* Drilldown Dialog */}
      <DrilldownDialog
        isOpen={isDrilldownOpen}
        onClose={handleDrilldownClose}
        drilldownConfig={drilldownConfig}
      />

      {/* Forecasting Side Panel */}
      <ForecastingSidePanel
        isOpen={sidePanelState.isPanelOpen}
        onClose={sidePanelState.onClose}
        selectedRow={sidePanelState.selectedRow}
        panelData={sidePanelState.panelData}
        loadingPanelData={sidePanelState.loadingPanelData}
      />
    </div>
  );
};

export default DashboardGrid;
