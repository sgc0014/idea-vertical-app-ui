import { useState, useEffect } from "react";
import { httpClient } from "@/lib/http-client";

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
      filters?: Array<{
        label: string;
        value: string;
        onChange?: (value: string) => void;
        options?: Array<{ label: string; value: string }>;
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
            order?: Array<{ id: string; desc: boolean }> | Record<string, "asc" | "desc">;
            limit?: number;
          };
          apiEndpoint?: string;
          staticData?: Array<{ label: string; value: string }>;
        }>;
      }>;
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
                  dataSources: Array<{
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
              order?: Array<{ id: string; desc: boolean }> | Record<string, "asc" | "desc">;
              limit?: number;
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
        order?: Array<{ id: string; desc: boolean }> | Record<string, "asc" | "desc">;
        limit?: number;
        dataElement?: "mainValue" | "descriptionValue" | "trendValue";
      };
      apiEndpoint?: string;
      staticData?: any;
    }>;
  };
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

// Dashboard interface
export interface Dashboard {
  id: number;
  name: string;
  section: string;
  subsection: string;
  items: DashboardItem[];
  published: number;
  status: number;
  perspective: "SUPPLIER" | "CORPORATE";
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
    section: "production",
    subsection: "overview",
    items: [
      {
        id: "chart-1753948142522",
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
              name: "factory",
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
                measures: ["PRODUCTION_PROCESS.total_records"],
                dimensions: ["PRODUCTION_PROCESS.grading_sale_order"],
                dataElement: "mainValue",
                filters: [
                  {
                    member: "PRODUCTION_PROCESS.grading_sale_order",
                    operator: "equals",
                    values: ["grading"],
                  },
                ],
                timeDimensions: [],
                order: [
                  {
                    id: "PRODUCTION_PROCESS.total_records",
                    desc: true
                  }
                ],
                limit: 5000,
              },
            },
            {
              source: "cube",
              cubeQuery: {
                measures: ["PRODUCTION_PROCESS.total_records"],
                dimensions: ["PRODUCTION_PROCESS.grading_sale_order"],
                dataElement: "descriptionValue",
                filters: [
                  {
                    member: "PRODUCTION_PROCESS.grading_sale_order",
                    operator: "equals",
                    values: ["grading"],
                  },
                ],
                timeDimensions: [],
                order: [
                  {
                    id: "PRODUCTION_PROCESS.total_records",
                    desc: true
                  }
                ],
                limit: 5000,
              },
            },
          ],
        },
        data: null,
        position: { x: 0, y: 0, width: 3, height: 2 },
        isResizable: true,
        isDraggable: true,
        isEditable: true,
      },
      {
        id: "chart-1753948142523",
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
            subtitle: "Today vs yesterday. Deviation: {{value2}}%",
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
                measures: ["production.avgSoakingTime"],
                dimensions: [],
                dataElement: "mainValue",
                filters: [],
                timeDimensions: [
                  {
                    dimension: "production.date",
                    dateRange: [
                      "2025-01-27T00:00:00.000Z",
                      "2025-01-27T23:59:59.000Z",
                    ],
                    granularity: "day",
                  },
                ],
              },
            },
            {
              source: "cube",
              cubeQuery: {
                measures: ["production.soakingTimeDeviation"],
                dimensions: [],
                dataElement: "descriptionValue",
                filters: [],
                timeDimensions: [
                  {
                    dimension: "production.date",
                    dateRange: [
                      "2025-01-27T00:00:00.000Z",
                      "2025-01-27T23:59:59.000Z",
                    ],
                    granularity: "day",
                  },
                ],
              },
            },
          ],
        },
        data: null,
        position: { x: 3, y: 0, width: 3, height: 2 },
        isResizable: true,
        isDraggable: true,
        isEditable: true,
      },
      {
        id: "chart-1753948142524",
        type: "number",
        title: "Avg Lifecycle Time",
        description: "Average lifecycle time from GRN to Packing",
        config: {
          hideTitle: false,
          appearance: {
            style: "seamless",
            borderStyle: "curved",
          },
          numberConfig: {
            title: "Avg Lifecycle Time",
            subtitle: "GRN to Packing (today)",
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
              name: "barChart3",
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
                measures: ["production.avgLifecycleTime"],
                dimensions: [],
                filters: [],
                timeDimensions: [
                  {
                    dimension: "production.date",
                    dateRange: [
                      "2025-01-27T00:00:00.000Z",
                      "2025-01-27T23:59:59.000Z",
                    ],
                    granularity: "day",
                  },
                ],
              },
            },
          ],
        },
        data: null,
        position: { x: 6, y: 0, width: 3, height: 2 },
        isResizable: true,
        isDraggable: true,
        isEditable: true,
      },
      {
        id: "chart-1753948142525",
        type: "number",
        title: "Unassigned Packing Lots",
        description: "Lots ready for customer PO assignment",
        config: {
          hideTitle: false,
          appearance: {
            style: "seamless",
            borderStyle: "curved",
          },
          numberConfig: {
            title: "Unassigned Packing Lots",
            subtitle: "Ready for customer PO",
            prefix: "",
            suffix: "",
            unit: " lots",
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
              name: "package",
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
                measures: ["production.lotCount"],
                dimensions: ["production.status"],
                dataElement: "mainValue",
                filters: [
                  {
                    member: "production.status",
                    operator: "equals",
                    values: ["packing"],
                  },
                  {
                    member: "production.customerPO",
                    operator: "notSet",
                  },
                ],
                timeDimensions: [],
              },
            },
            {
              source: "cube",
              cubeQuery: {
                measures: ["production.activeLots"],
                dimensions: [],
                dataElement: "descriptionValue",
                filters: [
                  {
                    member: "production.status",
                    operator: "equals",
                    values: ["active"],
                  },
                ],
                timeDimensions: [],
              },
            },
          ],
        },
        data: null,
        position: { x: 9, y: 0, width: 3, height: 2 },
        isResizable: true,
        isDraggable: true,
        isEditable: true,
      },
      {
        id: "chart-1753948142526",
        type: "data-table",
        title: "Lots with Abnormal Yield Performance",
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
                key: "lotNumber",
                title: "Lot Number",
                type: "text",
                sortable: true,
                width: "120px",
              },
              {
                key: "manufacturingUnit",
                title: "Manufacturing Unit",
                type: "text",
                sortable: true,
                width: "180px",
              },
              {
                key: "currentStage",
                title: "Current Stage",
                type: "text",
                sortable: true,
                width: "150px",
              },
              {
                key: "yieldDeviation",
                title: "Yield Deviation",
                type: "badge",
                sortable: true,
                width: "140px",
                badgeConfig: {
                  positiveColor: "bg-red-500 text-white",
                  negativeColor: "bg-orange-500 text-white",
                  neutralColor: "bg-gray-100 text-gray-800",
                  threshold: 15,
                  showPercentage: true,
                  badgeStyle: "pill",
                },
              },
              {
                key: "targetYield",
                title: "Target Yield",
                type: "badge",
                sortable: true,
                width: "120px",
                align: "left",
                badgeConfig: {
                  positiveColor: "bg-green-500 text-white",
                  negativeColor: "bg-yellow-500 text-gray-800",
                  neutralColor: "bg-gray-100 text-gray-700",
                  threshold: 0,
                  showPercentage: true,
                  badgeStyle: "rounded",
                },
              },
              {
                key: "actualYield",
                title: "Actual Yield",
                type: "badge",
                sortable: true,
                width: "120px",
                align: "left",
                badgeConfig: {
                  positiveColor: "bg-green-500 text-white",
                  negativeColor: "bg-red-500 text-white",
                  neutralColor: "bg-gray-100 text-gray-700",
                  threshold: 0,
                  showPercentage: true,
                  badgeStyle: "pill",
                },
              },
            ],
            data: [
              {
                lotNumber: "5P2-464",
                manufacturingUnit: "Unit A - Grading",
                currentStage: "Grading & Sizing",
                yieldDeviation: 32,
                targetYield: -5,
                actualYield: -6.6,
              },
              {
                lotNumber: "5P2-465",
                manufacturingUnit: "Unit B - Processing",
                currentStage: "Processing",
                yieldDeviation: 28,
                targetYield: 8.5,
                actualYield: 6.2,
              },
              {
                lotNumber: "5P2-466",
                manufacturingUnit: "Unit A - Packing",
                currentStage: "Packing",
                yieldDeviation: 45,
                targetYield: 12,
                actualYield: 10.8,
              },
              {
                lotNumber: "5P2-467",
                manufacturingUnit: "Unit C - Grading",
                currentStage: "Grading & Sizing",
                yieldDeviation: 15,
                targetYield: -3,
                actualYield: -4.3,
              },
              {
                lotNumber: "5P2-468",
                manufacturingUnit: "Unit B - Processing",
                currentStage: "Processing",
                yieldDeviation: 18,
                targetYield: 6.5,
                actualYield: 5.4,
              },
            ],
            sortable: true,
            filterable: true,
            pagination: {
              enabled: true,
              pageSize: 10,
              pageSizeOptions: [5, 10, 25, 50],
            },
            emptyMessage: "No lots with abnormal yield performance found",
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
                measures: ["PRODUCTION_PROCESS.total_records"],
                dimensions: ["PRODUCTION_PROCESS.grading_sale_order"],
                filters: [
                  {
                    member: "PRODUCTION_PROCESS.total_records",
                    operator: "gt",
                    values: ["10"],
                  },
                ],
                timeDimensions: [],
                order: {
                  "PRODUCTION_PROCESS.total_records": "desc",
                },
                limit: 5000,
              },
            },
          ],
        },
        data: null,
        position: { x: 0, y: 8, width: 12, height: 6 },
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
                value: "AZ22221 - Ocean Fresh Ltd",
                onChange: (value: string) =>
                  console.log("Customer PO changed:", value),
                options: [
                  {
                    label: "AZ22221 - Ocean Fresh Ltd",
                    value: "AZ22221 - Ocean Fresh Ltd",
                  },
                  {
                    label: "AZ22222 - Coastal Seafood Co",
                    value: "AZ22222 - Coastal Seafood Co",
                  },
                  {
                    label: "AZ22223 - Marine Harvest Ltd",
                    value: "AZ22223 - Marine Harvest Ltd",
                  },
                ],
                data: [
                  {
                    source: "cube",
                    cubeQuery: {
                      measures: ["PRODUCTION_PROCESS.total_records"],
                      dimensions: ["PRODUCTION_PROCESS.grading_sale_order"],
                      filters: [],
                      timeDimensions: [],
                      order: [
                        {
                          id: "PRODUCTION_PROCESS.total_records",
                          desc: true
                        }
                      ],
                      limit: 5000,
                    },
                  },
                ],
              },
              {
                label: "Lot Number",
                value: "Lot: 5P2-464",
                onChange: (value: string) =>
                  console.log("Lot Number changed:", value),
                options: [
                  { label: "Lot: 5P2-464", value: "Lot: 5P2-464" },
                  { label: "Lot: 5P2-462", value: "Lot: 5P2-462" },
                  { label: "Lot: 5P2-460", value: "Lot: 5P2-460" },
                ],
                data: [
                  {
                    source: "cube",
                    cubeQuery: {
                      measures: ["PRODUCTION_PROCESS.total_records"],
                      dimensions: ["PRODUCTION_PROCESS.grading_sale_order"],
                      filters: [],
                      timeDimensions: [],
                      order: {
                        "PRODUCTION_PROCESS.total_records": "desc",
                      },
                      limit: 5000,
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
                title: "GRN - Goods Receipt",
                metadata: {
                  stage: "grn",
                  cardStyle: {
                    borderColor: "#10b981",
                    backgroundColor: "#d1fae5",
                  },
                },
                dataSources: [
                  {
                    source: "cube",
                    cubeQuery: {
                      measures: ["PRODUCTION_PROCESS.total_records"],
                      dimensions: ["PRODUCTION_PROCESS.grading_sale_order"],
                      filters: [
                        {
                          member: "PRODUCTION_PROCESS.grading_sale_order",
                          operator: "equals",
                          values: ["5P2-464"],
                        },
                      ],
                      timeDimensions: [],
                      order: {
                        "PRODUCTION_PROCESS.total_records": "desc",
                      },
                      limit: 5000,
                    },
                  },
                  {
                    source: "static",
                    staticData: {
                      weight: "3908kg",
                      count: "24",
                      yield: 0.0,
                      lastUpdated: "7/19/25 17:18",
                      status: "completed",
                      anomalies: [],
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
                dataSources: [
                  {
                    source: "cube",
                    cubeQuery: {
                      measures: ["PRODUCTION_PROCESS.total_records"],
                      dimensions: ["PRODUCTION_PROCESS.grading_sale_order"],
                      filters: [
                        {
                          member: "PRODUCTION_PROCESS.grading_sale_order",
                          operator: "equals",
                          values: ["5P2-464"],
                        },
                      ],
                      timeDimensions: [],
                      order: {
                        "PRODUCTION_PROCESS.total_records": "desc",
                      },
                      limit: 5000,
                    },
                  },
                  {
                    source: "static",
                    staticData: {
                      weight: "3650kg",
                      count: "14",
                      yield: -6.6,
                      lastUpdated: "7/19/25 12:22",
                      status: "in-progress",
                      anomalies: ["Weight loss exceeds normal range"],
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
                dataSources: [
                  {
                    source: "cube",
                    cubeQuery: {
                      measures: ["PRODUCTION_PROCESS.total_records"],
                      dimensions: ["PRODUCTION_PROCESS.grading_sale_order"],
                      filters: [
                        {
                          member: "PRODUCTION_PROCESS.grading_sale_order",
                          operator: "equals",
                          values: ["5P2-464"],
                        },
                      ],
                      timeDimensions: [],
                      order: {
                        "PRODUCTION_PROCESS.total_records": "desc",
                      },
                      limit: 5000,
                    },
                  },
                  {
                    source: "static",
                    staticData: {
                      weight: "162.4kg",
                      count: "17",
                      yield: 0.8,
                      lastUpdated: "7/20/25 4:16",
                      status: "in-progress",
                      anomalies: [],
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
                dataSources: [
                  {
                    source: "static",
                    staticData: {
                      weight: "00kg",
                      count: "00",
                      yield: 0.0,
                      lastUpdated: "Pending",
                      status: "warning",
                      anomalies: ["Process skipped - Verify requirements"],
                    },
                  },
                ],
              },
              {
                id: "card-packing",
                title: "Packing & Pouches",
                metadata: {
                  stage: "packing",
                  cardStyle: {
                    borderColor: "#10b981",
                    backgroundColor: "#d1fae5",
                  },
                },
                dataSources: [
                  {
                    source: "cube",
                    cubeQuery: {
                      measures: ["PRODUCTION_PROCESS.total_records"],
                      dimensions: ["PRODUCTION_PROCESS.grading_sale_order"],
                      filters: [
                        {
                          member: "PRODUCTION_PROCESS.grading_sale_order",
                          operator: "equals",
                          values: ["5P2-464"],
                        },
                      ],
                      timeDimensions: [],
                      order: {
                        "PRODUCTION_PROCESS.total_records": "desc",
                      },
                      limit: 5000,
                    },
                  },
                  {
                    source: "static",
                    staticData: {
                      weight: "0.906kg",
                      count: "11000",
                      yield: 2.1,
                      lastUpdated: "Pending",
                      status: "completed",
                      anomalies: [],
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
        data: null,
        position: { x: 0, y: 2, width: 12, height: 4 },
        isResizable: true,
        isDraggable: true,
        isEditable: true,
      },
    ],
    published: 1,
    status: 1,
    perspective: "SUPPLIER",
    createdBy: 901,
    modifiedBy: 901,
    CreatedOn: "2025-07-31T07:37:15.000Z",
    ModifiedOn: "2025-07-31T11:27:15.000Z",
  },
];

export const useDashboards = (): UseDashboardsReturn => {
  const [dashboards, setDashboards] = useState<Dashboard[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDashboards = async () => {
    try {
      setLoading(true);
      setError(null);

      // For now, using mock data
      // In production, this would be:
      // const response = await httpClient.get<DashboardsResponse>('/api/dashboards');
      // setDashboards(response.data.data);

      // Simulate API delay for dashboard fetching
      await new Promise((resolve) => setTimeout(resolve, 1500));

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
    fetchDashboards();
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
