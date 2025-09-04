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
          | "rank";
        sortable?: boolean;
        filterable?: boolean;
        multiSelect?: boolean; // Enable multi-select for filters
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
      titleIcon?: string; // Icon name to display beside the title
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
            color: "#1984FF", // Blue
            backgroundColor: "#ffffff",
            borderColor: "hsl(var(--border))",
            borderRadius: 8,
            titleFontSize: "14px",
            valueFontSize: "28px",
            subtitleFontSize: "13px",
            fontWeight: "bold",
            icon: {
              name: "packageSearch",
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
          drilldownConfig: {
            enabled: true,
            title: "Open GRN Details",
            description: "Detailed view of open GRNs awaiting processing",
            chartType: "data-table",
            config: {
              dataTableConfig: {
                title: "Open GRN Status Details",
                subtitle: "Detailed breakdown of open GRNs",
                columns: [
                  {
                    key: "plant_lot_number",
                    title: "Lot ID",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "150px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["OPEN_GRN_STATUS.total_records"],
                        dimensions: ["OPEN_GRN_STATUS.plant_lot_number"],
                        filters: [],
                        timeDimensions: [],
                        order: { "OPEN_GRN_STATUS.plant_lot_number": "asc" },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "grn_count",
                    title: "GRN Count",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "120px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["OPEN_GRN_STATUS.total_records"],
                        dimensions: ["OPEN_GRN_STATUS.grn_count"],
                        filters: [],
                        timeDimensions: [],
                        order: { "OPEN_GRN_STATUS.grn_count": "asc" },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "grn_quantity",
                    title: "GRN Weight",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "120px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["OPEN_GRN_STATUS.total_records"],
                        dimensions: ["OPEN_GRN_STATUS.grn_quantity"],
                        filters: [],
                        timeDimensions: [],
                        order: { "OPEN_GRN_STATUS.grn_quantity": "asc" },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "grn_date",
                    title: "GRN Date",
                    type: "date",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "120px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["OPEN_GRN_STATUS.total_records"],
                        dimensions: ["OPEN_GRN_STATUS.grn_date"],
                        filters: [],
                        timeDimensions: [],
                        order: { "OPEN_GRN_STATUS.grn_date": "asc" },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "product_name",
                    title: "Product Name",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "180px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["OPEN_GRN_STATUS.total_records"],
                        dimensions: ["OPEN_GRN_STATUS.product_name"],
                        filters: [],
                        timeDimensions: [],
                        order: { "OPEN_GRN_STATUS.product_name": "asc" },
                        limit: 1000,
                      },
                    },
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
                emptyMessage: "No open GRN data found",
              },
            },
            data: [
              {
                source: "cube",
                cubeQuery: {
                  measures: ["OPEN_GRN_STATUS.total_records"],
                  dimensions: [
                    "OPEN_GRN_STATUS.plant_lot_number",
                    "OPEN_GRN_STATUS.grn_count",
                    "OPEN_GRN_STATUS.grn_quantity",
                    "OPEN_GRN_STATUS.product_name",
                    "OPEN_GRN_STATUS.grn_date",
                  ],
                  filters: [],
                  order: {
                    "OPEN_GRN_STATUS.plant_lot_number": "asc",
                  },
                  limit: 5000,
                },
              },
            ],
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
        position: { x: 0, y: 0, width: 2.4, height: 1.04 },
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
            subtitle: "3 lots without assigned PO",
            prefix: "",
            suffix: "",
            unit: " lots",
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
              name: "package",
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
          drilldownConfig: {
            enabled: true,
            title: "Active Lot in Grading Details",
            description: "Detailed view of active lots in grading process",
            chartType: "data-table",
            config: {
              dataTableConfig: {
                title: "Active Lot in Grading Details",
                subtitle: "Detailed breakdown of active lots in grading",
                columns: [
                  {
                    key: "lot_name",
                    title: "Lot Name",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "150px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["ACTIVE_LOT_IN_GRADING.total_records"],
                        dimensions: ["ACTIVE_LOT_IN_GRADING.lot_name"],
                        filters: [],
                        timeDimensions: [],
                        order: { "ACTIVE_LOT_IN_GRADING.lot_name": "asc" },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "sale_orders",
                    title: "Customer PO",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "150px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["ACTIVE_LOT_IN_GRADING.total_records"],
                        dimensions: ["ACTIVE_LOT_IN_GRADING.sale_orders"],
                        filters: [],
                        timeDimensions: [],
                        order: { "ACTIVE_LOT_IN_GRADING.sale_orders": "asc" },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "grading_count",
                    title: "Grading Count",
                    type: "number",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "120px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["ACTIVE_LOT_IN_GRADING.total_records"],
                        dimensions: ["ACTIVE_LOT_IN_GRADING.grading_count"],
                        filters: [],
                        timeDimensions: [],
                        order: { "ACTIVE_LOT_IN_GRADING.grading_count": "asc" },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "status",
                    title: "Status",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "120px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["ACTIVE_LOT_IN_GRADING.total_records"],
                        dimensions: ["ACTIVE_LOT_IN_GRADING.status"],
                        filters: [],
                        timeDimensions: [],
                        order: { "ACTIVE_LOT_IN_GRADING.status": "asc" },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "last_reading_date",
                    title: "Last Reading Date",
                    type: "date",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "150px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["ACTIVE_LOT_IN_GRADING.total_records"],
                        dimensions: ["ACTIVE_LOT_IN_GRADING.last_reading_date"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "ACTIVE_LOT_IN_GRADING.last_reading_date": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "total_weight",
                    title: "Total Weight",
                    type: "number",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "120px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["ACTIVE_LOT_IN_GRADING.total_records"],
                        dimensions: ["ACTIVE_LOT_IN_GRADING.total_weight"],
                        filters: [],
                        timeDimensions: [],
                        order: { "ACTIVE_LOT_IN_GRADING.total_weight": "asc" },
                        limit: 1000,
                      },
                    },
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
                emptyMessage: "No active lot data found",
                actions: {
                  enabled: true,
                  title: "Actions",
                  width: "120px",
                  buttons: [
                    {
                      key: "suggest-po",
                      label: "Suggest PO",
                      icon: "brain",
                      type: "suggestPO",
                      variant: "outline",
                      size: "sm",
                      condition: {
                        logicalOperator: "AND",
                        conditions: [
                          {
                            field: "sale_orders",
                            operator: "equals",
                            value: null,
                          },
                        ],
                      },
                    },
                  ],
                },
              },
            },
            data: [
              {
                source: "cube",
                cubeQuery: {
                  measures: ["ACTIVE_LOT_IN_GRADING.total_records"],
                  dimensions: [
                    "ACTIVE_LOT_IN_GRADING.lot_name",
                    "ACTIVE_LOT_IN_GRADING.grading_count",
                    "ACTIVE_LOT_IN_GRADING.status",
                    "ACTIVE_LOT_IN_GRADING.last_reading_date",
                    "ACTIVE_LOT_IN_GRADING.total_weight",
                    "ACTIVE_LOT_IN_GRADING.sale_orders",
                  ],
                  filters: [],
                  order: {
                    "ACTIVE_LOT_IN_GRADING.total_weight": "desc",
                  },
                  timeDimensions: [
                    {
                      dimension: "ACTIVE_LOT_IN_GRADING.last_reading_date",
                    },
                  ],
                  limit: 5000,
                },
              },
            ],
          },
          data: [
            {
              source: "cube",
              cubeQuery: {
                measures: [
                  "ACTIVE_LOT_IN_GRADING.distinct_lots",
                  "ACTIVE_LOT_IN_GRADING.distinct_lots",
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
                measures: ["ACTIVE_LOT_IN_GRADING.distinct_lots"],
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
        position: { x: 2.4, y: 0, width: 2.4, height: 1.04 },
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
            color: "#FF617D", // Pink
            backgroundColor: "#ffffff",
            borderColor: "hsl(var(--border))",
            borderRadius: 8,
            titleFontSize: "14px",
            valueFontSize: "28px",
            subtitleFontSize: "13px",
            fontWeight: "bold",
            icon: {
              name: "timer",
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
              source: "cube",
              cubeQuery: {
                measures: [
                  "SOAKING_AVERAGE.today_soaking_time_avg",
                  "SOAKING_AVERAGE.soaking_time_percentage_change",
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
                measures: ["SOAKING_AVERAGE.soaking_time_percentage_change"],
                dimensions: [],
                filters: [],
                timeDimensions: [],
                order: {},
                limit: 5000,
                dataElement: "trendValue",
              },
            },
          ],
        },
        position: { x: 4.8, y: 0, width: 2.4, height: 1.04 },
        isResizable: true,
        isDraggable: true,
        isEditable: true,
      },
      {
        id: "chart-1753948142525",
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
            subtitle: "GRN to Soaking (As Of Today)",
            prefix: "",
            suffix: "",
            unit: " days",
            decimalPlaces: 1,
            showTrend: false,
            size: "md",
            alignment: "left",
            color: "#8b5cf6",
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
              color: "#8b5cf6",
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
        position: { x: 7.2, y: 0, width: 2.4, height: 1.04 },
        isResizable: true,
        isDraggable: true,
        isEditable: true,
      },
      {
        id: "chart-1753948142342",
        type: "number",
        title: "Unassigned Packing SKUs",
        description: "Total number of unassigned packing SKUs",
        config: {
          hideTitle: false,
          appearance: {
            style: "seamless",
            borderStyle: "curved",
          },
          numberConfig: {
            title: "Unassigned Packing SKUs",
            subtitle: "Ready for Customer PO",
            prefix: "",
            suffix: "",
            unit: "",
            decimalPlaces: 0,
            showTrend: false,
            size: "md",
            alignment: "left",
            color: "#3637FF", // Purple
            backgroundColor: "#ffffff",
            borderColor: "hsl(var(--border))",
            borderRadius: 8,
            titleFontSize: "14px",
            valueFontSize: "28px",
            subtitleFontSize: "13px",
            fontWeight: "bold",
            icon: {
              name: "hourglass",
              position: "top-right",
              size: 28,
              color: "#3637FF", // Purple
            },
            animateOnLoad: true,
            animationDuration: 800,
            padding: "1.25rem",
            margin: "0",
            width: "100%",
            height: "100%",
          },
          drilldownConfig: {
            enabled: true,
            title: "Unassigned Packing SKUs",
            description: "Detailed view of unassigned packing SKUs",
            chartType: "data-table",
            config: {
              dataTableConfig: {
                title: "Unassigned Packing SKUs",
                subtitle: "Ready for Customer PO",
                columns: [
                  {
                    key: "sku",
                    title: "Packing SKU",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "120px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["UNASSIGNED_PACKING_SKUS.total_records"],
                        dimensions: ["UNASSIGNED_PACKING_SKUS.sku"],
                        filters: [],
                        timeDimensions: [],
                        order: { "UNASSIGNED_PACKING_SKUS.sku": "asc" },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "total_packing_weight",
                    title: "Total Packing Weight",
                    type: "number",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "120px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["UNASSIGNED_PACKING_SKUS.total_records"],
                        dimensions: [
                          "UNASSIGNED_PACKING_SKUS.total_packing_weight",
                        ],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "UNASSIGNED_PACKING_SKUS.total_packing_weight": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "pack_sale_order",
                    title: "Pack Sale Order",
                    type: "number",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "140px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["UNASSIGNED_PACKING_SKUS.total_records"],
                        dimensions: ["UNASSIGNED_PACKING_SKUS.pack_sale_order"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "UNASSIGNED_PACKING_SKUS.pack_sale_order": "asc",
                        },
                        limit: 1000,
                      },
                    },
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
                emptyMessage: "No unassigned packing SKUs data found",
                actions: {
                  enabled: true,
                  title: "Actions",
                  width: "120px",
                  buttons: [
                    {
                      key: "suggest-po",
                      label: "Suggest PO",
                      icon: "brain",
                      type: "suggestPO",
                      variant: "outline",
                      size: "sm",
                      condition: {
                        logicalOperator: "OR",
                        conditions: [
                          {
                            field: "pack_sale_order",
                            operator: "equals",
                            value: null,
                          },
                          {
                            field: "pack_sale_order",
                            operator: "equals",
                            value: "Dummy",
                          },
                          {
                            field: "pack_sale_order",
                            operator: "equals",
                            value: "DUMMY",
                          },
                          {
                            field: "pack_sale_order",
                            operator: "equals",
                            value: "dummy",
                          },
                        ],
                      },
                    },
                  ],
                },
              },
            },
            data: [
              {
                source: "cube",
                cubeQuery: {
                  measures: ["UNASSIGNED_PACKING.total_packing_weight"],
                  dimensions: [
                    "UNASSIGNED_PACKING.sku",
                    "UNASSIGNED_PACKING.pack_sale_order",
                  ],
                  filters: [
                    {
                      member: "UNASSIGNED_PACKING.pack_sale_order",
                      operator: "contains",
                      values: ["Dummy"],
                    },
                  ],
                  order: {
                    "UNASSIGNED_PACKING.sku": "asc",
                  },
                  limit: 5000,
                },
              },
            ],
          },
          data: [
            {
              source: "cube",
              cubeQuery: {
                measures: ["UNASSIGNED_PACKING.count_of_distict_skus"],
                dimensions: [],
                filters: [
                  {
                    member: "UNASSIGNED_PACKING.pack_sale_order",
                    operator: "equals",
                    values: ["Dummy"],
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
        position: { x: 10.2, y: 0, width: 2.4, height: 1.04 },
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
                key: "LOTS_WITH_ABNORMAL_YIELD.lot_number",
                title: "Lot Number",
                type: "text",
                sortable: true,
                filterable: true,
                multiSelect: true,
                width: "120px",
                filterQuery: {
                  source: "cube",
                  cubeQuery: {
                    measures: ["LOTS_WITH_ABNORMAL_YIELD.total_records"],
                    dimensions: ["LOTS_WITH_ABNORMAL_YIELD.lot_number"],
                    filters: [],
                    timeDimensions: [],
                    order: { "LOTS_WITH_ABNORMAL_YIELD.lot_number": "asc" },
                    limit: 1000,
                  },
                },
              },
              {
                key: "LOTS_WITH_ABNORMAL_YIELD.mf_unit",
                title: "Manufacturing Unit",
                type: "text",
                sortable: true,
                filterable: true,
                multiSelect: true,
                width: "180px",
                filterQuery: {
                  source: "cube",
                  cubeQuery: {
                    measures: ["LOTS_WITH_ABNORMAL_YIELD.total_records"],
                    dimensions: ["LOTS_WITH_ABNORMAL_YIELD.mf_unit"],
                    filters: [],
                    timeDimensions: [],
                    order: { "LOTS_WITH_ABNORMAL_YIELD.mf_unit": "asc" },
                    limit: 1000,
                  },
                },
              },
              {
                key: "LOTS_WITH_ABNORMAL_YIELD.sku",
                title: "SKU",
                type: "text",
                sortable: true,
                filterable: true,
                multiSelect: true,
                width: "120px",
                filterQuery: {
                  source: "cube",
                  cubeQuery: {
                    measures: ["LOTS_WITH_ABNORMAL_YIELD.total_records"],
                    dimensions: ["LOTS_WITH_ABNORMAL_YIELD.sku"],
                    filters: [],
                    timeDimensions: [],
                    order: { "LOTS_WITH_ABNORMAL_YIELD.sku": "asc" },
                    limit: 1000,
                  },
                },
              },
              {
                key: "LOTS_WITH_ABNORMAL_YIELD.customer_po",
                title: "Customer PO",
                type: "text",
                sortable: true,
                filterable: true,
                multiSelect: true,
                width: "120px",
                filterQuery: {
                  source: "cube",
                  cubeQuery: {
                    measures: ["LOTS_WITH_ABNORMAL_YIELD.total_records"],
                    dimensions: ["LOTS_WITH_ABNORMAL_YIELD.customer_po"],
                    filters: [],
                    timeDimensions: [],
                    order: { "LOTS_WITH_ABNORMAL_YIELD.customer_po": "asc" },
                    limit: 1000,
                  },
                },
              },
              {
                key: "LOTS_WITH_ABNORMAL_YIELD.process_stage",
                title: "Current Stage",
                type: "text",
                sortable: true,
                filterable: true,
                multiSelect: true,
                width: "150px",
                filterQuery: {
                  source: "cube",
                  cubeQuery: {
                    measures: ["LOTS_WITH_ABNORMAL_YIELD.total_records"],
                    dimensions: ["LOTS_WITH_ABNORMAL_YIELD.process_stage"],
                    filters: [],
                    timeDimensions: [],
                    order: { "LOTS_WITH_ABNORMAL_YIELD.process_stage": "asc" },
                    limit: 1000,
                  },
                },
              },
              {
                key: "LOTS_WITH_ABNORMAL_YIELD.yield_deviation",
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
                key: "LOTS_WITH_ABNORMAL_YIELD.accepted_yield",
                title: "Accepted Yield",
                type: "percentage",
                sortable: true,
                width: "120px",
                align: "left",
              },
              {
                key: "LOTS_WITH_ABNORMAL_YIELD.yield_loss_thres",
                title: "Yield Loss Threshold",
                type: "percentage",
                sortable: true,
                width: "120px",
                align: "left",
              },
              {
                key: "LOTS_WITH_ABNORMAL_YIELD.actual_yield",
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
                borderColor: "hsl(var(--border))",
              },
            },
          },
          data: [
            {
              source: "cube",
              cubeQuery: {
                measures: ["LOTS_WITH_ABNORMAL_YIELD.yield_deviation"],
                dimensions: [
                  "LOTS_WITH_ABNORMAL_YIELD.lot_number",
                  "LOTS_WITH_ABNORMAL_YIELD.process_stage",
                  "LOTS_WITH_ABNORMAL_YIELD.mf_unit",
                  "LOTS_WITH_ABNORMAL_YIELD.sku",
                  "LOTS_WITH_ABNORMAL_YIELD.customer_po",
                  "LOTS_WITH_ABNORMAL_YIELD.accepted_yield",
                  "LOTS_WITH_ABNORMAL_YIELD.yield_loss_thres",
                  "LOTS_WITH_ABNORMAL_YIELD.actual_yield",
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
        position: { x: 0, y: 14, width: 12, height: 4 },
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
            titleIcon: "Package", // Icon to display beside the title
            subtitle: "Real-time metrics for Lot: {{lotNumber}}",
            lotNumber: "5P2-464",
            borderColor: "hsl(var(--border))", // Very thin border color matching number charts
            filters: [
              {
                label: "SKU",
                value: "",
                onChange: (value: string) => {},
                options: [],
                data: [
                  {
                    source: "cube",
                    cubeQuery: {
                      measures: ["SOAKING.total_records"],
                      dimensions: ["SOAKING.sku"],
                      filters: [],
                      timeDimensions: [],
                      order: {
                        "SOAKING.total_records": "desc",
                      },
                      limit: 5000,
                      dataElement: "SOAKING.sku",
                    },
                  },
                ],
              },
              {
                label: "Customer PO",
                value: "",
                onChange: (value: string) => {},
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
                onChange: (value: string) => {},
                // dependsOn: {
                //   filterLabel: "Customer PO",
                //   applyAsFilter: true, // Apply Customer PO value as a filter in Lot Number query
                // },
                options: [],
                data: [
                  {
                    source: "cube",
                    cubeQuery: {
                      dimensions: ["GRADING.lot_name"],
                      filters: [],
                      order: {
                        "GRADING.total_records": "desc",
                      },
                      timeDimensions: [],
                      measures: ["GRADING.total_records"],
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
                    borderColor: "#3637FF",
                    backgroundColor: "#E8E9FF", // Light purple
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
                        {
                          member: "GRADING.product_sku",
                          operator: "contains",
                          values: ["{{sku}}"],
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
                    borderColor: "#1984FF",
                    backgroundColor: "#E6F2FF", // Light blue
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
                        {
                          member: "GRADING.product_sku",
                          operator: "contains",
                          values: ["{{sku}}"],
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
                    borderColor: "#1CDBC7",
                    backgroundColor: "#E6FFFD", // Light green
                  },
                },
                // Label overrides for measure names
                labelOverrides: {
                  "GRADING.total_grading_weight": "Total Grading Weight",
                  "INDENT_GRN.avg_grading_yield": "Average Grading Yield",
                },
                // Unit overrides for measure values
                unitOverrides: {
                  "GRADING.total_grading_weight": "kg",
                  "INDENT_GRN.avg_grading_yield": "%",
                },
                data: [
                  {
                    source: "cube",
                    cubeQuery: {
                      limit: 5000,
                      measures: [
                        "GRADING.total_grading_weight",
                        "INDENT_GRN.avg_grading_yield",
                      ],
                      dimensions: [],
                      timeDimensions: [],
                      filters: [
                        {
                          member: "GRADING.lot_name",
                          operator: "contains",
                          values: ["{{lotNumber}}"],
                        },
                        {
                          member: "GRADING.sale_order",
                          operator: "contains",
                          values: ["{{customerPO}}"],
                        },
                        {
                          member: "GRADING.product_sku",
                          operator: "contains",
                          values: ["{{sku}}"],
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
                    borderColor: "#FF617D",
                    backgroundColor: "#FFE6EB", // Light pink
                  },
                },
                // Label overrides for measure names
                labelOverrides: {
                  "SOAKING.total_soaking_weight": "Total Soaking Weight",
                  "GRADING.avg_soaking_yield": "Average Soaking Yield",
                },
                // Unit overrides for measure values
                unitOverrides: {
                  "SOAKING.total_soaking_weight": "kg",
                  "GRADING.avg_soaking_yield": "%",
                },
                data: [
                  {
                    source: "cube",
                    cubeQuery: {
                      limit: 5000,
                      measures: [
                        "SOAKING.total_soaking_weight",
                        "GRADING.avg_soaking_yield",
                      ],
                      dimensions: [],
                      timeDimensions: [],
                      filters: [
                        {
                          member: "SOAKING.lot_number",
                          operator: "contains",
                          values: ["{{lotNumber}}"],
                        },
                        {
                          member: "SOAKING.soaking_sale_orders",
                          operator: "contains",
                          values: ["{{customerPO}}"],
                        },
                        {
                          member: "SOAKING.sku",
                          operator: "contains",
                          values: ["{{sku}}"],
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
                    borderColor: "#3637FF",
                    backgroundColor: "#E8E9FF", // Light purple
                  },
                },
                // Label overrides for measure names
                labelOverrides: {
                  "COOKING.avg_cooking_temp": "Average Cooking Temperature",
                  "COOKING.avg_chilling_temp": "Average Chilling Temperature",
                },
                // Unit overrides for measure values
                unitOverrides: {
                  "COOKING.avg_cooking_temp": "°C",
                  "COOKING.avg_chilling_temp": "°C",
                },
                data: [
                  {
                    source: "cube",
                    cubeQuery: {
                      limit: 5000,
                      measures: [
                        "COOKING.avg_cooking_temp",
                        "COOKING.avg_chilling_temp",
                      ],
                      dimensions: [],
                      timeDimensions: [],
                      filters: [
                        {
                          member: "COOKING.lot_number",
                          operator: "contains",
                          values: ["{{lotNumber}}"],
                        },
                        {
                          member: "COOKING.sale_order",
                          operator: "contains",
                          values: ["{{customerPO}}"],
                        },
                        {
                          member: "COOKING.sku",
                          operator: "contains",
                          values: ["{{sku}}"],
                        },
                      ],
                    },
                  },
                ],
              },
              {
                id: "packing-pouch",
                title: "Packing & Pouches",
                metadata: {
                  stage: "packing-pouch",
                  cardStyle: {
                    borderColor: "#3637FF",
                    backgroundColor: "#E8E9FF", // Light purple
                  },
                },
                // Label overrides for measure names
                labelOverrides: {
                  "PACKING_YIELD.total_packing_weight": "Total Packing Weight",
                  "PACKING_YIELD.avg_packing_yield": "Average Packing Yield",
                },
                // Unit overrides for measure values
                unitOverrides: {
                  "PACKING_YIELD.total_packing_weight": "kg",
                  "PACKING_YIELD.avg_packing_yield": "%",
                },
                data: [
                  {
                    source: "cube",
                    cubeQuery: {
                      limit: 5000,
                      measures: [
                        "PACKING_YIELD.total_packing_weight",
                        "PACKING_YIELD.avg_packing_yield",
                      ],
                      dimensions: [],
                      timeDimensions: [],
                      filters: [
                        {
                          member: "PACKING_YIELD.lot_number",
                          operator: "contains",
                          values: ["{{lotNumber}}"],
                        },
                        {
                          member: "PACKING_YIELD.pack_sale_order",
                          operator: "contains",
                          values: ["{{customerPO}}"],
                        },
                        {
                          member: "PACKING_YIELD.sku",
                          operator: "contains",
                          values: ["{{sku}}"],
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
                source: "cube",
                cubeQuery: {
                  measures: [],
                  dimensions: [
                    "ANOMALY_NUMBER.title",
                    "ANOMALY_NUMBER.status",
                    "ANOMALY_NUMBER.anomaly_type",
                    "ANOMALY_NUMBER.anomaly_root_cause",
                    "ANOMALY_NUMBER.lot_number",
                    "ANOMALY_NUMBER.customer_po",
                    "ANOMALY_NUMBER.anomaly_severity",
                    "ANOMALY_NUMBER.process_stage",
                    "ANOMALY_NUMBER.message",
                    "ANOMALY_NUMBER.sku",
                  ],
                  filters: [
                    {
                      member: "ANOMALY_NUMBER.lot_number",
                      operator: "contains",
                      values: ["{{lotNumber}}"],
                    },
                    {
                      member: "ANOMALY_NUMBER.customer_po",
                      operator: "contains",
                      values: ["{{customerPO}}"],
                    },
                    {
                      member: "ANOMALY_NUMBER.sku",
                      operator: "contains",
                      values: ["{{sku}}"],
                    },
                  ],
                  timeDimensions: [],
                  order: {},
                  limit: 5000,
                },
              },
            },
          },
        },
        position: { x: 0, y: 1.75, width: 12, height: 2.65 },
        isResizable: true,
        isDraggable: true,
        isEditable: true,
      },
      {
        id: "chart-farmer-performance-rankings",
        type: "data-table",
        title: "Farmer Performance Rankings",
        description:
          "Comprehensive ranking of farmers based on performance metrics",
        config: {
          hideTitle: false,
          appearance: {
            style: "seamless",
            borderStyle: "curved",
          },
          dataTableConfig: {
            title: "Farmer Performance Rankings",
            subtitle:
              "24-month moving average rankings using TOPSIS methodology",
            titleIcon: {
              name: "trophy",
              size: 20,
            },
            columns: [
              {
                key: "farmer",
                title: "Farmer",
                type: "text",
                sortable: true,
                filterable: true,
                multiSelect: true,
                width: "220px",
                filterQuery: {
                  source: "cube",
                  cubeQuery: {
                    measures: ["FARMER_RANK.total_records"],
                    dimensions: ["FARMER_RANK.farmer"],
                    filters: [
                      {
                        member: "FARMER_RANK.moving_average",
                        operator: "equals",
                        values: ["24 MONTH"],
                      },
                      {
                        member: "FARMER_RANK.metric",
                        operator: "equals",
                        values: ["topsis"],
                      },
                    ],
                    timeDimensions: [],
                    order: { "FARMER_RANK.farmer": "asc" },
                    limit: 1000,
                  },
                },
              },
              {
                key: "rank",
                title: "Rank",
                type: "rank",
                sortable: true,
                filterable: true,
                multiSelect: true,
                width: "120px",
                filterQuery: {
                  source: "cube",
                  cubeQuery: {
                    measures: ["FARMER_RANK.total_records"],
                    dimensions: ["FARMER_RANK.rank"],
                    filters: [
                      {
                        member: "FARMER_RANK.moving_average",
                        operator: "equals",
                        values: ["24 MONTH"],
                      },
                      {
                        member: "FARMER_RANK.metric",
                        operator: "equals",
                        values: ["topsis"],
                      },
                    ],
                    timeDimensions: [],
                    order: { "FARMER_RANK.rank": "asc" },
                    limit: 1000,
                  },
                },
              },
              {
                key: "service_period_in_months",
                title: "Service Period (Months)",
                type: "number",
                sortable: true,
                filterable: true,
                multiSelect: true,
                width: "180px",
                filterQuery: {
                  source: "cube",
                  cubeQuery: {
                    measures: ["FARMER_RANK.total_records"],
                    dimensions: ["FARMER_RANK.service_period_in_months"],
                    filters: [],
                    timeDimensions: [],
                    order: {
                      "FARMER_RANK.service_period_in_months": "desc",
                    },
                    limit: 5000,
                    dataElement: "FARMER_RANK.service_period_in_months",
                  },
                },
              },
              {
                key: "avg_time_to_grn_in_hrs",
                title: "Avg Time to GRN (hrs)",
                type: "number",
                sortable: true,
                filterable: true,
                multiSelect: true,
                width: "160px",
                filterQuery: {
                  source: "cube",
                  cubeQuery: {
                    measures: ["FARMER_RANK.total_records"],
                    dimensions: ["FARMER_RANK.avg_time_to_grn_in_hrs"],
                    filters: [],
                    timeDimensions: [],
                    order: {
                      "FARMER_RANK.avg_time_to_grn_in_hrs": "desc",
                    },
                    limit: 5000,
                    dataElement: "FARMER_RANK.avg_time_to_grn_in_hrs",
                  },
                },
              },
              {
                key: "avg_grading_yield_percentage",
                title: "Avg Grading Yield (%)",
                type: "percentage",
                sortable: true,
                filterable: true,
                multiSelect: true,
                width: "160px",
                filterQuery: {
                  source: "cube",
                  cubeQuery: {
                    measures: ["FARMER_RANK.total_records"],
                    dimensions: ["FARMER_RANK.avg_grading_yield_percentage"],
                    filters: [],
                    timeDimensions: [],
                    order: {
                      "FARMER_RANK.avg_grading_yield_percentage": "desc",
                    },
                    limit: 5000,
                    dataElement: "FARMER_RANK.avg_grading_yield_percentage",
                  },
                },
              },
              {
                key: "total_actual_quantity_in_kg",
                title: "Total Quantity (kg)",
                type: "number",
                sortable: true,
                filterable: true,
                multiSelect: true,
                width: "150px",
                filterQuery: {
                  source: "cube",
                  cubeQuery: {
                    measures: ["FARMER_RANK.total_records"],
                    dimensions: ["FARMER_RANK.total_actual_quantity_in_kg"],
                    filters: [],
                    timeDimensions: [],
                    order: {
                      "FARMER_RANK.total_actual_quantity_in_kg": "desc",
                    },
                    limit: 5000,
                    dataElement: "FARMER_RANK.total_actual_quantity_in_kg",
                  },
                },
              },
              {
                key: "indent_count",
                title: "Indent Count",
                type: "number",
                sortable: true,
                filterable: true,
                multiSelect: true,
                width: "120px",
                filterQuery: {
                  source: "cube",
                  cubeQuery: {
                    measures: ["FARMER_RANK.total_records"],
                    dimensions: ["FARMER_RANK.indent_count"],
                    filters: [],
                    timeDimensions: [],
                    order: {
                      "FARMER_RANK.indent_count": "desc",
                    },
                    limit: 5000,
                    dataElement: "FARMER_RANK.indent_count",
                  },
                },
              },
              {
                key: "avg_abs_count_variance_indent_grn_per_kg",
                title: "Avg Count Variance Indent-GRN (per kg)",
                type: "number",
                sortable: true,
                filterable: true,
                multiSelect: true,
                width: "220px",
                filterQuery: {
                  source: "cube",
                  cubeQuery: {
                    measures: ["FARMER_RANK.total_records"],
                    dimensions: [
                      "FARMER_RANK.avg_abs_count_variance_indent_grn_per_kg",
                    ],
                    filters: [],
                    timeDimensions: [],
                    order: {
                      "FARMER_RANK.avg_abs_count_variance_indent_grn_per_kg":
                        "desc",
                    },
                    limit: 5000,
                    dataElement:
                      "FARMER_RANK.avg_abs_count_variance_indent_grn_per_kg",
                  },
                },
              },
              {
                key: "avg_count_variance_grn_grading_per_kg",
                title: "Avg Count Variance GRN-Grading (per kg)",
                type: "number",
                sortable: true,
                filterable: true,
                multiSelect: true,
                width: "220px",
                filterQuery: {
                  source: "cube",
                  cubeQuery: {
                    measures: ["FARMER_RANK.total_records"],
                    dimensions: [
                      "FARMER_RANK.avg_count_variance_grn_grading_per_kg",
                    ],
                    filters: [],
                    timeDimensions: [],
                    order: {
                      "FARMER_RANK.avg_count_variance_grn_grading_per_kg":
                        "desc",
                    },
                    limit: 5000,
                    dataElement:
                      "FARMER_RANK.avg_count_variance_grn_grading_per_kg",
                  },
                },
              },
              {
                key: "score",
                title: "Score",
                type: "number",
                sortable: true,
                filterable: true,
                multiSelect: true,
                width: "100px",
                filterQuery: {
                  source: "cube",
                  cubeQuery: {
                    measures: ["FARMER_RANK.total_records"],
                    dimensions: ["FARMER_RANK.score"],
                    filters: [],
                    timeDimensions: [],
                    order: {
                      "FARMER_RANK.score": "desc",
                    },
                    limit: 5000,
                    dataElement: "FARMER_RANK.score",
                  },
                },
              },
            ],
            data: [], // Empty initially, will be populated by Cube query
            sortable: true,
            filterable: true,
            pagination: {
              enabled: true,
              pageSize: 10,
              pageSizeOptions: [5, 10, 25, 50],
            },
            emptyMessage: "No farmer performance data found",
          },
          // Add data source configuration at widget level for Cube queries
          data: [
            {
              source: "cube",
              cubeQuery: {
                measures: [], // Add a measure for Cube query execution
                dimensions: [
                  "FARMER_RANK.farmer",
                  "FARMER_RANK.service_period_in_months",
                  "FARMER_RANK.avg_time_to_grn_in_hrs",
                  "FARMER_RANK.avg_grading_yield_percentage",
                  "FARMER_RANK.total_actual_quantity_in_kg",
                  "FARMER_RANK.indent_count",
                  "FARMER_RANK.avg_abs_count_variance_indent_grn_per_kg",
                  "FARMER_RANK.avg_count_variance_grn_grading_per_kg",
                  "FARMER_RANK.metric",
                  "FARMER_RANK.score",
                  "FARMER_RANK.moving_average",
                  "FARMER_RANK.rank",
                  "FARMER_RANK.created_at",
                  "FARMER_RANK.updated_at",
                ],
                order: { "FARMER_RANK.rank": "asc" },
                timeDimensions: [], // No time dimensions for this query
                filters: [
                  {
                    member: "FARMER_RANK.moving_average",
                    operator: "equals",
                    values: ["24 MONTH"],
                  },
                  {
                    member: "FARMER_RANK.metric",
                    operator: "equals",
                    values: ["topsis"],
                  },
                ],
                limit: 5000,
              },
            },
          ],
        },
        position: { x: 0, y: 4, width: 12, height: 5.2 },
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
