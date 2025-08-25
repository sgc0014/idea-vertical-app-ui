import React, { useState, useCallback, useMemo } from "react";
import { Responsive, WidthProvider } from "react-grid-layout";
import { cn } from "@/lib/utils";
import {
  DynamicChartRenderer,
  type DynamicChartConfig,
} from "./dynamic-chart-renderer";

// Import CSS for react-grid-layout
import "react-grid-layout/css/styles.css";

const ResponsiveGridLayout = WidthProvider(Responsive);

export type ChartType =
  | "number"
  | "advanced-metrics"
  | "data-table"
  | "echarts"
  | "lifecycle";

export interface DashboardWidget {
  id: string;
  type: ChartType;
  title: string;
  description?: string;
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

  const handleWidgetClick = useCallback(
    (widgetId: string) => {
      if (isEditable) {
        setSelectedWidget(widgetId);
      }
    },
    [isEditable]
  );

  const handleWidgetDelete = useCallback(
    (widgetId: string) => {
      onWidgetDelete?.(widgetId);
      setSelectedWidget(null);
    },
    [onWidgetDelete]
  );

  // Convert widgets to react-grid-layout format
  const layout = useMemo(() => {
    if (!widgets || widgets.length === 0) {
      return [];
    }

    return widgets.map((widget) => ({
      i: widget.id,
      x: Math.max(0, widget.position.x), // Ensure x is not negative
      y: Math.max(0, widget.position.y), // Ensure y is not negative
      w: Math.max(1, Math.min(12, widget.position.width)), // Ensure width is between 1 and 12
      h: Math.max(1, widget.position.height), // Ensure height is at least 1
      // Disable dragging and resizing as requested
      isDraggable: false,
      isResizable: false,
      // Add static flag to prevent any movement
      static: true,
    }));
  }, [widgets]);

  // Handle layout changes (if needed in the future)
  const onLayoutChange = useCallback((currentLayout: any) => {
    // This can be used to save layout changes if needed
    console.log("Layout changed:", currentLayout);
  }, []);

  // Debug layout information
  console.log("Dashboard Grid Layout:", {
    widgetsCount: widgets.length,
    layout,
    isEditable,
  });

  // Debug dropdown and filter issues
  console.log("Dashboard Grid Debug:", {
    hasReactGridLayout: typeof ResponsiveGridLayout !== "undefined",
    cssImported: true,
    zIndexStrategy: "Using high z-index values for dropdowns",
    overflowStrategy: "Setting overflow: visible on grid items",
  });

