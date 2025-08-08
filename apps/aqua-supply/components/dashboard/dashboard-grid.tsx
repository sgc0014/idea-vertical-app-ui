import React, { useState, useCallback } from 'react';
import { cn } from '@/lib/utils';
import { DynamicChartRenderer, type DynamicChartConfig } from './dynamic-chart-renderer';

export type ChartType = 'number' | 'advanced-metrics' | 'data-table' | 'echarts' | 'lifecycle';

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
  onWidgetUpdate?: (widgetId: string, updates: Partial<DashboardWidget>) => void;
  onWidgetDelete?: (widgetId: string) => void;
  onWidgetAdd?: (widget: DashboardWidget) => void;
  isEditable?: boolean;
  gridCols?: number;
  gap?: number;
}

export const DashboardGrid: React.FC<DashboardGridProps> = ({
  widgets,
  className,
  onWidgetUpdate,
  onWidgetDelete,
  onWidgetAdd,
  isEditable = false,
  gridCols = 12,
  gap = 4,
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

  const handleWidgetUpdate = useCallback(
    (widgetId: string, updates: Partial<DashboardWidget>) => {
      onWidgetUpdate?.(widgetId, updates);
    },
    [onWidgetUpdate]
  );

  const handleWidgetDelete = useCallback(
    (widgetId: string) => {
      onWidgetDelete?.(widgetId);
      setSelectedWidget(null);
    },
    [onWidgetDelete]
  );

  const renderWidget = (widget: DashboardWidget) => {
    const { id, type, config, data, position } = widget;

    const widgetClasses = cn(
      'relative rounded-lg overflow-hidden',
      'transition-all duration-200',
      isEditable && 'hover:shadow-md cursor-pointer',
      selectedWidget === id && 'ring-2 ring-primary ring-opacity-50',
      `col-span-${position.width} row-span-${position.height}`,
      `col-start-${position.x + 1} row-start-${position.y + 1}`
    );

    const renderChart = () => {
      // Pass the entire config to DynamicChartRenderer and let it handle chart type switching
      return (
        <DynamicChartRenderer
          config={{
            chartType: type as any,
            ...config,
            // Add any additional callbacks if needed
            onNumberChartClick: (value: number) => console.log(`Widget ${id} clicked:`, value),
            onAdvancedMetricsClick: (config: any) => console.log(`Widget ${id} clicked:`, config),
            onDataTableRowClick: (row: any, index: number) =>
              console.log(`Widget ${id} row clicked:`, row, index),
          }}
          style={{ width: '100%', height: '100%' }}
        />
      );
    };

    return (
      <div
        key={id}
        className={widgetClasses}
        onClick={() => handleWidgetClick(id)}
        style={{
          gridColumn: `${position.x + 1} / span ${position.width}`,
          gridRow: `${position.y + 1} / span ${position.height}`,
        }}
      >
        {/* Widget Actions */}
        {isEditable && selectedWidget === id && (
          <div className="absolute top-2 right-2 flex items-center gap-2 z-10">
            <button
              onClick={e => {
                e.stopPropagation();
                // Handle edit
              }}
              className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 bg-white dark:bg-gray-800 rounded shadow-sm"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                />
              </svg>
            </button>
            <button
              onClick={e => {
                e.stopPropagation();
                handleWidgetDelete(id);
              }}
              className="p-1 text-red-400 hover:text-red-600 bg-white dark:bg-gray-800 rounded shadow-sm"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
        <div className="w-full h-full">{renderChart()}</div>

        {/* Resize Handle */}
        {isEditable && widget.isResizable && (
          <div className="absolute bottom-0 right-0 w-4 h-4 cursor-se-resize">
            <svg className="w-4 h-4 text-gray-400" fill="currentColor" viewBox="0 0 24 24">
              <path d="M22 22H20V20H22V22ZM22 18H20V16H22V18ZM18 22H16V20H18V22ZM18 18H16V16H18V18ZM14 22H12V20H14V22ZM22 14H20V12H22V14Z" />
            </svg>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className={cn('w-full', className)}>
      {/* Dashboard Header */}
      {isEditable && (
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Dashboard</h1>
            <p className="text-sm text-gray-500 dark:text-gray-400">{widgets.length} widgets</p>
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
      <div
        className={cn('grid gap-4', `grid-cols-${gridCols}`, 'auto-rows-min')}
        style={{
          gap: `${gap * 0.25}rem`,
        }}
      >
        {widgets.map(renderWidget)}
      </div>

      {/* Empty State */}
      {widgets.length === 0 && (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <div className="w-16 h-16 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mb-4">
            <svg
              className="w-8 h-8 text-gray-400"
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
          <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
            No widgets yet
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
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
