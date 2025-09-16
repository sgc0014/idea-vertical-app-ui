import { useState, useEffect } from "react";
import { FilterConfig } from "@workspace/ui/components/filter-panel";
import { useQuery } from "@tanstack/react-query";
import { get } from "@/lib/http-client";
import { MainResponse } from "./types";

/**
 * Hook for managing dashboard configurations and metadata.
 *
 * Architecture:
 * - useDashboards: Provides dashboard and widget configurations (NO Cube API execution)
 * - useCubeQuery: Executes Cube API queries for individual components
 * - dynamic-chart-renderer: Uses useCubeQuery to render charts with real data
 *
 * This hook only provides configuration data, not actual API execution.
 */

// Types for dashboard items/widgets - now compatible with DashboardGrid
export interface DashboardItem {
  id: string;
  type:
    | "number"
    | "advanced-metrics"
    | "data-table"
    | "lifecycle"
    | "echarts"
    | "po-assignment";
  title: string;
  description?: string;
  config: {
    // Common config
    hideTitle?: boolean;
    appearance?: {
      style: "seamless" | "bordered" | "shadowed";
      borderStyle: "curved" | "rounded" | "square";
    };

    // Number chart specific
    numberConfig?: {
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
      size?: "sm" | "md" | "lg" | "xl";
      alignment?: "left" | "center" | "right";
      color?: string;
      backgroundColor?: string;
      borderColor?: string;
      borderRadius?: number;
      titleFontSize?: string;
      valueFontSize?: string;
      subtitleFontSize?: string;
      fontWeight?: "normal" | "medium" | "semibold" | "bold" | "extrabold";
      animateOnLoad?: boolean;
      animationDuration?: number;
      padding?: string;
      margin?: string;
      width?: string;
      height?: string;
      icon?: {
        name: string;
        position?:
          | "top-left"
          | "top-right"
          | "bottom-left"
          | "bottom-right"
          | "center";
        size?: number;
        color?: string;
      };
    };

    // Advanced metrics specific
    advancedMetricsConfig?: {
      title?: string;
      subtitle?: string;
      lotNumber?: string;
      status:
        | "completed"
        | "in-progress"
        | "pending"
        | "warning"
        | "error"
        | "skipped";
      statusText?: string;
      metrics: Array<{
        label: string;
        value: string | number;
        unit?: string;
        color?: string;
        isAnomaly?: boolean;
      }>;
      anomalies?: Array<{
        message: string;
        severity: "low" | "medium" | "high" | "critical";
        type: "warning" | "error" | "info";
      }>;
      size?: "sm" | "md" | "lg" | "xl";
      variant?: "default" | "outlined" | "filled";
      colorScheme?: "auto" | "green" | "blue" | "orange" | "red" | "gray";
      showHeader?: boolean;
      showFooter?: boolean;
      footerText?: string;
      footerTimestamp?: string;
      clickable?: boolean;
      hoverable?: boolean;
      backgroundColor?: string;
      borderColor?: string;
      borderRadius?: number;
      padding?: string;
      margin?: string;
      width?: string;
      height?: string;
      animateOnLoad?: boolean;
      animationDuration?: number;
    };

    // PO Assignment specific
    poAssignmentConfig?: {
      title?: string;
      placeholder?: string;
      searchResults?: Array<{
        lot_number: string;
        variant_code: string;
        total_weight: number;
        location: string;
        grade: string;
        ready_date: string;
        status: string;
        species: string;
      }>;
      onSearch?: (query: string) => void;
      loading?: boolean;
    };

    // Data table specific
    dataTableConfig?: {
      title?: string;
      subtitle?: string;
      titleIcon?: {
        name: string;
        color?: string;
        size?: number;
      };
      actions?: {
        enabled: boolean;
        title?: string;
        width?: string;
        buttons: Array<{
          key: string;
          label: string;
          icon?: string;
          type?: "custom" | "suggestPO";
          variant?:
            | "default"
            | "destructive"
            | "outline"
            | "secondary"
            | "ghost"
            | "link";
          size?: "default" | "sm" | "lg" | "icon";
          condition?: {
            logicalOperator?: "AND" | "OR";
            conditions: Array<{
              field: string;
              operator:
                | "equals"
                | "notEquals"
                | "greaterThan"
                | "lessThan"
                | "contains"
                | "isNull"
                | "isNotNull";
              value?: any;
            }>;
          };
          onClick?: (row: any, index: number) => void;
        }>;
      };
      columns: Array<{
        key: string;
        title: string;
        type?:
          | "text"
          | "number"
          | "percentage"
          | "status"
          | "badge"
          | "date"
          | "rank"
          | "nested"; // Support for nested tables
        sortable?: boolean;
        filterable?: boolean;
        multiSelect?: boolean; // Enable multi-select for filters
        width?: string;
        align?: "left" | "center" | "right";
        // Expandable cell configuration
        expandable?: boolean;
        maxLength?: number;
        expandButtonSize?: "sm" | "md" | "lg";
        colorMapping?: { [key: string]: string };
        badgeConfig?: {
          positiveColor?: string;
          negativeColor?: string;
          neutralColor?: string;
          threshold?: number;
          showPercentage?: boolean;
          badgeStyle?: "pill" | "rounded" | "square";
          textColor?: string;
          backgroundColor?: string;
        };
        // Nested table configuration
        nestedConfig?: {
          // Columns for the nested subtable
          subtableColumns: Array<{
            key: string;
            title: string;
            type?:
              | "text"
              | "number"
              | "percentage"
              | "status"
              | "badge"
              | "date"
              | "rank";
            sortable?: boolean;
            filterable?: boolean;
            width?: string;
            align?: "left" | "center" | "right";
            filterQuery?: {
              source: "cube" | "api" | "static";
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
                dataElement?: string;
              };
              apiEndpoint?: string;
              staticData?: Array<{ label: string; value: string | number }>;
            };
            badgeConfig?: {
              positiveColor?: string;
              negativeColor?: string;
              neutralColor?: string;
              threshold?: number;
              showPercentage?: boolean;
              badgeStyle?: "pill" | "rounded" | "square";
              textColor?: string;
              backgroundColor?: string;
            };
            conditionalStyle?: {
              conditions: Array<{
                operator:
                  | "equals"
                  | "notEquals"
                  | "greaterThan"
                  | "lessThan"
                  | "contains"
                  | "startsWith"
                  | "endsWith";
                value: any;
                style: {
                  backgroundColor?: string;
                  textColor?: string;
                  fontWeight?: "normal" | "medium" | "semibold" | "bold";
                  fontSize?: string;
                };
              }>;
            };
          }>;
          // Key to access nested data from row
          dataKey: string;
          // Whether to show nested table header
          showSubtableHeader?: boolean;
          // Whether nested content is expandable
          expandable?: boolean;
          // Default expanded state
          defaultExpanded?: boolean;
          // Custom renderer for nested content
          renderNested?: (
            data: any,
            row: any,
            index: number
          ) => React.ReactNode;
        };
        // Dynamic styling options
        style?: {
          backgroundColor?: string;
          textColor?: string;
          fontWeight?: "normal" | "medium" | "semibold" | "bold";
          fontSize?: string;
          padding?: string;
          borderRadius?: string;
          borderColor?: string;
          borderWidth?: string;
        };
        // Conditional styling based on value
        conditionalStyle?: {
          conditions: Array<{
            operator:
              | "equals"
              | "notEquals"
              | "greaterThan"
              | "lessThan"
              | "contains"
              | "startsWith"
              | "endsWith";
            value: any;
            style: {
              backgroundColor?: string;
              textColor?: string;
              fontWeight?: "normal" | "medium" | "semibold" | "bold";
              fontSize?: string;
            };
          }>;
        };
        // Filter configuration
        filterQuery?: {
          source: "cube" | "api" | "static";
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
            dataElement?: string;
          };
          apiEndpoint?: string;
          staticData?: Array<{ label: string; value: string | number }>;
        };
      }>;
      data:
        | any[]
        | Array<{
            // Primary row data (spans across all sub-rows)
            primaryData: Record<string, any>;
            // Subtable data (array of rows for nested content)
            subtableData: Array<Record<string, any>>;
            // Configuration for the subtable
            subtableConfig?: {
              columns: Array<{
                key: string;
                title: string;
                type?:
                  | "text"
                  | "number"
                  | "percentage"
                  | "status"
                  | "badge"
                  | "date"
                  | "rank";
                sortable?: boolean;
                filterable?: boolean;
                width?: string;
                align?: "left" | "center" | "right";
                badgeConfig?: {
                  positiveColor?: string;
                  negativeColor?: string;
                  neutralColor?: string;
                  threshold?: number;
                  showPercentage?: boolean;
                  badgeStyle?: "pill" | "rounded" | "square";
                  textColor?: string;
                  backgroundColor?: string;
                };
                conditionalStyle?: {
                  conditions: Array<{
                    operator:
                      | "equals"
                      | "notEquals"
                      | "greaterThan"
                      | "lessThan"
                      | "contains"
                      | "startsWith"
                      | "endsWith";
                    value: any;
                    style: {
                      backgroundColor?: string;
                      textColor?: string;
                      fontWeight?: "normal" | "medium" | "semibold" | "bold";
                      fontSize?: string;
                    };
                  }>;
                };
              }>;
              title?: string;
              showHeader?: boolean;
              expandable?: boolean;
              defaultExpanded?: boolean;
            };
          }>; // Support both regular data and nested table data
      sortable?: boolean;
      filterable?: boolean;
      pagination?: {
        enabled: boolean;
        pageSize?: number;
        pageSizeOptions?: number[];
      };
      emptyMessage?: string;
      // Table-level styling
      tableStyle?: {
        headerStyle?: {
          backgroundColor?: string;
          textColor?: string;
          fontWeight?: "normal" | "medium" | "semibold" | "bold";
          fontSize?: string;
        };
        rowStyle?: {
          backgroundColor?: string;
          hoverBackgroundColor?: string;
          borderColor?: string;
        };
      };
      // Fallback data for development/testing when Cube queries are not available
      fallbackData?: Array<{
        primaryData: Record<string, any>;
        subtableData: Array<Record<string, any>>;
        subtableConfig?: {
          columns: Array<{
            key: string;
            title: string;
            type?:
              | "text"
              | "number"
              | "percentage"
              | "status"
              | "badge"
              | "date"
              | "rank";
            width?: string;
            align?: "left" | "center" | "right";
          }>;
          title?: string;
          showHeader?: boolean;
          expandable?: boolean;
          defaultExpanded?: boolean;
        };
      }>;
    };

    // Lifecycle chart specific
    lifecycleConfig?: {
      title?: string;
      titleIcon?: string;
      subtitle?: string;
      lotNumber?: string;
      borderColor?: string; // Border color for the chart container
      // Filters configuration - maximum of 3 filters
      filters?: FilterConfig[];
      displayConfig?: {
        valueLabels?: Record<string, string>;
        percentageValues?: string[];
        statusValues?: string[];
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
      cards: Array<{
        id: string;
        title: string;
        metadata?: Record<string, any>;
        // Label overrides for measure names
        labelOverrides?: Record<string, string>;
        // Unit overrides for measure values
        unitOverrides?: Record<string, string>;
        data: Array<{
          source: "cube" | "api" | "static";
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
            order?:
              | Array<{ id: string; desc: boolean }>
              | Record<string, "asc" | "desc">;
            limit?: number;
            dataElement?: string;
          };

          apiEndpoint?: string;
          staticData?: Record<string, any>;
        }>;
      }>;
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
    };

    // ECharts specific (for future use)
    echartsConfig?: {
      chartType: string;
      chartConfig: any;
      chartConfigOverrides?: any;
    };

    // Data source configuration
    data?: Array<{
      source: "cube" | "api" | "static";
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
        order?:
          | Array<{ id: string; desc: boolean }>
          | Record<string, "asc" | "desc">;
        limit?: number;
        dataElement?: string;
      };

      apiEndpoint?: string;
      staticData?: any;
    }>;

    // Common filter configuration for all chart types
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
  };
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

