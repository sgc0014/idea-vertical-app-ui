import { useState, useEffect } from "react";
import { FilterConfig } from "../../components/ui/filter-panel";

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
  type: "number" | "advanced-metrics" | "data-table" | "lifecycle" | "echarts";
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

    // Data table specific
    dataTableConfig?: {
      title?: string;
      subtitle?: string;
      columns: Array<{
        key: string;
        title: string;
        type?: "text" | "number" | "percentage" | "status" | "badge" | "date";
        sortable?: boolean;
        width?: string;
        align?: "left" | "center" | "right";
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
      }>;
      data: any[];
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
    };

    // Lifecycle chart specific
    lifecycleConfig?: {
      title?: string;
      subtitle?: string;
      lotNumber?: string;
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
          source: "api";
          apiEndpoint: string;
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
  dashboards: Dashboard[];
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

// Mock data that matches our chart componeimage.pngnts
const mockDashboards: Dashboard[] = [
  {
    id: 19,
    name: "Production Dashboard",
    items: [
      {
        id: "chart-1753948142522",
        type: "number",
        title: "Open Intents",
        description: "Total number of open intents awaiting processing",
        config: {
          hideTitle: false,
          appearance: {
            style: "seamless",
            borderStyle: "curved",
          },
          numberConfig: {
            title: "Open Intents",
            subtitle: "Awaiting GRN",
            prefix: "",
            suffix: "",
            unit: "",
            decimalPlaces: 0,
            showTrend: false,
            size: "md",
            alignment: "left",
            color: "#dc2626",
            backgroundColor: "#fef2f2",
            borderColor: "#fecaca",
            borderRadius: 8,
            titleFontSize: "14px",
            valueFontSize: "24px",
            subtitleFontSize: "13px",
            fontWeight: "medium",
            icon: {
              name: "document",
              position: "top-right",
              size: 20,
              color: "#dc2626",
            },
            animateOnLoad: true,
            animationDuration: 800,
            padding: "1rem",
            margin: "0",
            width: "100%",
            height: "100%",
          },
          data: [
            {
              source: "cube",
              cubeQuery: {
                measures: ["OPEN_INDENT_STATUS.total_records"],
                dimensions: [],
                filters: [],
                timeDimensions: [],
                order: {},
                limit: 5000,
                dataElement: "mainValue",
              },
            },
          ],
        },
        position: { x: 0, y: 0, width: 2, height: 2 },
        isResizable: true,
        isDraggable: true,
        isEditable: true,
      },
      {
        id: "chart-1753948142232322",
        type: "number",
        title: "Open GRN",
        description: "Total number of open grn awaiting processing",
        config: {
          hideTitle: false,
          appearance: {
            style: "seamless",
            borderStyle: "curved",
          },
          numberConfig: {
            title: "Open GRN",
            subtitle: "Awaiting processing",
            prefix: "",
            suffix: "",
            unit: "",
            decimalPlaces: 0,
            showTrend: false,
            size: "md",
            alignment: "left",
            color: "#dc2626",
            backgroundColor: "#dbeafe",
            borderColor: "#3b82f6",
            borderRadius: 8,
            titleFontSize: "14px",
            valueFontSize: "24px",
            subtitleFontSize: "13px",
            fontWeight: "medium",
            icon: {
              name: "document",
              position: "top-right",
              size: 20,
              color: "#dc2626",
            },
            animateOnLoad: true,
            animationDuration: 800,
            padding: "1rem",
            margin: "0",
            width: "100%",
            height: "100%",
          },
          data: [
            {
              source: "cube",
              cubeQuery: {
                measures: ["OPEN_GRN_STATUS.total_records"],
                dimensions: [],
                filters: [],
                timeDimensions: [],
                order: {},
                limit: 5000,
                dataElement: "mainValue",
              },
            },
          ],
        },
        position: { x: 2, y: 0, width: 2, height: 2 },
        isResizable: true,
        isDraggable: true,
        isEditable: true,
      },
      {
        id: "chart-1753948142523",
        type: "number",
        title: "Active Lot Count in Grading",
        description: "Number of lots currently in grading process",
        config: {
          hideTitle: false,
          appearance: {
            style: "seamless",
            borderStyle: "curved",
          },
          numberConfig: {
            title: "Active Lot Count in Grading",
            subtitle: "{{value2}} lots without assigned PO",
            prefix: "",
            suffix: "",
            unit: " lots",
            decimalPlaces: 0,
            showTrend: false,
            size: "md",
            alignment: "left",
            color: "#f97316",
            backgroundColor: "#fef3c7",
            borderColor: "#fde68a",
            borderRadius: 8,
            titleFontSize: "14px",
            valueFontSize: "24px",
            subtitleFontSize: "13px",
            fontWeight: "medium",
            icon: {
              name: "box",
              position: "top-right",
              size: 20,
              color: "#f97316",
            },
            animateOnLoad: true,
            animationDuration: 800,
            padding: "1rem",
            margin: "0",
            width: "100%",
            height: "100%",
          },
          data: [
            {
              source: "cube",
              cubeQuery: {
                measures: [
                  "ACTIVE_LOT_IN_GRADING.total_records",
                  "ACTIVE_LOT_IN_GRADING.unassigned_count",
                ],
                dimensions: [],
                filters: [],
                timeDimensions: [],
                order: {},
                limit: 5000,
                dataElement: "mainValue",
              },
            },
            {
              source: "cube",
              cubeQuery: {
                measures: ["ACTIVE_LOT_IN_GRADING.unassigned_count"],
                dimensions: [],
                filters: [],
                timeDimensions: [],
                order: {},
                limit: 5000,
                dataElement: "descriptionValue",
              },
            },
          ],
        },
        position: { x: 4, y: 0, width: 2, height: 2 },
        isResizable: true,
        isDraggable: true,
        isEditable: true,
      },
      {
        id: "chart-1753948142524",
        type: "number",
        title: "Avg Soaking Time",
        description: "Average soaking time for processing",
        config: {
          hideTitle: false,
          appearance: {
            style: "seamless",
            borderStyle: "curved",
          },
          numberConfig: {
            title: "Avg Soaking Time",
            subtitle: "",
            prefix: "",
            suffix: "",
            unit: "h",
            decimalPlaces: 1,
            showTrend: true,
            trendValue: 8.0,
            trendDirection: "up",
            trendDescription: "vs yesterday",
            size: "md",
            alignment: "left",
            color: "#059669",
            backgroundColor: "#d1fae5",
            borderColor: "#a7f3d0",
            borderRadius: 8,
            titleFontSize: "14px",
            valueFontSize: "24px",
            subtitleFontSize: "13px",
            fontWeight: "medium",
            icon: {
              name: "clock",
              position: "top-right",
              size: 20,
              color: "#059669",
            },
            animateOnLoad: true,
            animationDuration: 800,
            padding: "1rem",
            margin: "0",
            width: "100%",
            height: "100%",
          },
          data: [
            {
              source: "cube",
              cubeQuery: {
                measures: [
                  "SOAKING_AVERAGE.today_soaking_time_avg",
                  "SOAKING_AVERAGE.soaking_time_percentage_change",
                ],
                dimensions: [],
                filters: [],
                timeDimensions: [
                  {
                    dimension: "SOAKING_AVERAGE.soaking_date",
                  },
                ],
                order: {},
                limit: 5000,
                dataElement: "mainValue",
              },
            },
            {
              source: "cube",
              cubeQuery: {
                measures: ["SOAKING_AVERAGE.soaking_time_percentage_change"],
                dimensions: [],
                filters: [],
                timeDimensions: [
                  {
                    dimension: "SOAKING_AVERAGE.soaking_date",
                  },
                ],
                order: {},
                limit: 5000,
                dataElement: "trendValue",
              },
            },
          ],
        },
        position: { x: 6, y: 0, width: 2, height: 2 },
        isResizable: true,
        isDraggable: true,
        isEditable: true,
      },
      {
        id: "chart-1753948142525",
        type: "number",
        title: "Avg Lifecycle Time",
        description: "Average lifecycle time from GRN to Soaking",
        config: {
          hideTitle: false,
          appearance: {
            style: "seamless",
            borderStyle: "curved",
          },
          numberConfig: {
            title: "Avg Lifecycle Time",
            subtitle: "GRN to Soaking (today)",
            prefix: "",
            suffix: "",
            unit: " days",
            decimalPlaces: 1,
            showTrend: false,
            size: "md",
            alignment: "left",
            color: "#3b82f6",
            backgroundColor: "#ffffff",
            borderColor: "#e5e7eb",
            borderRadius: 8,
            titleFontSize: "14px",
            valueFontSize: "24px",
            subtitleFontSize: "13px",
            fontWeight: "medium",
            icon: {
              name: "clock",
              position: "top-right",
              size: 20,
              color: "#3b82f6",
            },
            animateOnLoad: true,
            animationDuration: 800,
            padding: "1rem",
            margin: "0",
            width: "100%",
            height: "100%",
          },
          data: [
            {
              source: "cube",
              cubeQuery: {
                measures: ["AVERAGE_LIFECYCLE.average_lifecycle_hours"],
                dimensions: [],
                filters: [],
                timeDimensions: [
                  {
                    dimension: "AVERAGE_LIFECYCLE.grn_date",
                  },
                ],
                order: {},
                limit: 5000,
                dataElement: "mainValue",
              },
            },
          ],
        },
        position: { x: 8, y: 0, width: 2, height: 2 },
        isResizable: true,
        isDraggable: true,
        isEditable: true,
      },
      {
        id: "chart-1753948142590",
        type: "data-table",
        title: "Abnormal Yield Analysis",
        description:
          "Production lots with significant deviations from target yield",
        config: {
          hideTitle: false,
          appearance: {
            style: "seamless",
            borderStyle: "curved",
          },
          dataTableConfig: {
            title: "Lots with Abnormal Yield Performance",
            subtitle:
              "Production lots with significant deviations from target yield",
            columns: [
              {
                key: "ABNORMAL_YIELD.lot_number",
                title: "Lot Number",
                type: "text",
                sortable: true,
                width: "120px",
              },
              {
                key: "ABNORMAL_YIELD.manufacturing_unit",
                title: "Manufacturing Unit",
                type: "text",
                sortable: true,
                width: "180px",
              },
              {
                key: "ABNORMAL_YIELD.stage",
                title: "Current Stage",
                type: "text",
                sortable: true,
                width: "150px",
              },
              {
                key: "ABNORMAL_YIELD.yield_deviation",
                title: "Yield Deviation",
                type: "badge",
                sortable: true,
                width: "140px",
                badgeConfig: {
                  positiveColor: "bg-red-500 text-white",
                  negativeColor: "bg-orange-500 text-white",
                  neutralColor: "bg-gray-100 text-text",
                  threshold: 15,
                  showPercentage: true,
                  badgeStyle: "pill",
                },
              },
              {
                key: "ABNORMAL_YIELD.target_yield",
                title: "Target Yield",
                type: "percentage",
                sortable: true,
                width: "120px",
                align: "left",
              },
              {
                key: "ABNORMAL_YIELD.yield_value",
                title: "Actual Yield",
                type: "percentage",
                sortable: true,
                width: "120px",
                align: "left",
              },
            ],
            data: [],
            sortable: true,
            filterable: true,
            pagination: {
              enabled: true,
              pageSize: 10,
              pageSizeOptions: [5, 10, 25, 50],
            },
            emptyMessage: "No abnormal yield data found",
            tableStyle: {
              headerStyle: {
                backgroundColor: "#f9fafb",
                textColor: "#6b7280",
                fontWeight: "medium",
                fontSize: "12px",
              },
              rowStyle: {
                backgroundColor: "#ffffff",
                hoverBackgroundColor: "#f9fafb",
                borderColor: "#e5e7eb",
              },
            },
          },
          data: [
            {
              source: "cube",
              cubeQuery: {
                measures: [],
                dimensions: [
                  "ABNORMAL_YIELD.lot_number",
                  "ABNORMAL_YIELD.stage",
                  "ABNORMAL_YIELD.product_sku",
                  "ABNORMAL_YIELD.manufacturing_unit",
                  "ABNORMAL_YIELD.yield_value",
                  "ABNORMAL_YIELD.target_yield",
                  "ABNORMAL_YIELD.yield_deviation",
                ],
                filters: [],
                timeDimensions: [],
                order: {
                  "ABNORMAL_YIELD.lot_number": "asc",
                },
                limit: 5000,
                dataElement: "tableData",
              },
            },
          ],
        },
        position: { x: 4, y: 8, width: 8, height: 6 },
        isResizable: true,
        isDraggable: true,
        isEditable: true,
      },
      {
        id: "chart-lifecycle-1753948142523",
        type: "lifecycle",
        title: "Production Lifecycle Overview",
        description:
          "Complete view of production stages with individual metrics",
        config: {
          hideTitle: false,
          appearance: {
            style: "seamless",
            borderStyle: "curved",
          },
          lifecycleConfig: {
            title: "Production Lifecycle Overview",
            subtitle: "Real-time metrics for Lot: {{lotNumber}}",
            lotNumber: "5P2-464",
            filters: [
              {
                label: "Customer PO",
                value: "",
                onChange: (value: string) =>
                  console.log("Customer PO changed:", value),
                options: [],
                data: [
                  {
                    source: "cube",
                    cubeQuery: {
                      measures: ["GRADING_SOAKING.total_records"],
                      dimensions: ["GRADING_SOAKING.grading_sale_order"],
                      filters: [],
                      timeDimensions: [],
                      order: {
                        "GRADING_SOAKING.total_records": "desc",
                      },
                      limit: 5000,
                      dataElement: "GRADING_SOAKING.grading_sale_order",
                    },
                  },
                ],
              },
              {
                label: "Lot Number",
                value: "",
                onChange: (value: string) =>
                  console.log("Lot Number changed:", value),
                dependsOn: {
                  filterLabel: "Customer PO",
                  applyAsFilter: true, // Apply Customer PO value as a filter in Lot Number query
                },
                options: [],
                data: [
                  {
                    source: "cube",
                    cubeQuery: {
                      measures: ["GRADING_SOAKING.total_records"],
                      dimensions: ["GRADING_SOAKING.plant_lot_number"],
                      filters: [
                        // This filter will be dynamically populated with Customer PO value
                        {
                          member: "GRADING_SOAKING.grading_sale_order",
                          operator: "equals",
                          values: ["{{customerPO}}"], // Placeholder that will be replaced
                        },
                      ],
                      timeDimensions: [],
                      order: {
                        "GRADING_SOAKING.total_records": "desc",
                      },
                      limit: 5000,
                      dataElement: "GRADING_SOAKING.plant_lot_number",
                    },
                  },
                ],
              },
            ],
            displayConfig: {
              valueLabels: {
                value1: "Weight",
                value2: "Count",
                value3: "Yield",
                value4: "Status",
                value5: "Last Updated",
              },
              percentageValues: ["value3"],
              statusValues: ["value4"],
              colors: {
                positive: "#10b981",
                negative: "#ef4444",
                neutral: "#6b7280",
                status: {
                  completed: "#10b981",
                  "in-progress": "#3b82f6",
                  warning: "#f59e0b",
                  pending: "#6b7280",
                },
              },
            },
            cards: [
              {
                id: "card-grn",
                title: "Intent - Farmer Notification",
                metadata: {
                  stage: "grn",
                  cardStyle: {
                    borderColor: "#10b981",
                    backgroundColor: "#d1fae5",
                  },
                },
                // Label overrides for measure names
                labelOverrides: {
                  "INDENT_GRN.total_indent_quantity": "Total Quantity",
                  "INDENT_GRN.avg_indent_yield": "Average Yield",
                },
                // Unit overrides for measure values
                unitOverrides: {
                  "INDENT_GRN.total_indent_quantity": "kg",
                  "INDENT_GRN.avg_indent_yield": "%",
                },
                data: [
                  {
                    source: "cube",
                    cubeQuery: {
                      limit: 5000,
                      measures: [
                        "INDENT_GRN.total_indent_quantity",
                        "INDENT_GRN.avg_indent_yield",
                      ],
                      dimensions: [],
                      timeDimensions: [
                        {
                          dimension: "INDENT_GRN.grn_created_at",
                        },
                      ],
                      filters: [
                        {
                          member: "INDENT_GRN.plant_lot_number",
                          operator: "contains",
                          values: ["{{lotNumber}}"],
                        },
                        {
                          member: "INDENT_GRN.grading_sale_order",
                          operator: "contains",
                          values: ["{{customerPO}}"],
                        },
                      ],
                    },
                  },
                ],
              },
              {
                id: "card-grn-quantity",
                title: "GRN - Goods Receipt",
                metadata: {
                  stage: "grn-quantity",
                  cardStyle: {
                    borderColor: "#3b82f6",
                    backgroundColor: "#dbeafe",
                  },
                },
                // Label overrides for measure names
                labelOverrides: {
                  "INDENT_GRN.total_grn_quantity": "Total GRN Quantity",
                  "INDENT_GRN.avg_grn_yield": "Average GRN Yield",
                },
                // Unit overrides for measure values
                unitOverrides: {
                  "INDENT_GRN.total_grn_quantity": "kg",
                  "INDENT_GRN.avg_grn_yield": "%",
                },
                data: [
                  {
                    source: "cube",
                    cubeQuery: {
                      limit: 5000,
                      measures: [
                        "INDENT_GRN.total_grn_quantity",
                        "INDENT_GRN.avg_grn_yield",
                      ],
                      dimensions: [],
                      timeDimensions: [
                        {
                          dimension: "INDENT_GRN.grn_created_at",
                        },
                      ],
                      filters: [
                        {
                          member: "INDENT_GRN.plant_lot_number",
                          operator: "contains",
                          values: ["{{lotNumber}}"],
                        },
                        {
                          member: "INDENT_GRN.grading_sale_order",
                          operator: "contains",
                          values: ["{{customerPO}}"],
                        },
                      ],
                    },
                  },
                ],
              },
              {
                id: "card-grading",
                title: "Grading & Sizing",
                metadata: {
                  stage: "grading",
                  cardStyle: {
                    borderColor: "#3b82f6",
                    backgroundColor: "#dbeafe",
                  },
                },
                // Label overrides for measure names
                labelOverrides: {
                  "GRADING_SOAKING.total_grading_weight":
                    "Total Grading Weight",
                  "GRADING_SOAKING.avg_grading_yield": "Average Grading Yield",
                },
                // Unit overrides for measure values
                unitOverrides: {
                  "GRADING_SOAKING.total_grading_weight": "kg",
                  "GRADING_SOAKING.avg_grading_yield": "%",
                },
                data: [
                  {
                    source: "cube",
                    cubeQuery: {
                      limit: 5000,
                      measures: [
                        "GRADING_SOAKING.total_grading_weight",
                        "GRADING_SOAKING.avg_grading_yield",
                      ],
                      dimensions: [],
                      timeDimensions: [],
                      filters: [
                        {
                          member: "GRADING_SOAKING.plant_lot_number",
                          operator: "contains",
                          values: ["{{lotNumber}}"],
                        },
                        {
                          member: "GRADING_SOAKING.grading_sale_order",
                          operator: "contains",
                          values: ["{{customerPO}}"],
                        },
                      ],
                    },
                  },
                ],
              },
              {
                id: "card-soaking",
                title: "Soaking Process",
                metadata: {
                  stage: "soaking",
                  cardStyle: {
                    borderColor: "#3b82f6",
                    backgroundColor: "#dbeafe",
                  },
                },
                // Label overrides for measure names
                labelOverrides: {
                  "GRADING_SOAKING.total_soaking_weight":
                    "Total Soaking Weight",
                  "GRADING_SOAKING.avg_soaking_yield": "Average Soaking Yield",
                },
                // Unit overrides for measure values
                unitOverrides: {
                  "GRADING_SOAKING.total_soaking_weight": "kg",
                  "GRADING_SOAKING.avg_soaking_yield": "%",
                },
                data: [
                  {
                    source: "cube",
                    cubeQuery: {
                      limit: 5000,
                      measures: [
                        "GRADING_SOAKING.total_soaking_weight",
                        "GRADING_SOAKING.avg_soaking_yield",
                      ],
                      dimensions: [],
                      timeDimensions: [],
                      filters: [
                        {
                          member: "GRADING_SOAKING.plant_lot_number",
                          operator: "contains",
                          values: ["{{lotNumber}}"],
                        },
                        {
                          member: "GRADING_SOAKING.grading_sale_order",
                          operator: "contains",
                          values: ["{{customerPO}}"],
                        },
                      ],
                    },
                  },
                ],
              },
              {
                id: "card-cooking",
                title: "Cooking (Optional)",
                metadata: {
                  stage: "cooking",
                  cardStyle: {
                    borderColor: "#f97316",
                    backgroundColor: "#fed7aa",
                  },
                },
                // Label overrides for measure names
                labelOverrides: {
                  "GRADING_SOAKING.avg_cooking_temp":
                    "Average Cooking Temperature",
                  "GRADING_SOAKING.avg_chilling_temp":
                    "Average Chilling Temperature",
                },
                // Unit overrides for measure values
                unitOverrides: {
                  "GRADING_SOAKING.avg_cooking_temp": "°C",
                  "GRADING_SOAKING.avg_chilling_temp": "°C",
                },
                data: [
                  {
                    source: "cube",
                    cubeQuery: {
                      limit: 5000,
                      measures: [
                        "GRADING_SOAKING.avg_cooking_temp",
                        "GRADING_SOAKING.avg_chilling_temp",
                      ],
                      dimensions: [],
                      timeDimensions: [],
                      filters: [
                        {
                          member: "GRADING_SOAKING.plant_lot_number",
                          operator: "contains",
                          values: ["{{lotNumber}}"],
                        },
                        {
                          member: "GRADING_SOAKING.grading_sale_order",
                          operator: "contains",
                          values: ["{{customerPO}}"],
                        },
                      ],
                    },
                  },
                ],
              },
            ],
            // Recommendations configuration
            recommendations: {
              title: "AI Insights & Recommendations",
              subtitle: "Smart analysis for production optimization",
              dataSource: {
                source: "api",
                apiEndpoint: "/api/recommendations/production",
                method: "GET",
                headers: {
                  "Content-Type": "application/json",
                },
              },
            },
          },
        },
        position: { x: 0, y: 2, width: 12, height: 6 },
        isResizable: true,
        isDraggable: true,
        isEditable: true,
      },
      {
        id: "chart-1753948142528",
        type: "number",
        title: "Packing Yield Metrics",
        description: "Total packing weight and average packing yield",
        config: {
          hideTitle: false,
          appearance: {
            style: "seamless",
            borderStyle: "curved",
          },
          // Filter configuration for the number chart
          filters: [
            {
              label: "SKU",
              value: "",
              onChange: (value: string) => console.log("SKU changed:", value),
              options: [],
              data: [
                {
                  source: "cube",
                  cubeQuery: {
                    measures: ["PACKING_FILTERS.total_records"],
                    dimensions: ["PACKING_FILTERS.sku"],
                    filters: [],
                    timeDimensions: [],
                    order: {
                      "PACKING_FILTERS.total_records": "desc",
                    },
                    limit: 5000,
                    dataElement: "PACKING_FILTERS.sku",
                  },
                },
              ],
            },
          ],
          numberConfig: {
            title: "Packing Yield",
            subtitle: "Total weight and average yield",
            prefix: "",
            suffix: "",
            unit: " kg",
            decimalPlaces: 2,
            showTrend: false,
            size: "lg",
            alignment: "center",
            color: "#059669",
            backgroundColor: "#ecfdf5",
            borderColor: "#10b981",
            borderRadius: 12,
            titleFontSize: "16px",
            valueFontSize: "28px",
            subtitleFontSize: "14px",
            fontWeight: "semibold",
            icon: {
              name: "trending-up",
              position: "top-right",
              size: 24,
              color: "#059669",
            },
            animateOnLoad: true,
            animationDuration: 1000,
            padding: "1.5rem",
            margin: "0",
            width: "100%",
            height: "100%",
          },
          data: [
            {
              source: "cube",
              cubeQuery: {
                measures: [
                  "PACKING_YIELD.total_packing_weight",
                  "PACKING_YIELD.avg_packing_yield",
                ],
                dimensions: [],
                filters: [
                  {
                    member: "PACKING_YIELD.sku",
                    operator: "contains",
                    values: ["{{sku}}"],
                  },
                  {
                    member: "PACKING_YIELD.unit_id",
                    operator: "contains",
                    values: ["NlSqOgl7yGzFB2eLAADPl"],
                  },
                ],
                timeDimensions: [],
                order: {},
                limit: 5000,
                dataElement: "mainValue",
              },
            },
          ],
        },
        position: { x: 0, y: 8, width: 4, height: 2 },
        isResizable: true,
        isDraggable: true,
        isEditable: true,
      },
      // {
      //   id: "chart-175394814252134",
      //   type: "number",
      //   title: "Unit 01 Forecast",
      //   description: "Number of lots ready for customer PO assignment",
      //   config: {
      //     hideTitle: false,
      //     appearance: {
      //       style: "seamless",
      //       borderStyle: "curved",
      //     },
      //     numberConfig: {
      //       title: "Unit 01 Forecast",
      //       subtitle: "Expected this week",
      //       prefix: "",
      //       suffix: "",
      //       unit: "kg",
      //       decimalPlaces: 0,
      //       showTrend: false,
      //       size: "md",
      //       alignment: "left",
      //       color: "#dc2626",
      //       backgroundColor: "#EAF4F0",
      //       borderColor: "#28bd5a4d",
      //       borderRadius: 8,
      //       titleFontSize: "14px",
      //       valueFontSize: "24px",
      //       subtitleFontSize: "13px",
      //       fontWeight: "medium",
      //       icon: {
      //         name: "scale",
      //         position: "top-right",
      //         size: 16,
      //         color: "#28bd5a",
      //       },
      //       animateOnLoad: true,
      //       animationDuration: 800,
      //       padding: "1rem",
      //       margin: "0",
      //       width: "100%",
      //       height: "100%",
      //     },
      //     data: [
      //       {
      //         source: "cube",
      //         cubeQuery: {
      //           measures: [
      //             "ACTIVE_LOT_IN_GRADING.total_records",
      //             "ACTIVE_LOT_IN_GRADING.unassigned_count",
      //           ],
      //           dimensions: [],
      //           filters: [],
      //           timeDimensions: [],
      //           order: {},
      //           limit: 5000,
      //           dataElement: "mainValue",
      //         },
      //       },
      //     ],
      //   },
      //   position: { x: 8, y: 6, width: 4, height: 2 },
      //   isResizable: true,
      //   isDraggable: true,
      //   isEditable: true,
      // },
      // {
      //   id: "chart-17539481425231",
      //   type: "number",
      //   title: "Unit 01 Forecast",
      //   description: "Number of lots ready for customer PO assignment",
      //   config: {
      //     hideTitle: false,
      //     appearance: {
      //       style: "seamless",
      //       borderStyle: "curved",
      //     },
      //     numberConfig: {
      //       title: "Unit 01 Forecast",
      //       subtitle: "Expected this week",
      //       prefix: "",
      //       suffix: "",
      //       unit: "kg",
      //       decimalPlaces: 0,
      //       showTrend: false,
      //       size: "md",
      //       alignment: "left",
      //       color: "#dc2626",
      //       backgroundColor: "#EAF4F0",
      //       borderColor: "#28bd5a4d",
      //       borderRadius: 8,
      //       titleFontSize: "14px",
      //       valueFontSize: "24px",
      //       subtitleFontSize: "13px",
      //       fontWeight: "medium",
      //       icon: {
      //         name: "scale",
      //         position: "top-right",
      //         size: 16,
      //         color: "#28bd5a",
      //       },
      //       animateOnLoad: true,
      //       animationDuration: 800,
      //       padding: "1rem",
      //       margin: "0",
      //       width: "100%",
      //       height: "100%",
      //     },
      //     data: [
      //       {
      //         source: "cube",
      //         cubeQuery: {
      //           measures: [
      //             "ACTIVE_LOT_IN_GRADING.total_records",
      //             "ACTIVE_LOT_IN_GRADING.unassigned_count",
      //           ],
      //           dimensions: [],
      //           filters: [],
      //           timeDimensions: [],
      //           order: {},
      //           limit: 5000,
      //           dataElement: "mainValue",
      //         },
      //       },
      //     ],
      //   },
      //   position: { x: 0, y: 6, width: 4, height: 2 },
      //   isResizable: true,
      //   isDraggable: true,
      //   isEditable: true,
      // },
      // {
      //   id: "chart-17539481425231",
      //   type: "number",
      //   title: "Unit 01 Forecast",
      //   description: "Number of lots ready for customer PO assignment",
      //   config: {
      //     hideTitle: false,
      //     appearance: {
      //       style: "seamless",
      //       borderStyle: "curved",
      //     },
      //     numberConfig: {
      //       title: "Unit 01 Forecast",
      //       subtitle: "Expected this week",
      //       prefix: "",
      //       suffix: "",
      //       unit: " lots",
      //       decimalPlaces: 0,
      //       showTrend: false,
      //       size: "md",
      //       alignment: "left",
      //       color: "#dc2626",
      //       backgroundColor: "white",
      //       borderColor: "#dae2e7",
      //       borderRadius: 8,
      //       titleFontSize: "14px",
      //       valueFontSize: "24px",
      //       subtitleFontSize: "13px",
      //       fontWeight: "medium",
      //       icon: {
      //         name: "scale",
      //         position: "top-right",
      //         size: 16,
      //         color: "#0476ae",
      //       },
      //       animateOnLoad: true,
      //       animationDuration: 800,
      //       padding: "1rem",
      //       margin: "0",
      //       width: "100%",
      //       height: "100%",
      //     },
      //     data: [
      //       {
      //         source: "cube",
      //         cubeQuery: {
      //           measures: [
      //             "ACTIVE_LOT_IN_GRADING.total_records",
      //             "ACTIVE_LOT_IN_GRADING.unassigned_count",
      //           ],
      //           dimensions: [],
      //           filters: [],
      //           timeDimensions: [],
      //           order: {},
      //           limit: 5000,
      //           dataElement: "mainValue",
      //         },
      //       },
      //     ],
      //   },
      //   position: { x: 4, y: 6, width: 4, height: 2 },
      //   isResizable: true,
      //   isDraggable: true,
      //   isEditable: true,
      // },
      // {
      //   id: "chart-175394814252123",
      //   type: "number",
      //   title: "Unit 01 Forecast",
      //   description: "Number of lots ready for customer PO assignment",
      //   config: {
      //     hideTitle: false,
      //     appearance: {
      //       style: "seamless",
      //       borderStyle: "curved",
      //     },
      //     numberConfig: {
      //       title: "Unit 01 Forecast",
      //       subtitle: "Expected this week",
      //       prefix: "",
      //       suffix: "",
      //       unit: " lots",
      //       decimalPlaces: 0,
      //       showTrend: false,
      //       size: "md",
      //       alignment: "left",
      //       color: "#dc2626",
      //       backgroundColor: "#ee9d2b0d",
      //       borderColor: "#ee9d2b4d",
      //       borderRadius: 8,
      //       titleFontSize: "14px",
      //       valueFontSize: "24px",
      //       subtitleFontSize: "13px",
      //       fontWeight: "medium",
      //       icon: {
      //         name: "scale",
      //         position: "top-right",
      //         size: 16,
      //         color: "#ee9d2b",
      //       },
      //       animateOnLoad: true,
      //       animationDuration: 800,
      //       padding: "1rem",
      //       margin: "0",
      //       width: "100%",
      //       height: "100%",
      //     },
      //     data: [
      //       {
      //         source: "cube",
      //         cubeQuery: {
      //           measures: [
      //             "ACTIVE_LOT_IN_GRADING.total_records",
      //             "ACTIVE_LOT_IN_GRADING.unassigned_count",
      //           ],
      //           dimensions: [],
      //           filters: [],
      //           timeDimensions: [],
      //           order: {},
      //           limit: 5000,
      //           dataElement: "mainValue",
      //         },
      //       },
      //     ],
      //   },
      //   position: { x: 8, y: 6, width: 4, height: 2 },
      //   isResizable: true,
      //   isDraggable: true,
      //   isEditable: true,
      // },
    ],
    published: 1,
    status: 1,
    createdBy: 901,
    modifiedBy: 901,
    CreatedOn: "2025-07-31T07:37:15.000Z",
    ModifiedOn: "2025-07-31T11:27:15.000Z",
  },
];

export const useDashboards = (): UseDashboardsReturn => {
  const [dashboards, setDashboards] = useState<Dashboard[]>(mockDashboards);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchDashboards = async () => {
    try {
      setLoading(true);
      setError(null);

      // For now, using mock data
      // In production, this would be:
      // const response = await httpClient.get<DashboardsResponse>('/api/dashboards');
      // setDashboards(response.data.data);

      // No artificial delay needed since we removed the skeleton
      setDashboards(mockDashboards);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to fetch dashboards"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Mock data is immediately available, no need to fetch
    // fetchDashboards();
  }, []);

  const refetch = () => {
    fetchDashboards();
  };

  return {
    dashboards,
    loading,
    error,
    refetch,
  };
};

export default useDashboards;
