import React, { useState, useCallback, useMemo } from "react";
import { Responsive, WidthProvider } from "react-grid-layout";
import { cn } from "@workspace/ui/lib/utils";
import {
  DynamicChartRenderer,
  type DynamicChartConfig,
} from "./dynamic-chart-renderer";
import DrilldownDialog from "./charts/drilldown-dialog";
import {
  ForecastingSidePanel,
  useForecastingSidePanel,
} from "@workspace/ui/components/dashboard/charts/forecasting-side-panel";

// Import CSS for react-grid-layout
import "react-grid-layout/css/styles.css";
import { useDashboardStore } from "@workspace/ui/context/dashboard-context";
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
  const [selectedWidget, setSelectedWidget] = useState<string | null>(null);
  const [drilldownConfig, setDrilldownConfig] = useState<any>(null);
  const [isDrilldownOpen, setIsDrilldownOpen] = useState(false);
  const { lifecycleAnomaliesAccordionOpen } = useDashboardStore();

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

  // Convert widgets to react-grid-layout format
  const layout = useMemo(() => {
    // Ensure widgets is an array and has content
    if (!Array.isArray(widgets) || widgets.length === 0) {
      return [];
    }

    try {
      // Create a Set to track processed IDs and prevent duplicates
      const processedIds = new Set();

      return widgets.map((widget, index) => {
        // Only extract the necessary position data to avoid circular references
        const { id, position, type, config } = widget;

        // Validate that we have the required data
        if (!id || !position) {
          console.warn(`Widget at index ${index} is missing required data:`, {
            id,
            position,
          });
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

        // Check for duplicate IDs
        if (processedIds.has(id)) {
          console.warn(`Duplicate widget ID found: ${id}`);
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
          adjustedHeight = 5; // Set height to 5 when accordion is open
        } else if (type === "data-table") {
          // Check if data-table has export or copy buttons enabled
          const hasExportCopyButtons =
            config?.dataTableConfig?.exportConfig?.enabled ||
            config?.dataTableConfig?.copyConfig?.enabled;

          if (hasExportCopyButtons) {
            // Add extra height for export/copy buttons (approximately 0.5 grid units)
            adjustedHeight = Math.max(1, position?.height || 1) + 0.5;
          } else {
            adjustedHeight = Math.max(1, position?.height || 1);
          }
        } else {
          adjustedHeight = Math.max(1, position?.height || 1);
        }

        return {
          i: id,
          x: Math.max(0, position?.x || 0), // Ensure x is not negative
          y: Math.max(0, position?.y || 0), // Ensure y is not negative
          w: Math.max(1, Math.min(12, position?.width || 1)), // Ensure width is between 1 and 12
          h: adjustedHeight, // Use adjusted height
          // Disable dragging and resizing as requested
          isDraggable: false,
          isResizable: false,
          // Add static flag to prevent any movement
          static: false,
        };
      });
    } catch (error) {
      console.error("Error processing widgets layout:", error);
      return [];
    }
  }, [widgets, lifecycleAnomaliesAccordionOpen]);

  // Early return if no widgets
  if (!Array.isArray(widgets) || widgets.length === 0) {
    return (
      <div className={cn("w-full", className)}>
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
          <h3 className="text-lg font-medium text-text mb-2">No widgets yet</h3>
          <p className="text-sm text-muted-foreground mb-4">
            Add your first widget to start building your dashboard
          </p>
          {isEditable && (
            <button
              onClick={() => {
                // Handle add widget
              }}
              className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
            >
              Add Widget
            </button>
          )}
        </div>
      </div>
    );
  }

  const renderWidget = (widget: DashboardWidget) => {
    // Safety check to prevent rendering issues
    if (!widget || !widget.id) {
      console.warn("Invalid widget data:", widget);
      return null;
    }

    const { id, type, config } = widget;

    const widgetClasses = cn(
      "relative rounded-lg overflow-visible bg-background",
      "transition-all duration-200",
      isEditable && "hover:shadow-md cursor-pointer",
      selectedWidget === id && "ring-2 ring-primary ring-opacity-50"
    );

    const renderChart = () => {
      // Add side panel handler for forecasting table widgets
      const enhancedConfig = {
        chartType: type as any,
        ...config,
        infoTag: widget.infoTag,
        onNumberChartClick: () => {},
        onAdvancedMetricsClick: () => {},
        onDataTableRowClick: () => {},
      };

      // If this is a forecasting table widget, add the side panel handler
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

    return (
      <div
        key={id}
        className={widgetClasses}
        onClick={() => handleWidgetClick(id)}
        data-grid-id={id}
        style={{
          // Ensure proper stacking context for dropdowns
          isolation: "isolate",
        }}
      >
        {/* Widget Actions */}
        {isEditable && selectedWidget === id && (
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
                handleWidgetDelete(id);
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

      {/* Dashboard Grid with Scroll Container */}
      <div className="w-full relative">
        <ResponsiveGridLayout
          className="layout"
          layouts={{ lg: layout }}
          breakpoints={{ lg: 1200, md: 996, sm: 768, xs: 480, xxs: 0 }}
          cols={{ lg: 12, md: 10, sm: 6, xs: 4, xxs: 2 }}
          // Disable dragging and resizing as requested
          isDraggable={false}
          isResizable={false}
          // Allow layout changes from user interaction
          preventCollision={true}
          // Enable vertical compacting to eliminate unwanted spaces
          // compactType="vertical"
          // Ensure widgets don't overlap
          margin={[16, 16]}
          // Additional styling props
          containerPadding={[0, 0]}
          useCSSTransforms={true}
          // Additional configuration for better performance
          transformScale={1}
          // Ensure proper widget positioning
          autoSize={true}
          // Handle responsive behavior
          measureBeforeMount={false}
          // Prevent any automatic layout changes
          isBounded={true}
          // Additional props for dropdown compatibility
          isDroppable={false}
          // Ensure proper stacking context
          style={{ position: "relative", zIndex: 1 }}
        >
          {Array.isArray(widgets)
            ? widgets.map(renderWidget).filter(Boolean)
            : []}
        </ResponsiveGridLayout>

        {/* Portal container for dropdowns to ensure proper z-index */}
        <div id="dashboard-dropdown-portal" className="relative z-[9999]" />
      </div>

      {/* Drilldown Dialog */}
      <DrilldownDialog
        isOpen={isDrilldownOpen}
        onClose={handleDrilldownClose}
        drilldownConfig={drilldownConfig}
      />

      {/* Forecasting Side Panel - Rendered outside the grid for full screen height */}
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