// Dashboard interface
export interface Dashboard {
  id: number;
  name: string;
  items: DashboardItem[];
  published: number;
  status: number;
  createdBy: number;
  modifiedBy: number | null;
  CreatedOn: string;
  ModifiedOn: string;
}

// API response interface
export interface DashboardsResponse {
  data: Dashboard[];
  errorCode: string | null;
  errorDesc: string | null;
  message: string;
}

// Hook interface
export interface UseDashboardsReturn {
  manifests: DashboardManifest;
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

// Mock data that matches our chart componeimage.pngnts
const mockDashboards: Dashboard[] = [
  {
    id: 1,
    name: "Supply Chain Dashboard",
    items: [
      {
        id: "chart-current-wos",
        type: "number",
        title: "Current WOS on Forecast",
        description: "Current weeks of supply based on forecast",
        config: {
          hideTitle: false,
          appearance: {
            style: "seamless",
            borderStyle: "curved",
          },
          numberConfig: {
            title: "Current WOS on Forecast",
            subtitle: "Below Target",
            prefix: "",
            suffix: "",
            unit: " weeks",
            decimalPlaces: 0,
            showTrend: false,
            size: "md",
            alignment: "left",
            color: "#1984FF", // Blue
            backgroundColor: "#ffffff",
            borderColor: "hsl(var(--border))",
            borderRadius: 8,
            titleFontSize: "14px",
            valueFontSize: "28px",
            subtitleFontSize: "13px",
            fontWeight: "bold",
            icon: {
              name: "package",
              position: "top-right",
              size: 28,
              color: "#1984FF", // Blue
            },
            animateOnLoad: true,
            animationDuration: 800,
            padding: "1.25rem",
            margin: "0",
            width: "100%",
            height: "100%",
          },
          data: [
            {
              source: "static",
              staticData: 11, // Mock value: 11 weeks
            },
          ],
        },
        position: { x: 0, y: 0, width: 2.4, height: 1.04 },
        isResizable: true,
        isDraggable: true,
        isEditable: true,
      },
      {
        id: "chart-open-orders",
        type: "number",
        title: "Open Orders (Walmart)",
        description: "Committed demand pending supply",
        config: {
          hideTitle: false,
          appearance: {
            style: "seamless",
            borderStyle: "curved",
          },
          numberConfig: {
            title: "Open Orders (Walmart)",
            subtitle: "Committed demand pending supply",
            prefix: "",
            suffix: "",
            unit: " lbs",
            decimalPlaces: 0,
            showTrend: false,
            size: "md",
            alignment: "left",
            color: "#1CDBC7", // Green
            backgroundColor: "#ffffff",
            borderColor: "hsl(var(--border))",
            borderRadius: 8,
            titleFontSize: "14px",
            valueFontSize: "28px",
            subtitleFontSize: "13px",
            fontWeight: "bold",
            icon: {
              name: "trendingUp",
              position: "top-right",
              size: 28,
              color: "#1CDBC7", // Green
            },
            animateOnLoad: true,
            animationDuration: 800,
            padding: "1.25rem",
            margin: "0",
            width: "100%",
            height: "100%",
          },
          data: [
            {
              source: "static",
              staticData: 1529, // Mock value: 1,529 lbs
            },
          ],
        },
        position: { x: 2.4, y: 0, width: 2.4, height: 1.04 },
        isResizable: true,
        isDraggable: true,
        isEditable: true,
      },
      {
        id: "chart-weekly-receipts",
        type: "number",
        title: "Weekly Receipts Expected",
        description: "ETA from suppliers this week",
        config: {
          hideTitle: false,
          appearance: {
            style: "seamless",
            borderStyle: "curved",
          },
          numberConfig: {
            title: "Weekly Receipts Expected",
            subtitle: "ETA from suppliers this week",
            prefix: "",
            suffix: "",
            unit: " lbs",
            decimalPlaces: 0,
            showTrend: false,
            size: "md",
            alignment: "left",
            color: "#FF617D", // Pink
            backgroundColor: "#ffffff",
            borderColor: "hsl(var(--border))",
            borderRadius: 8,
            titleFontSize: "14px",
            valueFontSize: "28px",
            subtitleFontSize: "13px",
            fontWeight: "bold",
            icon: {
              name: "clock",
              position: "top-right",
              size: 28,
              color: "#FF617D", // Pink
            },
            animateOnLoad: true,
            animationDuration: 800,
            padding: "1.25rem",
            margin: "0",
            width: "100%",
            height: "100%",
          },
          data: [
            {
              source: "static",
              staticData: 19000, // Mock value: 19,000 lbs
            },
          ],
        },
        position: { x: 4.8, y: 0, width: 2.4, height: 1.04 },
        isResizable: true,
        isDraggable: true,
        isEditable: true,
      },
      {
        id: "chart-on-water-inventory",
        type: "number",
        title: "On Water Inventory",
        description: "Goods shipped, not yet delivered",
        config: {
          hideTitle: false,
          appearance: {
            style: "seamless",
            borderStyle: "curved",
          },
          numberConfig: {
            title: "On Water Inventory",
            subtitle: "Goods shipped, not yet delivered",
            prefix: "",
            suffix: "",
            unit: " lbs",
            decimalPlaces: 0,
            showTrend: false,
            size: "md",
            alignment: "left",
            color: "#8b5cf6", // Purple
            backgroundColor: "#ffffff",
            borderColor: "hsl(var(--border))",
            borderRadius: 8,
            titleFontSize: "14px",
            valueFontSize: "28px",
            subtitleFontSize: "13px",
            fontWeight: "bold",
            icon: {
              name: "calendar",
              position: "top-right",
              size: 28,
              color: "#8b5cf6", // Purple
            },
            animateOnLoad: true,
            animationDuration: 800,
            padding: "1.25rem",
            margin: "0",
            width: "100%",
            height: "100%",
          },
          data: [
            {
              source: "static",
              staticData: 0, // Mock value: 0 lbs
            },
          ],
        },
        position: { x: 7.2, y: 0, width: 2.4, height: 1.04 },
        isResizable: true,
        isDraggable: true,
        isEditable: true,
      },
      {
        id: "chart-stock-status-alert",
        type: "number",
        title: "Stock Status Alert",
        description: "Understock requiring attention",
        config: {
          hideTitle: false,
          appearance: {
            style: "seamless",
            borderStyle: "curved",
          },
          numberConfig: {
            title: "Stock Status Alert",
            subtitle: "Understock requiring attention",
            prefix: "",
            suffix: "",
            unit: " SKUs",
            decimalPlaces: 0,
            showTrend: false,
            size: "md",
            alignment: "left",
            color: "#ef4444", // Red
            backgroundColor: "#ffffff",
            borderColor: "hsl(var(--border))",
            borderRadius: 8,
            titleFontSize: "14px",
            valueFontSize: "28px",
            subtitleFontSize: "13px",
            fontWeight: "bold",
            icon: {
              name: "zap",
              position: "top-right",
              size: 28,
              color: "#ef4444", // Red
            },
            animateOnLoad: true,
            animationDuration: 800,
            padding: "1.25rem",
            margin: "0",
            width: "100%",
            height: "100%",
          },
          data: [
            {
              source: "static",
              staticData: 3, // Mock value: 3 SKUs
            },
          ],
        },
        position: { x: 9.6, y: 0, width: 2.4, height: 1.04 },
        isResizable: true,
        isDraggable: true,
        isEditable: true,
      },
      {
        id: "chart-weekly-inventory-planning",
        type: "data-table",
        title: "Weekly Inventory Planning - Walmart Forecast",
        description:
          "Based on Walmart calendar weeks 202528-202532 | Target WOS: 12 weeks",
        config: {
          hideTitle: false,
          appearance: {
            style: "seamless",
            borderStyle: "curved",
          },
          dataTableConfig: {
            title: "Weekly Inventory Planning - Walmart Forecast",
            subtitle:
              "Based on Walmart calendar weeks 202528-202532 | Target WOS: 12 weeks",
            titleIcon: {
              name: "table",
              color: "#1984FF",
              size: 20,
            },
            actions: {
              enabled: false,
              buttons: [],
            },
            columns: [
              {
                key: "sku",
                title: "SKU",
                type: "text",
                sortable: true,
                filterable: true,
                width: "200px",
                align: "left",
              },
              {
                key: "forecast",
                title: "Forecast",
                type: "number",
                sortable: true,
                filterable: true,
                width: "120px",
                align: "right",
              },
              {
                key: "openOrder",
                title: "Open Order",
                type: "number",
                sortable: true,
                filterable: true,
                width: "120px",
                align: "right",
              },
              {
                key: "whiInventory",
                title: "WHI Inventory",
                type: "number",
                sortable: true,
                filterable: true,
                width: "140px",
                align: "right",
              },
              {
                key: "weeklyReceipts",
                title: "Weekly Receipts",
                type: "number",
                sortable: true,
                filterable: true,
                width: "140px",
                align: "right",
              },
              {
                key: "onWater",
                title: "On Water",
                type: "number",
                sortable: true,
                filterable: true,
                width: "120px",
                align: "right",
              },
              {
                key: "netClosingInv",
                title: "Net Closing Inv",
                type: "number",
                sortable: true,
                filterable: true,
                width: "140px",
                align: "right",
              },
              {
                key: "wosOnForecast",
                title: "WOS on Forecast",
                type: "number",
                sortable: true,
                filterable: true,
                width: "140px",
                align: "right",
              },
              {
                key: "targetWos",
                title: "Target WOS",
                type: "number",
                sortable: true,
                filterable: true,
                width: "120px",
                align: "right",
              },
              {
                key: "stockStatus",
                title: "Stock Status",
                type: "badge",
                sortable: true,
                filterable: true,
                width: "120px",
                align: "center",
                badgeConfig: {
                  badgeStyle: "pill",
                  showPercentage: false,
                },
                conditionalStyle: {
                  conditions: [
                    {
                      operator: "equals",
                      value: "Understock",
                      style: {
                        backgroundColor: "#fef2f2",
                        textColor: "#dc2626",
                        fontWeight: "semibold",
                      },
                    },
                    {
                      operator: "equals",
                      value: "OK",
                      style: {
                        backgroundColor: "#f0fdf4",
                        textColor: "#16a34a",
                        fontWeight: "semibold",
                      },
                    },
                    {
                      operator: "equals",
                      value: "Overstock",
                      style: {
                        backgroundColor: "#fff7ed",
                        textColor: "#ea580c",
                        fontWeight: "semibold",
                      },
                    },
                  ],
                },
              },
            ],
            data: [
              {
                sku: "FZ GV COD FIL 2LB",
                forecast: 1555,
                openOrder: 0,
                whiInventory: 1529,
                weeklyReceipts: 19000,
                onWater: 0,
                netClosingInv: 18882,
                wosOnForecast: 11,
                targetWos: 12,
                stockStatus: "Understock",
              },
              {
                sku: "FZ SC AHI TUNA STK",
                forecast: 3151,
                openOrder: 500,
                whiInventory: 2800,
                weeklyReceipts: 5000,
                onWater: 1200,
                netClosingInv: 7500,
                wosOnForecast: 12,
                targetWos: 12,
                stockStatus: "OK",
              },
              {
                sku: "FZ 21/25 RW SHRP VB",
                forecast: 2100,
                openOrder: 300,
                whiInventory: 8500,
                weeklyReceipts: 2000,
                onWater: 500,
                netClosingInv: 10700,
                wosOnForecast: 18,
                targetWos: 12,
                stockStatus: "Overstock",
              },
            ],
            sortable: true,
            filterable: true,
            pagination: {
              enabled: false,
            },
            emptyMessage: "No inventory data available",
            tableStyle: {
              headerStyle: {
                backgroundColor: "#f8fafc",
                textColor: "#374151",
                fontWeight: "semibold",
                fontSize: "14px",
              },
              rowStyle: {
                backgroundColor: "#ffffff",
                hoverBackgroundColor: "#f9fafb",
                borderColor: "#e5e7eb",
              },
            },
          },
        },
        position: { x: 0, y: 1.2, width: 12, height: 3.5 },
        isResizable: true,
        isDraggable: true,
        isEditable: true,
      },
      {
        id: "chart-weekly-planning-matrix",
        type: "data-table",
        title: "Weekly Planning Matrix",
        description: "Stock status by SKU and week with nested weekly metrics",
        config: {
          hideTitle: false,
          appearance: {
            style: "seamless",
            borderStyle: "curved",
          },
          dataTableConfig: {
            title: "Weekly Planning Matrix",
            subtitle: "Stock status by SKU and week | Target WOS: 12 weeks",
            titleIcon: {
              name: "table",
              color: "#1984FF",
              size: 20,
            },
            actions: {
              enabled: false,
              buttons: [],
            },
            columns: [
              {
                key: "itemNumber",
                title: "Item #",
                type: "text",
                sortable: true,
                filterable: true,
                width: "120px",
                align: "left",
                // filterQuery: {
                //   source: "cube",
                //   cubeQuery: {
                //     measures: [],
                //     dimensions: ["WEEKLY_PLANNING_MATRIX.itemNumber"],
                //     filters: [],
                //     timeDimensions: [],
                //     order: { "WEEKLY_PLANNING_MATRIX.itemNumber": "asc" },
                //     limit: 100,
                //   },
                // },
              },
              {
                key: "itemName",
                title: "Item Name",
                type: "text",
                sortable: true,
                filterable: true,
                width: "200px",
                align: "left",
                // filterQuery: {
                //   source: "cube",
                //   cubeQuery: {
                //     measures: [],
                //     dimensions: ["WEEKLY_PLANNING_MATRIX.itemName"],
                //     filters: [],
                //     timeDimensions: [],
                //     order: { "WEEKLY_PLANNING_MATRIX.itemName": "asc" },
                //     limit: 100,
                //   },
                // },
              },
              {
                key: "type",
                title: "Type",
                type: "text",
                sortable: true,
                filterable: true,
                width: "100px",
                align: "left",
                // filterQuery: {
                //   source: "cube",
                //   cubeQuery: {
                //     measures: [],
                //     dimensions: ["WEEKLY_PLANNING_MATRIX.type"],
                //     filters: [],
                //     timeDimensions: [],
                //     order: { "WEEKLY_PLANNING_MATRIX.type": "asc" },
                //     limit: 100,
                //   },
                // },
              },
              {
                key: "targetWos",
                title: "Target WOS",
                type: "number",
                sortable: true,
                filterable: true,
                width: "100px",
                align: "right",
                // filterQuery: {
                //   source: "cube",
                //   cubeQuery: {
                //     measures: [],
                //     dimensions: ["WEEKLY_PLANNING_MATRIX.targetWos"],
                //     filters: [],
                //     timeDimensions: [],
                //     order: { "WEEKLY_PLANNING_MATRIX.targetWos": "asc" },
                //     limit: 100,
                //   },
                // },
              },
              {
                key: "supplierName",
                title: "Supplier Name",
                type: "text",
                sortable: true,
                filterable: true,
                width: "180px",
                align: "left",
                // filterQuery: {
                //   source: "cube",
                //   cubeQuery: {
                //     measures: [],
                //     dimensions: ["WEEKLY_PLANNING_MATRIX.supplierName"],
                //     filters: [],
                //     timeDimensions: [],
                //     order: { "WEEKLY_PLANNING_MATRIX.supplierName": "asc" },
                //     limit: 100,
                //   },
                // },
              },
              {
                key: "weeklyData",
                title: "Weekly Data",
                type: "nested",
                sortable: false,
                filterable: false,
                width: "800px",
                align: "left",
                nestedConfig: {
                  dataKey: "weeklyData",
                  showSubtableHeader: true,
                  expandable: true,
                  defaultExpanded: true,
                  subtableColumns: [
                    {
                      key: "metric",
                      title: "Metric",
                      type: "text",
                      width: "150px",
                      align: "left",
                    },
                    {
                      key: "week2",
                      title: "Week 2",
                      type: "number",
                      width: "120px",
                      align: "right",
                      // filterQuery: {
                      //   source: "cube",
                      //   cubeQuery: {
                      //     measures: [
                      //       "WEEKLY_PLANNING_MATRIX.forecast",
                      //       "WEEKLY_PLANNING_MATRIX.openOrder",
                      //       "WEEKLY_PLANNING_MATRIX.whiInventory",
                      //       "WEEKLY_PLANNING_MATRIX.weeklyReceipts",
                      //       "WEEKLY_PLANNING_MATRIX.onWater",
                      //       "WEEKLY_PLANNING_MATRIX.netClosingInv",
                      //       "WEEKLY_PLANNING_MATRIX.wosOnForecast",
                      //       "WEEKLY_PLANNING_MATRIX.incomingRec",
                      //       "WEEKLY_PLANNING_MATRIX.totalContainerRecommendation",
                      //       "WEEKLY_PLANNING_MATRIX.totalContainerWeeklyReceipts",
                      //     ],
                      //     dimensions: [
                      //       "WEEKLY_PLANNING_MATRIX.metric",
                      //       "WEEKLY_PLANNING_MATRIX.week",
                      //     ],
                      //     filters: [
                      //       {
                      //         member: "WEEKLY_PLANNING_MATRIX.week",
                      //         operator: "equals",
                      //         values: ["Week 2"],
                      //       },
                      //     ],
                      //     timeDimensions: [],
                      //     order: { "WEEKLY_PLANNING_MATRIX.metric": "asc" },
                      //     limit: 100,
                      //   },
                      // },
                    },
                    {
                      key: "week3",
                      title: "Week 3",
                      type: "number",
                      width: "120px",
                      align: "right",
                      // filterQuery: {
                      //   source: "cube",
                      //   cubeQuery: {
                      //     measures: [
                      //       "WEEKLY_PLANNING_MATRIX.forecast",
                      //       "WEEKLY_PLANNING_MATRIX.openOrder",
                      //       "WEEKLY_PLANNING_MATRIX.whiInventory",
                      //       "WEEKLY_PLANNING_MATRIX.weeklyReceipts",
                      //       "WEEKLY_PLANNING_MATRIX.onWater",
                      //       "WEEKLY_PLANNING_MATRIX.netClosingInv",
                      //       "WEEKLY_PLANNING_MATRIX.wosOnForecast",
                      //       "WEEKLY_PLANNING_MATRIX.incomingRec",
                      //       "WEEKLY_PLANNING_MATRIX.totalContainerRecommendation",
                      //       "WEEKLY_PLANNING_MATRIX.totalContainerWeeklyReceipts",
                      //     ],
                      //     dimensions: [
                      //       "WEEKLY_PLANNING_MATRIX.metric",
                      //       "WEEKLY_PLANNING_MATRIX.week",
                      //     ],
                      //     filters: [
                      //       {
                      //         member: "WEEKLY_PLANNING_MATRIX.week",
                      //         operator: "equals",
                      //         values: ["Week 3"],
                      //       },
                      //     ],
                      //     timeDimensions: [],
                      //     order: { "WEEKLY_PLANNING_MATRIX.metric": "asc" },
                      //     limit: 100,
                      //   },
                      // },
                    },
                    {
                      key: "week4",
                      title: "Week 4",
                      type: "number",
                      width: "120px",
                      align: "right",
                      // filterQuery: {
                      //   source: "cube",
                      //   cubeQuery: {
                      //     measures: [
                      //       "WEEKLY_PLANNING_MATRIX.forecast",
                      //       "WEEKLY_PLANNING_MATRIX.openOrder",
                      //       "WEEKLY_PLANNING_MATRIX.whiInventory",
                      //       "WEEKLY_PLANNING_MATRIX.weeklyReceipts",
                      //       "WEEKLY_PLANNING_MATRIX.onWater",
                      //       "WEEKLY_PLANNING_MATRIX.netClosingInv",
                      //       "WEEKLY_PLANNING_MATRIX.wosOnForecast",
                      //       "WEEKLY_PLANNING_MATRIX.incomingRec",
                      //       "WEEKLY_PLANNING_MATRIX.totalContainerRecommendation",
                      //       "WEEKLY_PLANNING_MATRIX.totalContainerWeeklyReceipts",
                      //     ],
                      //     dimensions: [
                      //       "WEEKLY_PLANNING_MATRIX.metric",
                      //       "WEEKLY_PLANNING_MATRIX.week",
                      //     ],
                      //     filters: [
                      //       {
                      //         member: "WEEKLY_PLANNING_MATRIX.week",
                      //         operator: "equals",
                      //         values: ["Week 4"],
                      //       },
                      //     ],
                      //     timeDimensions: [],
                      //     order: { "WEEKLY_PLANNING_MATRIX.metric": "asc" },
                      //     limit: 100,
                      //   },
                      // },
                    },
                    {
                      key: "week5",
                      title: "Week 5",
                      type: "number",
                      width: "120px",
                      align: "right",
                      // filterQuery: {
                      //   source: "cube",
                      //   cubeQuery: {
                      //     measures: [
                      //       "WEEKLY_PLANNING_MATRIX.forecast",
                      //       "WEEKLY_PLANNING_MATRIX.openOrder",
                      //       "WEEKLY_PLANNING_MATRIX.whiInventory",
                      //       "WEEKLY_PLANNING_MATRIX.weeklyReceipts",
                      //       "WEEKLY_PLANNING_MATRIX.onWater",
                      //       "WEEKLY_PLANNING_MATRIX.netClosingInv",
                      //       "WEEKLY_PLANNING_MATRIX.wosOnForecast",
                      //       "WEEKLY_PLANNING_MATRIX.incomingRec",
                      //       "WEEKLY_PLANNING_MATRIX.totalContainerRecommendation",
                      //       "WEEKLY_PLANNING_MATRIX.totalContainerWeeklyReceipts",
                      //     ],
                      //     dimensions: [
                      //       "WEEKLY_PLANNING_MATRIX.metric",
                      //       "WEEKLY_PLANNING_MATRIX.week",
                      //     ],
                      //     filters: [
                      //       {
                      //         member: "WEEKLY_PLANNING_MATRIX.week",
                      //         operator: "equals",
                      //         values: ["Week 5"],
                      //       },
                      //     ],
                      //     timeDimensions: [],
                      //     order: { "WEEKLY_PLANNING_MATRIX.metric": "asc" },
                      //     limit: 100,
                      //   },
                      // },
                    },
                    {
                      key: "week6",
                      title: "Week 6",
                      type: "number",
                      width: "120px",
                      align: "right",
                      // filterQuery: {
                      //   source: "cube",
                      //   cubeQuery: {
                      //     measures: [
                      //       "WEEKLY_PLANNING_MATRIX.forecast",
                      //       "WEEKLY_PLANNING_MATRIX.openOrder",
                      //       "WEEKLY_PLANNING_MATRIX.whiInventory",
                      //       "WEEKLY_PLANNING_MATRIX.weeklyReceipts",
                      //       "WEEKLY_PLANNING_MATRIX.onWater",
                      //       "WEEKLY_PLANNING_MATRIX.netClosingInv",
                      //       "WEEKLY_PLANNING_MATRIX.wosOnForecast",
                      //       "WEEKLY_PLANNING_MATRIX.incomingRec",
                      //       "WEEKLY_PLANNING_MATRIX.totalContainerRecommendation",
                      //       "WEEKLY_PLANNING_MATRIX.totalContainerWeeklyReceipts",
                      //     ],
                      //     dimensions: [
                      //       "WEEKLY_PLANNING_MATRIX.metric",
                      //       "WEEKLY_PLANNING_MATRIX.week",
                      //     ],
                      //     filters: [
                      //       {
                      //         member: "WEEKLY_PLANNING_MATRIX.week",
                      //         operator: "equals",
                      //         values: ["Week 6"],
                      //       },
                      //     ],
                      //     timeDimensions: [],
                      //     order: { "WEEKLY_PLANNING_MATRIX.metric": "asc" },
                      //     limit: 100,
                      //   },
                      // },
                    },
                  ],
                },
              },
            ],
            // Main data source configuration for nested table (commented out for now)
            // data: [
            //   {
            //     source: "cube",
            //     cubeQuery: [
            //       {
            //         measures: [
            //           "WEEKLY_PLANNING_MATRIX.forecast",
            //           "WEEKLY_PLANNING_MATRIX.openOrder",
            //           "WEEKLY_PLANNING_MATRIX.whiInventory",
            //           "WEEKLY_PLANNING_MATRIX.weeklyReceipts",
            //           "WEEKLY_PLANNING_MATRIX.onWater",
            //           "WEEKLY_PLANNING_MATRIX.netClosingInv",
            //           "WEEKLY_PLANNING_MATRIX.wosOnForecast",
            //           "WEEKLY_PLANNING_MATRIX.incomingRec",
            //           "WEEKLY_PLANNING_MATRIX.totalContainerRecommendation",
            //           "WEEKLY_PLANNING_MATRIX.totalContainerWeeklyReceipts",
            //         ],
            //         dimensions: [
            //           "WEEKLY_PLANNING_MATRIX.itemNumber",
            //           "WEEKLY_PLANNING_MATRIX.itemName",
            //           "WEEKLY_PLANNING_MATRIX.type",
            //           "WEEKLY_PLANNING_MATRIX.targetWos",
            //           "WEEKLY_PLANNING_MATRIX.supplierName",
            //           "WEEKLY_PLANNING_MATRIX.metric",
            //           "WEEKLY_PLANNING_MATRIX.week",
            //         ],
            //         filters: [
            //           {
            //             member: "WEEKLY_PLANNING_MATRIX.itemNumber",
            //             operator: "equals",
            //             values: ["658806980", "659265414"],
            //           },
            //         ],
            //         timeDimensions: [],
            //         order: {
            //           "WEEKLY_PLANNING_MATRIX.itemNumber": "asc",
            //           "WEEKLY_PLANNING_MATRIX.metric": "asc",
            //           "WEEKLY_PLANNING_MATRIX.week": "asc",
            //         },
            //         limit: 1000,
            //       },
            //     ],
            //   },
            // ],
            // Using mock data for development/testing
            data: [
              {
                primaryData: {
                  itemNumber: "658806980",
                  itemName: "FZ GV FLNDR FIL 2LB",
                  type: "Fish",
                  targetWos: 12,
                  supplierName: "Dalian Haiqing",
                },
                subtableData: [
                  {
                    metric: "Forecast",
                    week2: "3,412",
                    week3: "2,683",
                    week4: "2,891",
                    week5: "3,156",
                    week6: "2,945",
                  },
                  {
                    metric: "Open Order",
                    week2: "584",
                    week3: "772",
                    week4: "650",
                    week5: "890",
                    week6: "720",
                  },
                  {
                    metric: "WHI Inventory",
                    week2: "720",
                    week3: "683",
                    week4: "750",
                    week5: "680",
                    week6: "710",
                  },
                  {
                    metric: "Weekly Receipts",
                    week2: "0",
                    week3: "0",
                    week4: "0",
                    week5: "0",
                    week6: "0",
                  },
                  {
                    metric: "On Water",
                    week2: "17,648",
                    week3: "17,951",
                    week4: "18,200",
                    week5: "17,800",
                    week6: "18,100",
                  },
                  {
                    metric: "Net Closing Inv",
                    week2: "16,813",
                    week3: "4,390",
                    week4: "3,891",
                    week5: "4,156",
                    week6: "3,945",
                  },
                  {
                    metric: "WOS on Forecast",
                    week2: "5.4",
                    week3: "4.8",
                    week4: "4.2",
                    week5: "4.5",
                    week6: "4.1",
                  },
                  {
                    metric: "Incoming Rec",
                    week2: "39,971",
                    week3: "22,501",
                    week4: "21,891",
                    week5: "22,156",
                    week6: "21,945",
                  },
                  {
                    metric: "Total Container (Recommendation)",
                    week2: "1",
                    week3: "3",
                    week4: "2",
                    week5: "2",
                    week6: "2",
                  },
                  {
                    metric: "Total Container (Weekly Receipts)",
                    week2: "0",
                    week3: "0",
                    week4: "0",
                    week5: "0",
                    week6: "0",
                  },
                ],
                subtableConfig: {
                  title: "Weekly Metrics",
                  showHeader: true,
                  expandable: true,
                  defaultExpanded: true,
                  columns: [
                    {
                      key: "metric",
                      title: "Metric",
                      type: "text",
                      width: "150px",
                      align: "left",
                    },
                    {
                      key: "week2",
                      title: "Week 2",
                      type: "text",
                      width: "120px",
                      align: "center",
                    },
                    {
                      key: "week3",
                      title: "Week 3",
                      type: "text",
                      width: "120px",
                      align: "center",
                    },
                    {
                      key: "week4",
                      title: "Week 4",
                      type: "text",
                      width: "120px",
                      align: "center",
                    },
                    {
                      key: "week5",
                      title: "Week 5",
                      type: "text",
                      width: "120px",
                      align: "center",
                    },
                    {
                      key: "week6",
                      title: "Week 6",
                      type: "text",
                      width: "120px",
                      align: "center",
                    },
                  ],
                },
              },
              {
                primaryData: {
                  itemNumber: "659265414",
                  itemName: "FZ 31/40 RAW PD SHMP",
                  type: "Raw Shrimp",
                  targetWos: 12,
                  supplierName: "Sandhya Aqua Exports",
                },
                subtableData: [
                  {
                    metric: "Forecast",
                    week2: "3,888",
                    week3: "3,030",
                    week4: "3,250",
                    week5: "3,450",
                    week6: "3,100",
                  },
                  {
                    metric: "Open Order",
                    week2: "2,121",
                    week3: "920",
                    week4: "1,100",
                    week5: "1,200",
                    week6: "950",
                  },
                  {
                    metric: "WHI Inventory",
                    week2: "62",
                    week3: "812",
                    week4: "750",
                    week5: "680",
                    week6: "720",
                  },
                  {
                    metric: "Weekly Receipts",
                    week2: "0",
                    week3: "28,256",
                    week4: "0",
                    week5: "0",
                    week6: "0",
                  },
                  {
                    metric: "On Water",
                    week2: "19,265",
                    week3: "20,737",
                    week4: "21,000",
                    week5: "20,500",
                    week6: "21,200",
                  },
                  {
                    metric: "Net Closing Inv",
                    week2: "20,471",
                    week3: "45,712",
                    week4: "42,100",
                    week5: "40,830",
                    week6: "42,970",
                  },
                  {
                    metric: "WOS on Forecast",
                    week2: "4.1",
                    week3: "7.1",
                    week4: "6.5",
                    week5: "6.0",
                    week6: "6.3",
                  },
                  {
                    metric: "Incoming Rec",
                    week2: "27,424",
                    week3: "24,700",
                    week4: "22,100",
                    week5: "21,830",
                    week6: "22,970",
                  },
                  {
                    metric: "Total Container (Recommendation)",
                    week2: "2",
                    week3: "0",
                    week4: "0",
                    week5: "0",
                    week6: "0",
                  },
                  {
                    metric: "Total Container (Weekly Receipts)",
                    week2: "0",
                    week3: "1",
                    week4: "0",
                    week5: "0",
                    week6: "0",
                  },
                ],
                subtableConfig: {
                  title: "Weekly Metrics",
                  showHeader: true,
                  expandable: true,
                  defaultExpanded: true,
                  columns: [
                    {
                      key: "metric",
                      title: "Metric",
                      type: "text",
                      width: "150px",
                      align: "left",
                    },
                    {
                      key: "week2",
                      title: "Week 2",
                      type: "text",
                      width: "120px",
                      align: "center",
                    },
                    {
                      key: "week3",
                      title: "Week 3",
                      type: "text",
                      width: "120px",
                      align: "center",
                    },
                    {
                      key: "week4",
                      title: "Week 4",
                      type: "text",
                      width: "120px",
                      align: "center",
                    },
                    {
                      key: "week5",
                      title: "Week 5",
                      type: "text",
                      width: "120px",
                      align: "center",
                    },
                    {
                      key: "week6",
                      title: "Week 6",
                      type: "text",
                      width: "120px",
                      align: "center",
                    },
                  ],
                },
              },
            ],
            sortable: true,
            filterable: true,
            pagination: {
              enabled: false,
            },
            emptyMessage: "No planning data available",
            tableStyle: {
              headerStyle: {
                backgroundColor: "#f8fafc",
                textColor: "#374151",
                fontWeight: "semibold",
                fontSize: "14px",
              },
              rowStyle: {
                backgroundColor: "#ffffff",
                hoverBackgroundColor: "#f9fafb",
                borderColor: "#e5e7eb",
              },
            },
          },
        },
        position: { x: 0, y: 8, width: 12, height: 6 },
        isResizable: true,
        isDraggable: true,
        isEditable: true,
      },
    ],
    published: 1,
    status: 1,
    createdBy: 1,
    modifiedBy: null,
    CreatedOn: "2025-01-15T10:00:00.000Z",
    ModifiedOn: "2025-01-15T10:00:00.000Z",
  },
];

// Dashboard manifest interface based on API response structure
// API returns: { data: { manifests: [{ manifest_json: Dashboard }] } }
export interface DashboardManifest {
  manifests: [
    {
      id: string;
      name: string;
      description: string;
      manifest_json: Dashboard;
      is_active: boolean;
    },
  ];
}

// Hook to fetch dashboard manifest from API
export const useDashboardManifest = () => {
  return useQuery<MainResponse<DashboardManifest>, Error>({
    queryKey: ["dashboard-manifest"],
    queryFn: async () => {
      return await get("/dashboard/manifest");
    },
    staleTime: 1000 * 60 * 5, // Data remains fresh for 5 minutes
  });
};

export const useDashboards = (): UseDashboardsReturn => {
  // Use the dashboard manifest hook to fetch data from API
  const {
    data: manifestData,
    isLoading,
    error,
    refetch,
  } = useDashboardManifest();

  // Extract dashboard from manifest data, fallback to mock data if API fails
  const manifests = manifestData?.data;

  // Convert error to string format expected by the interface
  const errorMessage = error
    ? error instanceof Error
      ? error.message
      : "Failed to fetch dashboards"
    : null;

  // Create mock manifest in the same format as API response when API fails
  const mockManifest: DashboardManifest = {
    manifests: [
      {
        id: "mock-dashboard-1",
        name: "Mock Dashboard",
        description: "Mock dashboard for fallback",
        manifest_json: mockDashboards[0], // Use first mock dashboard
        is_active: true,
      },
    ],
  };

  return {
    manifests: manifests || mockManifest,
    loading: isLoading,
    error: errorMessage,
    refetch,
  };
};

export default useDashboards;