  // Early return if no widgets
  if (!widgets || widgets.length === 0) {
    return (
      <div className={cn("w-full", className)}>
        {/* Dashboard Header */}
        {isEditable && (
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-bold text-text">Dashboard</h1>
              <p className="text-sm text-muted-foreground">
                {widgets.length} widgets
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
    const { id, type, config } = widget;

    const widgetClasses = cn(
      "relative rounded-lg overflow-visible bg-background border border-border",
      "transition-all duration-200",
      isEditable && "hover:shadow-md cursor-pointer",
      selectedWidget === id && "ring-2 ring-primary ring-opacity-50"
    );

    const renderChart = () => {
      // Pass the entire config to DynamicChartRenderer and let it handle chart type switching
      return (
        <DynamicChartRenderer
          config={{
            chartType: type as any,
            ...config,
            // Add any additional callbacks if needed
            onNumberChartClick: (value: number) =>
              console.log(`Widget ${id} clicked:`, value),
            onAdvancedMetricsClick: (config: any) =>
              console.log(`Widget ${id} clicked:`, config),
            onDataTableRowClick: (row: any, index: number) =>
              console.log(`Widget ${id} row clicked:`, row, index),
          }}
          style={{ width: "100%", height: "100%" }}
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
        <div className="w-full h-full p-4 overflow-visible">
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
              {widgets.length} widgets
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

      {/* Dashboard Grid */}
      <div className="w-full relative">
        <ResponsiveGridLayout
          className="layout"
          layouts={{ lg: layout }}
          breakpoints={{ lg: 1200, md: 996, sm: 768, xs: 480, xxs: 0 }}
          cols={{ lg: 12, md: 10, sm: 6, xs: 4, xxs: 2 }}
          rowHeight={100}
          onLayoutChange={onLayoutChange}
          // Disable dragging and resizing as requested
          isDraggable={false}
          isResizable={false}
          // Prevent layout changes from user interaction
          preventCollision={true}
          // Maintain aspect ratios
          compactType={null}
          // Ensure widgets don't overlap
          margin={[16, 16]}
          // Additional styling props
          containerPadding={[0, 0]}
          useCSSTransforms={true}
          // Additional configuration for better performance
          transformScale={1}
          // Ensure proper widget positioning
          autoSize={false}
          // Handle responsive behavior
          measureBeforeMount={false}
          // Prevent any automatic layout changes
          isBounded={true}
          // Additional props for dropdown compatibility
          isDroppable={false}
          // Ensure proper stacking context
          style={{ position: "relative", zIndex: 1 }}
        >
          {widgets.map(renderWidget)}
        </ResponsiveGridLayout>

        {/* Portal container for dropdowns to ensure proper z-index */}
        <div id="dashboard-dropdown-portal" className="relative z-[9999]" />

        {/* Custom CSS for react-grid-layout */}
        <style jsx global>{`
          /* Grid layout container fixes */
          .react-grid-layout {
            position: relative;
            transition: height 200ms ease;
            /* Ensure proper stacking context */
            z-index: 1;
          }

          /* Ensure grid items don't clip content */
          .react-grid-layout .react-grid-item {
            transition: all 200ms ease;
            transition-property: left, top, width, height;
            /* Allow dropdowns to overflow */
            overflow: visible !important;
            /* Create proper stacking context */
            transform: translateZ(0);
          }

          .react-grid-item {
            transition: all 200ms ease;
            transition-property: left, top, width, height;
            /* Ensure dropdowns can overflow */
            overflow: visible !important;
          }

          .react-grid-item.react-grid-placeholder {
            background: rgba(0, 0, 0, 0.1);
            border: 2px dashed #ccc;
            border-radius: 8px;
          }

          .react-grid-item.react-draggable-dragging {
            transition: none;
            z-index: 3;
          }

          .react-grid-item.react-grid-item.resizing {
            z-index: 1;
            transition: none;
          }

          .react-grid-item.react-grid-item.static {
            cursor: default;
          }

          .react-grid-item.react-grid-item.selected {
            z-index: 2;
          }

          .react-grid-item .react-resizable-handle {
            position: absolute;
            width: 20px;
            height: 20px;
            bottom: 0;
            right: 0;
            cursor: se-resize;
            z-index: 10;
          }

          .react-grid-layout .react-grid-item.cssTransforms {
            transition-property: transform, width, height;
          }

          .react-grid-layout .react-grid-item.resizing {
            z-index: 1;
            will-change: width, height;
          }

          .react-grid-layout .react-grid-item.react-draggable-dragging {
            transition: none;
            z-index: 3;
            will-change: transform;
          }

          .react-grid-layout .react-grid-item.react-grid-placeholder {
            background: rgba(0, 0, 0, 0.1);
            border: 2px dashed #ccc;
            border-radius: 8px;
            transition-duration: 100ms;
            z-index: -1;
            -webkit-user-select: none;
            -moz-user-select: none;
            -ms-user-select: none;
            -o-user-select: none;
            user-select: none;
          }

          .react-grid-layout .react-grid-item > .react-resizable-handle {
            position: absolute;
            width: 20px;
            height: 20px;
            bottom: 0;
            right: 0;
            cursor: se-resize;
            z-index: 10;
          }

          .react-grid-layout .react-grid-item > .react-resizable-handle::after {
            content: "";
            position: absolute;
            right: 3px;
            bottom: 3px;
            width: 5px;
            height: 5px;
            border-right: 2px solid rgba(0, 0, 0, 0.4);
            border-bottom: 2px solid rgba(0, 0, 0, 0.4);
          }

          /* Ensure proper widget sizing */
          .react-grid-item > div {
            width: 100%;
            height: 100%;
          }

          /* Fix dropdown z-index issues */
          .react-grid-item .filter-panel,
          .react-grid-item .filter-popover,
          .react-grid-item .dropdown-menu,
          .react-grid-item .popover,
          .react-grid-item .tooltip {
            z-index: 9999 !important;
          }

          /* Ensure dropdowns are not clipped by grid layout */
          .react-grid-item {
            overflow: visible !important;
          }

          /* Fix for any nested dropdowns or popovers */
          .react-grid-item [data-radix-popper-content-wrapper],
          .react-grid-item [data-radix-tooltip-content],
          .react-grid-item [data-radix-popover-content],
          .react-grid-item [data-radix-dropdown-menu-content] {
            z-index: 9999 !important;
          }

          /* Ensure filter panels have proper stacking context */
          .react-grid-item .filter-panel {
            position: relative;
            z-index: 1000;
          }

          /* Fix for any floating elements inside widgets */
          .react-grid-item .floating-element,
          .react-grid-item .dropdown,
          .react-grid-item .popover-content {
            z-index: 9999 !important;
            position: relative;
          }

          /* Additional fixes for Radix UI components */
          .react-grid-item [data-radix-popper-content-wrapper] {
            z-index: 9999 !important;
            position: relative;
          }

          /* Ensure dropdowns render above grid items */
          .react-grid-item .filter-panel .dropdown-menu,
          .react-grid-item .filter-panel .popover,
          .react-grid-item .filter-panel .tooltip {
            z-index: 10000 !important;
            position: relative;
          }

          /* Fix for any portal-rendered dropdowns */
          body > [data-radix-popper-content-wrapper],
          body > [data-radix-tooltip-content],
          body > [data-radix-popover-content],
          body > [data-radix-dropdown-menu-content] {
            z-index: 9999 !important;
          }

          /* Ensure the portal container is above everything */
          #dashboard-dropdown-portal {
            z-index: 9999 !important;
            position: relative;
          }
        `}</style>
      </div>
    </div>
  );
};

export default DashboardGrid;
