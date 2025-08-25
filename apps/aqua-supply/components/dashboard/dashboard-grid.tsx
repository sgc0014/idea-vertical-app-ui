import React, { useState, useCallback, useMemo } from "react";
import { Responsive, WidthProvider, Layout } from "react-grid-layout";
import { cn } from "@/lib/utils";
import { GripVertical } from "lucide-react";
import {
  DynamicChartRenderer,
  type DynamicChartConfig,
} from "./dynamic-chart-renderer";
import "react-grid-layout/css/styles.css";
import "../styles/components/dashboard-grid.css";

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
  onWidgetMove?: (widgetId: string, layout: Layout) => void;
  onWidgetResize?: (widgetId: string, layout: Layout) => void;
  onLayoutChange?: (
    currentLayout: Layout[],
    allLayouts: { [key: string]: Layout[] }
  ) => void;
  isEditable?: boolean;
}

export const DashboardGrid: React.FC<DashboardGridProps> = ({
  widgets,
  className,
  onWidgetDelete,
  onWidgetMove,
  onWidgetResize,
  onLayoutChange,
  isEditable = false,
}) => {
  const [selectedWidget, setSelectedWidget] = useState<string | null>(null);

  // Convert widgets to react-grid-layout format
  const layout = useMemo(() => {
    return widgets.map((widget) => ({
      i: widget.id,
      x: widget.position.x,
      y: widget.position.y,
      w: widget.position.width,
      h: widget.position.height,
      minW: 2,
      minH: 2,
      isResizable: widget.isResizable !== false,
      isDraggable: widget.isDraggable !== false,
    }));
  }, [widgets]);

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

  const handleLayoutChange = useCallback(
    (currentLayout: Layout[], allLayouts: { [key: string]: Layout[] }) => {
      // Handle layout changes (move/resize)
      currentLayout.forEach((item) => {
        const widget = widgets.find((w) => w.id === item.i);
        if (widget) {
          // Update widget position
          widget.position = {
            x: item.x,
            y: item.y,
            width: item.w,
            height: item.h,
          };
        }
      });

      // Call the parent callback if provided
      onLayoutChange?.(currentLayout, allLayouts);
    },
    [widgets, onLayoutChange]
  );

  const handleBreakpointChange = useCallback((breakpoint: string) => {
    console.log("Breakpoint changed to:", breakpoint);
  }, []);

  const renderWidget = (widget: DashboardWidget) => {
    const { id, type, config } = widget;

    const widgetClasses = cn(
      "relative rounded-lg overflow-hidden bg-background",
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
      >
        {/* Widget Header */}
        {isEditable ? (
          // Edit mode: Show drag handle only
          <div
            className="widget-drag-handle flex items-center justify-end p-2 bg-muted/30 cursor-move"
            style={{
              cursor: "move",
              userSelect: "none",
              transition: "background-color 150ms ease",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = "hsl(var(--muted) / 0.5)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = "hsl(var(--muted) / 0.3)";
            }}
          >
            <GripVertical className="w-4 h-4 text-muted-foreground" />
          </div>
        ) : // View mode: No header needed
        null}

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
        <div className="w-full h-full p-4">{renderChart()}</div>
      </div>
    );
  };

  return (
    <div className={cn("w-full", className)}>
      {/* Essential CSS for grid functionality */}
      {/* The inline styles are now handled by the external CSS file */}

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
      {widgets.length > 0 ? (
        <ResponsiveGridLayout
          className="layout"
          layouts={{ lg: layout }}
          breakpoints={{ lg: 1200, md: 996, sm: 768, xs: 480, xxs: 0 }}
          cols={{ lg: 12, md: 10, sm: 6, xs: 4, xxs: 2 }}
          rowHeight={100}
          margin={[16, 16]}
          containerPadding={[0, 0]}
          // Edit mode: Enable drag, resize, and layout changes
          // View mode: Disable all interactive features for clean display
          isDraggable={isEditable}
          isResizable={isEditable}
          onLayoutChange={isEditable ? handleLayoutChange : undefined}
          onBreakpointChange={handleBreakpointChange}
          useCSSTransforms={true}
          preventCollision={false}
          compactType="vertical"
          draggableHandle={isEditable ? ".widget-drag-handle" : undefined}
          // Additional responsive features
          autoSize={true}
          measureBeforeMount={false}
          // Better performance
          transformScale={1}
          // Responsive behavior - only show resize handles in edit mode
          resizeHandles={isEditable ? ["se", "sw", "ne", "nw"] : []}
          style={{
            // Essential grid styling
            background: "transparent",
            minHeight: "400px",
            position: "relative",
          }}
        >
          {widgets.map(renderWidget)}
        </ResponsiveGridLayout>
      ) : (
        /* Empty State */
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
      )}
    </div>
  );
};

export default DashboardGrid;
