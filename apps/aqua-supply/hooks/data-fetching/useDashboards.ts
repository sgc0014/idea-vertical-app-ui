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
    | "po-assignment"
    | "forecasting-table";
  title: string;
  description?: string;
  config: {
    // Common config
    hideTitle?: boolean;
    appearance?: {
      style: "seamless" | "bordered" | "shadowed";
      borderStyle: "curved" | "rounded" | "square";
    };
    globalFilterInsensitive?: boolean; // If true, this chart will not adhere to global filters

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
          | "rank";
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
            dateFilter?: string;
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

    // Forecasting Table specific
    forecastingTableConfig?: {
      title?: string;
      subtitle?: string;
      titleIcon?: {
        name: string;
        color?: string;
        size?: number;
      };
      // Main columns (sticky left side)
      mainColumns: Array<{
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
      // Month columns (horizontally scrollable right side)
      monthColumns: Array<{
        month: string;
        year: number;
        subColumns: Array<{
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
      }>;
      // Data for the table
      data: Array<{
        mainData: Record<string, any>;
        monthData: Record<string, any>;
        isExpanded?: boolean;
        expandedData?: Array<Record<string, any>>;
        expandedQuery?: {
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
          };
          apiEndpoint?: string;
          staticData?: any;
        };
      }>;
      expandable?: boolean;
      sortable?: boolean;
      filterable?: boolean;
      emptyMessage?: string;
      exportConfig?: {
        enabled: boolean;
        buttonText?: string;
        buttonIcon?: string;
        apiEndpoint?: string;
        method?: "GET" | "POST";
        headers?: Record<string, string>;
        requestBody?: Record<string, any>;
        filename?: string;
        fileFormat?: "csv" | "xlsx" | "pdf";
      };
      copyConfig?: {
        enabled: boolean;
        buttonText?: string;
        buttonIcon?: string;
        includeHeaders?: boolean;
        format?: "csv" | "tsv";
      };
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

    // Data source configuration
    data?: Array<{
      source: "cube" | "api" | "static";
      dateFilter?: string; // Optional field name to apply global time filter (e.g., "CUBE.date_field")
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
        dateFilter?: string; // Optional field name to apply global time filter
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
  // Global filters configuration for the entire dashboard
  globalFilters?: FilterConfig[];
  // Master switch to enable/disable auto-refresh (defaults to false)
  enableAutoRefresh?: boolean;
  // Refresh interval in milliseconds (only used if enableAutoRefresh is true)
  refreshInterval?: number | null;
  // Role-based filtering configuration
  roleBasedFilteringEnabled?: boolean;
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
    id: 19,
    name: "Production Dashboard",
    globalFilters: [
      {
        label: "Unit",
        value: "All",
        data: [
          {
            source: "cube",
            cubeQuery: {
              measures: [],
              dimensions: ["UNIT_CODES.unit_name"],
              filters: [
                {
                  values: ["Unit"],
                  member: "UNIT_CODES.unit_name",
                  operator: "contains",
                },
              ],
              timeDimensions: [],
              order: { "UNIT_CODES.unit_name": "asc" },
              limit: 100,
              dataElement: "UNIT_CODES.unit_name",
            },
          },
        ],
      },
    ],
    items: [
      {
        id: "chart-1753948142232325",
        type: "number",
        title: "Pending GRN",
        description: "Lots in GRN for over 24 hours",
        config: {
          hideTitle: false,
          appearance: {
            style: "seamless",
            borderStyle: "curved",
          },
          numberConfig: {
            title: "Pending GRN",
            subtitle: "Lots in GRN for over 24 hours",
            prefix: "",
            suffix: "",
            unit: "",
            decimalPlaces: 0,
            showTrend: false,
            size: "md",
            alignment: "left",
            color: "#1984FF",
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
              color: "#1984FF",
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
            title: "Pending GRN Details",
            description: "Detailed view of lots in GRN for over 24 hours",
            chartType: "data-table",
            config: {
              dataTableConfig: {
                title: "Pending GRN Details",
                subtitle: "Detailed view of lots in GRN for over 24 hours",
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
                        order: {
                          "OPEN_GRN_STATUS.plant_lot_number": "asc",
                        },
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
                        order: {
                          "OPEN_GRN_STATUS.grn_count": "asc",
                        },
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
                        order: {
                          "OPEN_GRN_STATUS.grn_quantity": "asc",
                        },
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
                        order: {
                          "OPEN_GRN_STATUS.grn_date": "asc",
                        },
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
                        order: {
                          "OPEN_GRN_STATUS.product_name": "asc",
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
                  filters: [
                    {
                      member: "OPEN_GRN_STATUS.grn_date",
                      operator: "inDateRange",
                      values: ["{{globalTimePeriod}}"],
                    },
                  ],
                  order: {
                    "OPEN_GRN_STATUS.grn_date": "desc",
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
                filters: [
                  {
                    member: "OPEN_GRN_STATUS.grn_date",
                    operator: "inDateRange",
                    values: ["{{globalTimePeriod}}"],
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
        position: {
          x: 0,
          y: 0,
          width: 2.4,
          height: 1.04,
        },
        isResizable: true,
        isDraggable: true,
        isEditable: true,
      },
      {
        id: "chart-1753948142232322",
        type: "number",
        title: "Ungraded GRN",
        description: "Lots in GRN not Graded yet",
        config: {
          hideTitle: false,
          appearance: {
            style: "seamless",
            borderStyle: "curved",
          },
          numberConfig: {
            title: "Ungraded GRN",
            subtitle: "Lots in GRN not Graded yet",
            prefix: "",
            suffix: "",
            unit: "",
            decimalPlaces: 0,
            showTrend: false,
            size: "md",
            alignment: "left",
            color: "#1984FF",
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
              color: "#1984FF",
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
            title: "Ungraded GRN Details",
            description: "Detailed view of Lots in GRN not Graded yet",
            chartType: "data-table",
            config: {
              dataTableConfig: {
                title: "Ungraded GRN Details",
                subtitle: "Detailed view of Lots in GRN not Graded yet",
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
                        measures: ["GRN_NOT_GRADED.total_records"],
                        dimensions: ["GRN_NOT_GRADED.plant_lot_number"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "GRN_NOT_GRADED.plant_lot_number": "asc",
                        },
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
                        measures: ["GRN_NOT_GRADED.total_records"],
                        dimensions: ["GRN_NOT_GRADED.grn_count"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "GRN_NOT_GRADED.grn_count": "asc",
                        },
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
                        measures: ["GRN_NOT_GRADED.total_records"],
                        dimensions: ["GRN_NOT_GRADED.grn_quantity"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "GRN_NOT_GRADED.grn_quantity": "asc",
                        },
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
                        measures: ["GRN_NOT_GRADED.total_records"],
                        dimensions: ["GRN_NOT_GRADED.grn_date"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "GRN_NOT_GRADED.grn_date": "asc",
                        },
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
                        measures: ["GRN_NOT_GRADED.total_records"],
                        dimensions: ["GRN_NOT_GRADED.product_name"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "GRN_NOT_GRADED.product_name": "asc",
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
                emptyMessage: "No open GRN data found",
              },
            },
            data: [
              {
                source: "cube",
                cubeQuery: {
                  measures: ["GRN_NOT_GRADED.total_records"],
                  dimensions: [
                    "GRN_NOT_GRADED.plant_lot_number",
                    "GRN_NOT_GRADED.grn_count",
                    "GRN_NOT_GRADED.grn_quantity",
                    "GRN_NOT_GRADED.product_name",
                    "GRN_NOT_GRADED.grn_date",
                  ],
                  filters: [
                    {
                      member: "GRN_NOT_GRADED.grn_date",
                      operator: "inDateRange",
                      values: ["{{globalTimePeriod}}"],
                    },
                  ],
                  order: {
                    "GRN_NOT_GRADED.grn_date": "desc",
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
                measures: ["GRN_NOT_GRADED.total_records"],
                dimensions: [],
                filters: [
                  {
                    member: "GRN_NOT_GRADED.grn_date",
                    operator: "inDateRange",
                    values: ["{{globalTimePeriod}}"],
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
        position: {
          x: 2.4,
          y: 0,
          width: 2.4,
          height: 1.04,
        },
        isResizable: true,
        isDraggable: true,
        isEditable: true,
      },
      {
        id: "chart-1753948142523",
        type: "number",
        title: "SKUs without assigned PO",
        description: "Number of SKUs with Lots but Missing PO",
        config: {
          hideTitle: false,
          appearance: {
            style: "seamless",
            borderStyle: "curved",
          },
          numberConfig: {
            title: "SKUs without assigned PO",
            subtitle: "Number of SKUs with Lots but Missing PO",
            prefix: "",
            suffix: "",
            unit: " SKUs",
            decimalPlaces: 0,
            showTrend: false,
            size: "md",
            alignment: "left",
            color: "#1CDBC7",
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
              color: "#1CDBC7",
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
            title: "SKUs without assigned PO Details",
            description:
              "Detailed view of Number of SKUs with Lots but Missing PO",
            chartType: "data-table",
            config: {
              dataTableConfig: {
                title: "SKUs without assigned PO Details",
                subtitle:
                  "Detailed view of Number of SKUs with Lots but Missing PO",
                columns: [
                  {
                    key: "product_sku",
                    title: "Product SKU",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "150px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["SKU_WITHOUT_ASSIGNED_PO.total_records"],
                        dimensions: ["SKU_WITHOUT_ASSIGNED_PO.product_sku"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "SKU_WITHOUT_ASSIGNED_PO.lot_name": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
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
                        measures: ["SKU_WITHOUT_ASSIGNED_PO.total_records"],
                        dimensions: ["SKU_WITHOUT_ASSIGNED_PO.lot_name"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "SKU_WITHOUT_ASSIGNED_PO.lot_name": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "unit_name",
                    title: "Unit Name",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "150px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["SKU_WITHOUT_ASSIGNED_PO.total_records"],
                        dimensions: ["SKU_WITHOUT_ASSIGNED_PO.unit_name"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "SKU_WITHOUT_ASSIGNED_PO.unit_name": "asc",
                        },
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
                    expandable: true,
                    maxLength: 25,
                    expandButtonSize: "sm",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["SKU_WITHOUT_ASSIGNED_PO.total_records"],
                        dimensions: ["SKU_WITHOUT_ASSIGNED_PO.sale_orders"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "SKU_WITHOUT_ASSIGNED_PO.sale_orders": "asc",
                        },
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
                        measures: ["SKU_WITHOUT_ASSIGNED_PO.total_records"],
                        dimensions: ["SKU_WITHOUT_ASSIGNED_PO.grading_count"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "SKU_WITHOUT_ASSIGNED_PO.grading_count": "asc",
                        },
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
                        measures: ["SKU_WITHOUT_ASSIGNED_PO.total_records"],
                        dimensions: ["SKU_WITHOUT_ASSIGNED_PO.status"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "SKU_WITHOUT_ASSIGNED_PO.status": "asc",
                        },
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
                        measures: ["SKU_WITHOUT_ASSIGNED_PO.total_records"],
                        dimensions: [
                          "SKU_WITHOUT_ASSIGNED_PO.last_reading_date",
                        ],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "SKU_WITHOUT_ASSIGNED_PO.last_reading_date": "asc",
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
                        measures: ["SKU_WITHOUT_ASSIGNED_PO.total_records"],
                        dimensions: ["SKU_WITHOUT_ASSIGNED_PO.total_weight"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "SKU_WITHOUT_ASSIGNED_PO.total_weight": "asc",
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
                  measures: ["SKU_WITHOUT_ASSIGNED_PO.total_records"],
                  dimensions: [
                    "SKU_WITHOUT_ASSIGNED_PO.product_sku",
                    "SKU_WITHOUT_ASSIGNED_PO.lot_name",
                    "SKU_WITHOUT_ASSIGNED_PO.unit_name",
                    "SKU_WITHOUT_ASSIGNED_PO.grading_count",
                    "SKU_WITHOUT_ASSIGNED_PO.status",
                    "SKU_WITHOUT_ASSIGNED_PO.last_reading_date",
                    "SKU_WITHOUT_ASSIGNED_PO.total_weight",
                    "SKU_WITHOUT_ASSIGNED_PO.sale_orders",
                  ],
                  filters: [
                    {
                      member: "SKU_WITHOUT_ASSIGNED_PO.last_reading_date",
                      operator: "inDateRange",
                      values: ["{{globalTimePeriod}}"],
                    },
                  ],
                  order: {
                    "SKU_WITHOUT_ASSIGNED_PO.total_weight": "desc",
                  },
                  timeDimensions: [
                    {
                      dimension: "SKU_WITHOUT_ASSIGNED_PO.last_reading_date",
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
                measures: ["SKU_WITHOUT_ASSIGNED_PO.distinct_product_skus"],
                dimensions: [],
                filters: [
                  {
                    member: "SKU_WITHOUT_ASSIGNED_PO.last_reading_date",
                    operator: "inDateRange",
                    values: ["{{globalTimePeriod}}"],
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
        position: {
          x: 4.8,
          y: 0,
          width: 2.4,
          height: 1.04,
        },
        isResizable: true,
        isDraggable: true,
        isEditable: true,
      },
      {
        id: "chart-1753948142599",
        type: "number",
        title: "Total Lots graded",
        description: "Number of lots graded",
        config: {
          hideTitle: false,
          appearance: {
            style: "seamless",
            borderStyle: "curved",
          },
          numberConfig: {
            title: "Total Lots graded",
            subtitle: "Number of lots graded",
            prefix: "",
            suffix: "",
            unit: " lots",
            decimalPlaces: 0,
            showTrend: false,
            size: "md",
            alignment: "left",
            color: "#1CDBC7",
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
              color: "#1CDBC7",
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
            title: "Total Lots graded",
            description: "Detailed view of Number of lots graded",
            chartType: "data-table",
            config: {
              dataTableConfig: {
                title: "Total Lots graded",
                subtitle: "Detailed view of Number of lots graded",
                columns: [
                  {
                    key: "product_sku",
                    title: "Product SKU",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "150px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["LOTS_GRADED.total_records"],
                        dimensions: ["LOTS_GRADED.product_sku"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "LOTS_GRADED.lot_name": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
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
                        measures: ["LOTS_GRADED.total_records"],
                        dimensions: ["LOTS_GRADED.lot_name"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "LOTS_GRADED.lot_name": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "unit_name",
                    title: "Unit Name",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "150px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["LOTS_GRADED.total_records"],
                        dimensions: ["LOTS_GRADED.unit_name"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "LOTS_GRADED.unit_name": "asc",
                        },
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
                    expandable: true,
                    maxLength: 25,
                    expandButtonSize: "sm",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["LOTS_GRADED.total_records"],
                        dimensions: ["LOTS_GRADED.sale_orders"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "LOTS_GRADED.sale_orders": "asc",
                        },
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
                        measures: ["LOTS_GRADED.total_records"],
                        dimensions: ["LOTS_GRADED.grading_count"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "LOTS_GRADED.grading_count": "asc",
                        },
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
                        measures: ["LOTS_GRADED.total_records"],
                        dimensions: ["LOTS_GRADED.status"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "LOTS_GRADED.status": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "created_at",
                    title: "Created Date",
                    type: "date",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "150px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["LOTS_GRADED.total_records"],
                        dimensions: ["LOTS_GRADED.created_at"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "LOTS_GRADED.created_at": "asc",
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
                        measures: ["LOTS_GRADED.total_records"],
                        dimensions: ["LOTS_GRADED.total_weight"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "LOTS_GRADED.total_weight": "asc",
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
                  measures: ["LOTS_GRADED.total_records"],
                  dimensions: [
                    "LOTS_GRADED.product_sku",
                    "LOTS_GRADED.lot_name",
                    "LOTS_GRADED.unit_name",
                    "LOTS_GRADED.grading_count",
                    "LOTS_GRADED.status",
                    "LOTS_GRADED.created_at",
                    "LOTS_GRADED.total_weight",
                    "LOTS_GRADED.sale_orders",
                  ],
                  filters: [
                    {
                      member: "LOTS_GRADED.created_at",
                      operator: "inDateRange",
                      values: ["{{globalTimePeriod}}"],
                    },
                  ],
                  order: {
                    "LOTS_GRADED.total_weight": "desc",
                  },
                  timeDimensions: [
                    {
                      dimension: "LOTS_GRADED.created_at",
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
                measures: ["LOTS_GRADED.distinct_lots"],
                dimensions: [],
                filters: [
                  {
                    member: "LOTS_GRADED.created_at",
                    operator: "inDateRange",
                    values: ["{{globalTimePeriod}}"],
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
        position: {
          x: 7.2,
          y: 0,
          width: 2.4,
          height: 1.04,
        },
        isResizable: true,
        isDraggable: true,
        isEditable: true,
      },
      {
        id: "chart-1753948142533",
        type: "number",
        title: "Lots With Yield Deviation",
        description: "Number of lots with yield deviation",
        config: {
          hideTitle: false,
          appearance: {
            style: "seamless",
            borderStyle: "curved",
          },
          numberConfig: {
            title: "Lots With Yield Deviation",
            subtitle: "Number of lots with yield deviation",
            prefix: "",
            suffix: "",
            unit: " lots",
            decimalPlaces: 0,
            showTrend: false,
            size: "md",
            alignment: "left",
            color: "#1CDBC7",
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
              color: "#1CDBC7",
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
            title: "Lots With Yield Deviation",
            description:
              "Detailed view of number of lots graded with yield deviation",
            chartType: "data-table",
            config: {
              dataTableConfig: {
                title: "Total Lots graded With Yield Deviation",
                subtitle:
                  "Detailed view of number of lots graded with yield deviation",
                columns: [
                  {
                    key: "plant_lot_number",
                    title: "Lot Name",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "150px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["LOTS_GRADED_DEVIATED.total_records"],
                        dimensions: ["LOTS_GRADED_DEVIATED.plant_lot_number"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "LOTS_GRADED_DEVIATED.plant_lot_number": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "unit_name",
                    title: "Unit Name",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "150px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["LOTS_GRADED_DEVIATED.total_records"],
                        dimensions: ["LOTS_GRADED_DEVIATED.unit_name"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "LOTS_GRADED_DEVIATED.unit_name": "asc",
                        },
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
                    expandable: true,
                    maxLength: 25,
                    expandButtonSize: "sm",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["LOTS_GRADED_DEVIATED.total_records"],
                        dimensions: ["LOTS_GRADED_DEVIATED.sale_orders"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "LOTS_GRADED_DEVIATED.sale_orders": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "grn_count",
                    title: "GRN Count",
                    type: "number",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "120px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["LOTS_GRADED_DEVIATED.total_records"],
                        dimensions: ["LOTS_GRADED_DEVIATED.grn_count"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "LOTS_GRADED_DEVIATED.grn_count": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "grn_created_at",
                    title: "GRN Created Date",
                    type: "date",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "150px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["LOTS_GRADED_DEVIATED.total_records"],
                        dimensions: ["LOTS_GRADED_DEVIATED.grn_created_at"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "LOTS_GRADED_DEVIATED.grn_created_at": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "hl_weight",
                    title: "HL Weight",
                    type: "number",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "120px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["LOTS_GRADED_DEVIATED.total_records"],
                        dimensions: ["LOTS_GRADED_DEVIATED.hl_weight"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "LOTS_GRADED_DEVIATED.hl_weight": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "grading_yield",
                    title: "Grading Yield",
                    type: "number",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "120px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["LOTS_GRADED_DEVIATED.total_records"],
                        dimensions: ["LOTS_GRADED_DEVIATED.grading_yield"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "LOTS_GRADED_DEVIATED.grading_yield": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "yield_loss_threshold",
                    title: "Yield Loss Threshold",
                    type: "number",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "120px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["LOTS_GRADED_DEVIATED.total_records"],
                        dimensions: [
                          "LOTS_GRADED_DEVIATED.yield_loss_threshold",
                        ],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "LOTS_GRADED_DEVIATED.yield_loss_threshold": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "accepted_yield",
                    title: "Accepted Yield",
                    type: "number",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "120px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["LOTS_GRADED_DEVIATED.total_records"],
                        dimensions: ["LOTS_GRADED_DEVIATED.accepted_yield"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "LOTS_GRADED_DEVIATED.accepted_yield": "asc",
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
                emptyMessage: "No active lot data found",
              },
            },
            data: [
              {
                source: "cube",
                cubeQuery: {
                  measures: ["LOTS_GRADED_DEVIATED.total_records"],
                  dimensions: [
                    "LOTS_GRADED_DEVIATED.plant_lot_number",
                    "LOTS_GRADED_DEVIATED.unit_name",
                    "LOTS_GRADED_DEVIATED.grn_count",
                    "LOTS_GRADED_DEVIATED.grn_created_at",
                    "LOTS_GRADED_DEVIATED.hl_weight",
                    "LOTS_GRADED_DEVIATED.sale_orders",
                    "LOTS_GRADED_DEVIATED.grading_yield",
                    "LOTS_GRADED_DEVIATED.yield_loss_threshold",
                    "LOTS_GRADED_DEVIATED.accepted_yield",
                  ],
                  filters: [
                    {
                      member: "LOTS_GRADED_DEVIATED.threshold_status",
                      operator: "equals",
                      values: ["Rejected"],
                    },
                    {
                      member: "LOTS_GRADED_DEVIATED.grn_created_at",
                      operator: "inDateRange",
                      values: ["{{globalTimePeriod}}"],
                    },
                  ],
                  order: {
                    "LOTS_GRADED_DEVIATED.grn_created_at": "desc",
                  },
                  timeDimensions: [
                    {
                      dimension: "LOTS_GRADED_DEVIATED.grn_created_at",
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
                measures: ["LOTS_GRADED_DEVIATED.distinct_lots"],
                dimensions: [],
                filters: [
                  {
                    member: "LOTS_GRADED_DEVIATED.threshold_status",
                    operator: "equals",
                    values: ["Rejected"],
                  },
                  {
                    member: "LOTS_GRADED_DEVIATED.grn_created_at",
                    operator: "inDateRange",
                    values: ["{{globalTimePeriod}}"],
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
        position: {
          x: 10.2,
          y: 0,
          width: 2.4,
          height: 1.04,
        },
        isResizable: true,
        isDraggable: true,
        isEditable: true,
      },
      {
        id: "chart-1753948142565",
        type: "number",
        title: "Soaking Weight Open (RAW)",
        description: "Total Soaking Weight Not Closed",
        config: {
          hideTitle: false,
          appearance: {
            style: "seamless",
            borderStyle: "curved",
          },
          numberConfig: {
            title: "Soaking Weight Open (RAW)",
            subtitle: "Total Soaking Weight Not Closed",
            prefix: "",
            suffix: "",
            unit: " tonnes",
            decimalPlaces: 0,
            showTrend: false,
            size: "md",
            alignment: "left",
            color: "#1CDBC7",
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
              color: "#1CDBC7",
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
            title: "Soaking Weight Open (RAW)",
            description: "Detailed view of lots with Soaking Weight Not Closed",
            chartType: "data-table",
            config: {
              dataTableConfig: {
                title: "Soaking Weight Open (RAW)",
                subtitle:
                  "Detailed view of lots with Soaking Weight Not Closed",
                columns: [
                  {
                    key: "lot_number",
                    title: "Lot Name",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "150px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["SOAKING_INPROGRESS.total_records"],
                        dimensions: ["SOAKING_INPROGRESS.lot_number"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "LOTS_GRADED_DEVIATED.plant_lot_number": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "unit_name",
                    title: "Unit Name",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "150px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["SOAKING_INPROGRESS.total_records"],
                        dimensions: ["SOAKING_INPROGRESS.unit_name"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "LOTS_GRADED_DEVIATED.unit_name": "asc",
                        },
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
                    expandable: true,
                    maxLength: 25,
                    expandButtonSize: "sm",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["SOAKING_INPROGRESS.total_records"],
                        dimensions: ["SOAKING_INPROGRESS.sale_orders"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "SOAKING_INPROGRESS.sale_orders": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "soaking_cnt",
                    title: "Soaking Count",
                    type: "number",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "120px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["SOAKING_INPROGRESS.total_records"],
                        dimensions: ["SOAKING_INPROGRESS.soaking_cnt"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "SOAKING_INPROGRESS.soaking_cnt": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "created_at",
                    title: "Created Date",
                    type: "date",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "150px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["SOAKING_INPROGRESS.total_records"],
                        dimensions: ["SOAKING_INPROGRESS.created_at"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "SOAKING_INPROGRESS.created_at": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "sku",
                    title: "Product SKU",
                    type: "number",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "120px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["SOAKING_INPROGRESS.total_records"],
                        dimensions: ["SOAKING_INPROGRESS.sku"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "SOAKING_INPROGRESS.sku": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "tub_number",
                    title: "Tub Number",
                    type: "number",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "120px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["SOAKING_INPROGRESS.total_records"],
                        dimensions: ["SOAKING_INPROGRESS.tub_number"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "SOAKING_INPROGRESS.tub_number": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "soaking_weight",
                    title: "Soaking Weight",
                    type: "number",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "120px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["SOAKING_INPROGRESS.total_records"],
                        dimensions: ["SOAKING_INPROGRESS.soaking_weight"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "SOAKING_INPROGRESS.soaking_weight": "asc",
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
                emptyMessage: "No active lot data found",
              },
            },
            data: [
              {
                source: "cube",
                cubeQuery: {
                  measures: ["SOAKING_INPROGRESS.soaking_weight"],
                  dimensions: [
                    "SOAKING_INPROGRESS.lot_number",
                    "SOAKING_INPROGRESS.unit_name",
                    "SOAKING_INPROGRESS.soaking_cnt",
                    "SOAKING_INPROGRESS.sale_orders",
                    "SOAKING_INPROGRESS.created_at",
                    "SOAKING_INPROGRESS.sku",
                    "SOAKING_INPROGRESS.tub_number",
                  ],
                  filters: [
                    {
                      member: "SOAKING_INPROGRESS.process_type",
                      operator: "equals",
                      values: ["RAW"],
                    },
                    {
                      member: "SOAKING_INPROGRESS.created_at",
                      operator: "inDateRange",
                      values: ["{{globalTimePeriod}}"],
                    },
                  ],
                  order: {
                    "SOAKING_INPROGRESS.created_at": "desc",
                  },
                  timeDimensions: [
                    {
                      dimension: "SOAKING_INPROGRESS.created_at",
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
                measures: ["SOAKING_INPROGRESS.soaking_weight_in_tonnes"],
                dimensions: [],
                filters: [
                  {
                    member: "SOAKING_INPROGRESS.process_type",
                    operator: "equals",
                    values: ["RAW"],
                  },
                  {
                    member: "SOAKING_INPROGRESS.created_at",
                    operator: "inDateRange",
                    values: ["{{globalTimePeriod}}"],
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
        position: {
          x: 0,
          y: 0,
          width: 2.4,
          height: 1.04,
        },
        isResizable: true,
        isDraggable: true,
        isEditable: true,
      },
      {
        id: "chart-1753948142596",
        type: "number",
        title: "Soaking Weight Open (COOKING)",
        description: "Total Soaking Weight Not Closed",
        config: {
          hideTitle: false,
          appearance: {
            style: "seamless",
            borderStyle: "curved",
          },
          numberConfig: {
            title: "Soaking Weight Open (COOKING)",
            subtitle: "Total Soaking Weight Not Closed",
            prefix: "",
            suffix: "",
            unit: " tonnes",
            decimalPlaces: 0,
            showTrend: false,
            size: "md",
            alignment: "left",
            color: "#1CDBC7",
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
              color: "#1CDBC7",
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
            title: "Soaking Weight Open (COOKING)",
            description: "Detailed view of lots with Soaking Weight Not Closed",
            chartType: "data-table",
            config: {
              dataTableConfig: {
                title: "Soaking Weight Open (RAW)",
                subtitle:
                  "Detailed view of lots with Soaking Weight Not Closed",
                columns: [
                  {
                    key: "lot_number",
                    title: "Lot Name",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "150px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["SOAKING_INPROGRESS.total_records"],
                        dimensions: ["SOAKING_INPROGRESS.lot_number"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "LOTS_GRADED_DEVIATED.plant_lot_number": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "unit_name",
                    title: "Unit Name",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "150px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["SOAKING_INPROGRESS.total_records"],
                        dimensions: ["SOAKING_INPROGRESS.unit_name"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "LOTS_GRADED_DEVIATED.unit_name": "asc",
                        },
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
                    expandable: true,
                    maxLength: 25,
                    expandButtonSize: "sm",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["SOAKING_INPROGRESS.total_records"],
                        dimensions: ["SOAKING_INPROGRESS.sale_orders"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "SOAKING_INPROGRESS.sale_orders": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "soaking_cnt",
                    title: "Soaking Count",
                    type: "number",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "120px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["SOAKING_INPROGRESS.total_records"],
                        dimensions: ["SOAKING_INPROGRESS.soaking_cnt"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "SOAKING_INPROGRESS.soaking_cnt": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "created_at",
                    title: "Created Date",
                    type: "date",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "150px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["SOAKING_INPROGRESS.total_records"],
                        dimensions: ["SOAKING_INPROGRESS.created_at"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "SOAKING_INPROGRESS.created_at": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "sku",
                    title: "Product SKU",
                    type: "number",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "120px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["SOAKING_INPROGRESS.total_records"],
                        dimensions: ["SOAKING_INPROGRESS.sku"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "SOAKING_INPROGRESS.sku": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "tub_number",
                    title: "Tub Number",
                    type: "number",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "120px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["SOAKING_INPROGRESS.total_records"],
                        dimensions: ["SOAKING_INPROGRESS.tub_number"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "SOAKING_INPROGRESS.tub_number": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "soaking_weight",
                    title: "Soaking Weight",
                    type: "number",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "120px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["SOAKING_INPROGRESS.total_records"],
                        dimensions: ["SOAKING_INPROGRESS.soaking_weight"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "SOAKING_INPROGRESS.soaking_weight": "asc",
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
                emptyMessage: "No active lot data found",
              },
            },
            data: [
              {
                source: "cube",
                cubeQuery: {
                  measures: ["SOAKING_INPROGRESS.soaking_weight"],
                  dimensions: [
                    "SOAKING_INPROGRESS.lot_number",
                    "SOAKING_INPROGRESS.unit_name",
                    "SOAKING_INPROGRESS.soaking_cnt",
                    "SOAKING_INPROGRESS.sale_orders",
                    "SOAKING_INPROGRESS.created_at",
                    "SOAKING_INPROGRESS.sku",
                    "SOAKING_INPROGRESS.tub_number",
                  ],
                  filters: [
                    {
                      member: "SOAKING_INPROGRESS.process_type",
                      operator: "equals",
                      values: ["COOKING"],
                    },
                    {
                      member: "SOAKING_INPROGRESS.created_at",
                      operator: "inDateRange",
                      values: ["{{globalTimePeriod}}"],
                    },
                  ],
                  order: {
                    "SOAKING_INPROGRESS.created_at": "desc",
                  },
                  timeDimensions: [
                    {
                      dimension: "SOAKING_INPROGRESS.created_at",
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
                measures: ["SOAKING_INPROGRESS.soaking_weight_in_tonnes"],
                dimensions: [],
                filters: [
                  {
                    member: "SOAKING_INPROGRESS.process_type",
                    operator: "equals",
                    values: ["COOKING"],
                  },
                  {
                    member: "SOAKING_INPROGRESS.created_at",
                    operator: "inDateRange",
                    values: ["{{globalTimePeriod}}"],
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
        position: {
          x: 2.4,
          y: 0,
          width: 2.4,
          height: 1.04,
        },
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
            trendValue: 8,
            trendDirection: "up",
            trendDescription: "vs yesterday",
            size: "md",
            alignment: "left",
            color: "#FF617D",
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
              color: "#FF617D",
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
        position: {
          x: 4.8,
          y: 0,
          width: 2.4,
          height: 1.04,
        },
        isResizable: true,
        isDraggable: true,
        isEditable: true,
      },
      {
        id: "chart-1753948146196",
        type: "number",
        title: "Soaking Weight Sent FOR Freezing (COOKING)",
        description: "Total Soaking Weight Sent for Freezing",
        config: {
          hideTitle: false,
          appearance: {
            style: "seamless",
            borderStyle: "curved",
          },
          numberConfig: {
            title: "Soaking Weight Sent For Freezing (COOKING)",
            subtitle: "Total Soaking Weight Sent for Freezing",
            prefix: "",
            suffix: "",
            unit: " tonnes",
            decimalPlaces: 0,
            showTrend: false,
            size: "md",
            alignment: "left",
            color: "#1CDBC7",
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
              color: "#1CDBC7",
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
            title: "Soaking Weight Sent For Freezing (COOKING)",
            description:
              "Detailed view of lots with soaking weight Sent for Freezing",
            chartType: "data-table",
            config: {
              dataTableConfig: {
                title: "Soaking Weight Sent For Freezing (COOKING)",
                subtitle:
                  "Detailed view of lots with soaking weight Sent for Freezing",
                columns: [
                  {
                    key: "lot_number",
                    title: "Lot Name",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "150px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["SOAKING_CLOSED.total_records"],
                        dimensions: ["SOAKING_CLOSED.lot_number"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "SOAKING_CLOSED.lot_number": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "unit_name",
                    title: "Unit Name",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "150px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["SOAKING_CLOSED.total_records"],
                        dimensions: ["SOAKING_CLOSED.unit_name"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "SOAKING_CLOSED.unit_name": "asc",
                        },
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
                    expandable: true,
                    maxLength: 25,
                    expandButtonSize: "sm",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["SOAKING_CLOSED.total_records"],
                        dimensions: ["SOAKING_CLOSED.sale_orders"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "SOAKING_CLOSED.sale_orders": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "soaking_cnt",
                    title: "Soaking Count",
                    type: "number",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "120px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["SOAKING_CLOSED.total_records"],
                        dimensions: ["SOAKING_CLOSED.soaking_cnt"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "SOAKING_CLOSED.soaking_cnt": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "created_at",
                    title: "Created Date",
                    type: "date",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "150px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["SOAKING_CLOSED.total_records"],
                        dimensions: ["SOAKING_CLOSED.created_at"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "SOAKING_CLOSED.created_at": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "sku",
                    title: "Product SKU",
                    type: "number",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "120px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["SOAKING_CLOSED.total_records"],
                        dimensions: ["SOAKING_CLOSED.sku"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "SOAKING_CLOSED.sku": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "tub_number",
                    title: "Tub Number",
                    type: "number",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "120px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["SOAKING_CLOSED.total_records"],
                        dimensions: ["SOAKING_CLOSED.tub_number"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "SOAKING_CLOSED.tub_number": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "soaking_weight",
                    title: "Soaking Weight",
                    type: "number",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "120px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["SOAKING_CLOSED.total_records"],
                        dimensions: ["SOAKING_CLOSED.soaking_weight"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "SOAKING_CLOSED.soaking_weight": "asc",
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
                emptyMessage: "No active lot data found",
              },
            },
            data: [
              {
                source: "cube",
                cubeQuery: {
                  measures: ["SOAKING_CLOSED.soaking_weight"],
                  dimensions: [
                    "SOAKING_CLOSED.lot_number",
                    "SOAKING_CLOSED.unit_name",
                    "SOAKING_CLOSED.soaking_cnt",
                    "SOAKING_CLOSED.sale_orders",
                    "SOAKING_CLOSED.created_at",
                    "SOAKING_CLOSED.sku",
                    "SOAKING_CLOSED.tub_number",
                  ],
                  filters: [
                    {
                      member: "SOAKING_CLOSED.process_type",
                      operator: "equals",
                      values: ["COOKING"],
                    },
                    {
                      member: "SOAKING_CLOSED.freezing_status",
                      operator: "equals",
                      values: ["1"],
                    },
                    {
                      member: "SOAKING_CLOSED.created_at",
                      operator: "inDateRange",
                      values: ["{{globalTimePeriod}}"],
                    },
                  ],
                  order: {
                    "SOAKING_CLOSED.created_at": "desc",
                  },
                  timeDimensions: [
                    {
                      dimension: "SOAKING_CLOSED.created_at",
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
                measures: ["SOAKING_CLOSED.soaking_weight_in_tonnes"],
                dimensions: [],
                filters: [
                  {
                    member: "SOAKING_CLOSED.process_type",
                    operator: "equals",
                    values: ["COOKING"],
                  },
                  {
                    member: "SOAKING_CLOSED.freezing_status",
                    operator: "equals",
                    values: ["1"],
                  },
                  {
                    member: "SOAKING_CLOSED.created_at",
                    operator: "inDateRange",
                    values: ["{{globalTimePeriod}}"],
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
        position: {
          x: 7.2,
          y: 0,
          width: 2.4,
          height: 1.04,
        },
        isResizable: true,
        isDraggable: true,
        isEditable: true,
      },
      {
        id: "chart-1753948677196",
        type: "number",
        title: "Soaking Weight Sent FOR Freezing (RAW)",
        description: "Total Soaking Weight Sent for Freezing",
        config: {
          hideTitle: false,
          appearance: {
            style: "seamless",
            borderStyle: "curved",
          },
          numberConfig: {
            title: "Soaking Weight Sent For Freezing (RAW)",
            subtitle: "Total Soaking Weight Sent for Freezing",
            prefix: "",
            suffix: "",
            unit: " tonnes",
            decimalPlaces: 0,
            showTrend: false,
            size: "md",
            alignment: "left",
            color: "#1CDBC7",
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
              color: "#1CDBC7",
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
            title: "Soaking Weight Sent For Freezing (RAW)",
            description:
              "Detailed view of lots with soaking weight Sent for Freezing",
            chartType: "data-table",
            config: {
              dataTableConfig: {
                title: "Soaking Weight Sent For Freezing (RAW)",
                subtitle:
                  "Detailed view of lots with soaking weight Sent for Freezing",
                columns: [
                  {
                    key: "lot_number",
                    title: "Lot Name",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "150px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["SOAKING_CLOSED.total_records"],
                        dimensions: ["SOAKING_CLOSED.lot_number"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "SOAKING_CLOSED.lot_number": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "unit_name",
                    title: "Unit Name",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "150px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["SOAKING_CLOSED.total_records"],
                        dimensions: ["SOAKING_CLOSED.unit_name"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "SOAKING_CLOSED.unit_name": "asc",
                        },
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
                    expandable: true,
                    maxLength: 25,
                    expandButtonSize: "sm",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["SOAKING_CLOSED.total_records"],
                        dimensions: ["SOAKING_CLOSED.sale_orders"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "SOAKING_CLOSED.sale_orders": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "soaking_cnt",
                    title: "Soaking Count",
                    type: "number",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "120px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["SOAKING_CLOSED.total_records"],
                        dimensions: ["SOAKING_CLOSED.soaking_cnt"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "SOAKING_CLOSED.soaking_cnt": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "created_at",
                    title: "Created Date",
                    type: "date",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "150px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["SOAKING_CLOSED.total_records"],
                        dimensions: ["SOAKING_CLOSED.created_at"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "SOAKING_CLOSED.created_at": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "sku",
                    title: "Product SKU",
                    type: "number",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "120px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["SOAKING_CLOSED.total_records"],
                        dimensions: ["SOAKING_CLOSED.sku"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "SOAKING_CLOSED.sku": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "tub_number",
                    title: "Tub Number",
                    type: "number",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "120px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["SOAKING_CLOSED.total_records"],
                        dimensions: ["SOAKING_CLOSED.tub_number"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "SOAKING_CLOSED.tub_number": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "soaking_weight",
                    title: "Soaking Weight",
                    type: "number",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "120px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["SOAKING_CLOSED.total_records"],
                        dimensions: ["SOAKING_CLOSED.soaking_weight"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "SOAKING_CLOSED.soaking_weight": "asc",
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
                emptyMessage: "No active lot data found",
              },
            },
            data: [
              {
                source: "cube",
                cubeQuery: {
                  measures: ["SOAKING_CLOSED.soaking_weight"],
                  dimensions: [
                    "SOAKING_CLOSED.lot_number",
                    "SOAKING_CLOSED.unit_name",
                    "SOAKING_CLOSED.soaking_cnt",
                    "SOAKING_CLOSED.sale_orders",
                    "SOAKING_CLOSED.created_at",
                    "SOAKING_CLOSED.sku",
                    "SOAKING_CLOSED.tub_number",
                  ],
                  filters: [
                    {
                      member: "SOAKING_CLOSED.process_type",
                      operator: "equals",
                      values: ["RAW"],
                    },
                    {
                      member: "SOAKING_CLOSED.freezing_status",
                      operator: "equals",
                      values: ["1"],
                    },
                    {
                      member: "SOAKING_CLOSED.created_at",
                      operator: "inDateRange",
                      values: ["{{globalTimePeriod}}"],
                    },
                  ],
                  order: {
                    "SOAKING_CLOSED.created_at": "desc",
                  },
                  timeDimensions: [
                    {
                      dimension: "SOAKING_CLOSED.created_at",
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
                measures: ["SOAKING_CLOSED.soaking_weight_in_tonnes"],
                dimensions: [],
                filters: [
                  {
                    member: "SOAKING_CLOSED.process_type",
                    operator: "equals",
                    values: ["RAW"],
                  },
                  {
                    member: "SOAKING_CLOSED.freezing_status",
                    operator: "equals",
                    values: ["1"],
                  },
                  {
                    member: "SOAKING_CLOSED.created_at",
                    operator: "inDateRange",
                    values: ["{{globalTimePeriod}}"],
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
        position: {
          x: 10.2,
          y: 0,
          width: 2.4,
          height: 1.04,
        },
        isResizable: true,
        isDraggable: true,
        isEditable: true,
      },
      {
        id: "chart-1753948677777",
        type: "number",
        title: "Lots with Deviation in Soaking Time",
        description: "Total number of lots with Deviation in Soaking Time",
        config: {
          hideTitle: false,
          appearance: {
            style: "seamless",
            borderStyle: "curved",
          },
          numberConfig: {
            title: "Lots with Deviation in Soaking Time",
            subtitle: "Total number of lots with Deviation in Soaking Time",
            prefix: "",
            suffix: "",
            unit: " lots",
            decimalPlaces: 0,
            showTrend: false,
            size: "md",
            alignment: "left",
            color: "#1CDBC7",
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
              color: "#1CDBC7",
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
            title: "Lots with Deviation in Soaking Time",
            description:
              "Detailed view of number of lots with Deviation in Soaking Time",
            chartType: "data-table",
            config: {
              dataTableConfig: {
                title: "Lots with Deviation in Soaking Time",
                subtitle:
                  "Detailed view of number of lots with Deviation in Soaking Time",
                columns: [
                  {
                    key: "lot_number",
                    title: "Lot Name",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "150px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["SOAKING_DEVIATION.total_records"],
                        dimensions: ["SOAKING_DEVIATION.lot_number"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "SOAKING_DEVIATION.lot_number": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "unit_name",
                    title: "Unit Name",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "150px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["SOAKING_DEVIATION.total_records"],
                        dimensions: ["SOAKING_DEVIATION.unit_name"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "SOAKING_DEVIATION.unit_name": "asc",
                        },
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
                    expandable: true,
                    maxLength: 25,
                    expandButtonSize: "sm",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["SOAKING_DEVIATION.total_records"],
                        dimensions: ["SOAKING_DEVIATION.sale_orders"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "SOAKING_DEVIATION.sale_orders": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "soaking_cnt",
                    title: "Soaking Count",
                    type: "number",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "120px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["SOAKING_DEVIATION.total_records"],
                        dimensions: ["SOAKING_DEVIATION.soaking_cnt"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "SOAKING_DEVIATION.soaking_cnt": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "created_at",
                    title: "Created Date",
                    type: "date",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "150px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["SOAKING_DEVIATION.total_records"],
                        dimensions: ["SOAKING_DEVIATION.created_at"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "SOAKING_DEVIATION.created_at": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "sku",
                    title: "Product SKU",
                    type: "number",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "120px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["SOAKING_DEVIATION.total_records"],
                        dimensions: ["SOAKING_DEVIATION.sku"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "SOAKING_DEVIATION.sku": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "tub_number",
                    title: "Tub Number",
                    type: "number",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "120px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["SOAKING_DEVIATION.total_records"],
                        dimensions: ["SOAKING_DEVIATION.tub_number"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "SOAKING_DEVIATION.tub_number": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "soak_time",
                    title: "Soaking Time Threshold",
                    type: "number",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "120px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["SOAKING_DEVIATION.total_records"],
                        dimensions: ["SOAKING_DEVIATION.soak_time"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "SOAKING_DEVIATION.soak_time": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "time_minutes",
                    title: "Actual Soaking Time",
                    type: "number",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "120px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["SOAKING_DEVIATION.total_records"],
                        dimensions: ["SOAKING_DEVIATION.time_minutes"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "SOAKING_DEVIATION.time_minutes": "asc",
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
                emptyMessage: "No active lot data found",
              },
            },
            data: [
              {
                source: "cube",
                cubeQuery: {
                  measures: [],
                  dimensions: [
                    "SOAKING_DEVIATION.lot_number",
                    "SOAKING_DEVIATION.unit_name",
                    "SOAKING_DEVIATION.soaking_cnt",
                    "SOAKING_DEVIATION.sale_orders",
                    "SOAKING_DEVIATION.created_at",
                    "SOAKING_DEVIATION.sku",
                    "SOAKING_DEVIATION.tub_number",
                    "SOAKING_DEVIATION.soak_time",
                    "SOAKING_DEVIATION.time_minutes",
                  ],
                  filters: [
                    {
                      member: "SOAKING_DEVIATION.soak_deviation",
                      operator: "equals",
                      values: ["1"],
                    },
                    {
                      member: "SOAKING_DEVIATION.created_at",
                      operator: "inDateRange",
                      values: ["{{globalTimePeriod}}"],
                    },
                  ],
                  order: {
                    "SOAKING_DEVIATION.created_at": "desc",
                  },
                  timeDimensions: [
                    {
                      dimension: "SOAKING_DEVIATION.created_at",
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
                measures: ["SOAKING_DEVIATION.distinct_lots"],
                dimensions: [],
                filters: [
                  {
                    member: "SOAKING_DEVIATION.soak_deviation",
                    operator: "equals",
                    values: ["1"],
                  },
                  {
                    member: "SOAKING_DEVIATION.created_at",
                    operator: "inDateRange",
                    values: ["{{globalTimePeriod}}"],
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
        position: {
          x: 0,
          y: 0,
          width: 2.4,
          height: 1.04,
        },
        isResizable: true,
        isDraggable: true,
        isEditable: true,
      },
      {
        id: "chart-1753948673333",
        type: "number",
        title: "Graded Not Soaked Over a week",
        description: "Total lots graded but not soaked over a week",
        config: {
          hideTitle: false,
          appearance: {
            style: "seamless",
            borderStyle: "curved",
          },
          numberConfig: {
            title: "Graded Not Soaked Over a week",
            subtitle: "Total lots graded but not soaked over a week",
            prefix: "",
            suffix: "",
            unit: " lots",
            decimalPlaces: 0,
            showTrend: false,
            size: "md",
            alignment: "left",
            color: "#1CDBC7",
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
              color: "#1CDBC7",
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
            title: "Graded Not Soaked Over a week",
            description:
              "Detailed view of lots graded but not soaked over a week",
            chartType: "data-table",
            config: {
              dataTableConfig: {
                title: "Graded Not Soaked Over a week",
                subtitle:
                  "Detailed view of lots graded but not soaked over a week",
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
                        measures: ["GRADED_NOT_SOAKED.total_records"],
                        dimensions: ["GRADED_NOT_SOAKED.lot_name"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "GRADED_NOT_SOAKED.lot_name": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "unit_name",
                    title: "Unit Name",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "150px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["GRADED_NOT_SOAKED.total_records"],
                        dimensions: ["GRADED_NOT_SOAKED.unit_name"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "GRADED_NOT_SOAKED.unit_name": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "sale_order",
                    title: "Customer PO",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "150px",
                    expandable: true,
                    maxLength: 25,
                    expandButtonSize: "sm",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["GRADED_NOT_SOAKED.total_records"],
                        dimensions: ["GRADED_NOT_SOAKED.sale_order"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "GRADED_NOT_SOAKED.sale_order": "asc",
                        },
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
                        measures: ["GRADED_NOT_SOAKED.total_records"],
                        dimensions: ["GRADED_NOT_SOAKED.grading_count"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "GRADED_NOT_SOAKED.grading_count": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "grading_created_at",
                    title: "Grading Created Date",
                    type: "date",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "150px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["GRADED_NOT_SOAKED.total_records"],
                        dimensions: ["GRADED_NOT_SOAKED.grading_created_at"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "GRADED_NOT_SOAKED.grading_created_at": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "soaking_created_at",
                    title: "Soaking Created Date",
                    type: "date",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "150px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["GRADED_NOT_SOAKED.total_records"],
                        dimensions: ["GRADED_NOT_SOAKED.soaking_created_at"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "GRADED_NOT_SOAKED.soaking_created_at": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "product_sku",
                    title: "Product SKU",
                    type: "number",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "120px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["GRADED_NOT_SOAKED.total_records"],
                        dimensions: ["GRADED_NOT_SOAKED.product_sku"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "GRADED_NOT_SOAKED.product_sku": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "grading_weight",
                    title: "Grading Weight",
                    type: "number",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "120px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["GRADED_NOT_SOAKED.total_records"],
                        dimensions: ["GRADED_NOT_SOAKED.grading_weight"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "GRADED_NOT_SOAKED.grading_weight": "asc",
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
                emptyMessage: "No active lot data found",
              },
            },
            data: [
              {
                source: "cube",
                cubeQuery: {
                  measures: [],
                  dimensions: [
                    "GRADED_NOT_SOAKED.lot_name",
                    "GRADED_NOT_SOAKED.unit_name",
                    "GRADED_NOT_SOAKED.sale_order",
                    "GRADED_NOT_SOAKED.grading_count",
                    "GRADED_NOT_SOAKED.grading_created_at",
                    "GRADED_NOT_SOAKED.soaking_created_at",
                    "GRADED_NOT_SOAKED.product_sku",
                    "GRADED_NOT_SOAKED.grading_weight",
                  ],
                  filters: [
                    {
                      member: "GRADED_NOT_SOAKED.grading_created_at",
                      operator: "inDateRange",
                      values: ["{{globalTimePeriod}}"],
                    },
                  ],
                  order: {
                    "GRADED_NOT_SOAKED.grading_created_at": "desc",
                  },
                  timeDimensions: [
                    {
                      dimension: "GRADED_NOT_SOAKED.grading_created_at",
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
                measures: ["GRADED_NOT_SOAKED.distinct_lots"],
                dimensions: [],
                filters: [
                  {
                    member: "GRADED_NOT_SOAKED.grading_created_at",
                    operator: "inDateRange",
                    values: ["{{globalTimePeriod}}"],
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
        position: {
          x: 2.4,
          y: 0,
          width: 2.4,
          height: 1.04,
        },
        isResizable: true,
        isDraggable: true,
        isEditable: true,
      },
      {
        id: "chart-1753948674444",
        type: "number",
        title: "Lots with Deviation in Cooking Temp",
        description: "Total number of lots with Deviation in Cooking Temp",
        config: {
          hideTitle: false,
          appearance: {
            style: "seamless",
            borderStyle: "curved",
          },
          numberConfig: {
            title: "Lots with Deviation in Cooking Temp",
            subtitle: "Total number of lots with Deviation in Cooking Temp",
            prefix: "",
            suffix: "",
            unit: " lots",
            decimalPlaces: 0,
            showTrend: false,
            size: "md",
            alignment: "left",
            color: "#1CDBC7",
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
              color: "#1CDBC7",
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
            title: "Lots with Deviation in Cooking Temp",
            description:
              "Detailed view of number of lots with Deviation in Cooking Temp",
            chartType: "data-table",
            config: {
              dataTableConfig: {
                title: "Lots with Deviation in Cooking Temp",
                subtitle:
                  "Detailed view of number of lots with Deviation in Cooking Temp",
                columns: [
                  {
                    key: "lot_number",
                    title: "Lot Name",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "150px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["COOKING_DEVIATION.total_records"],
                        dimensions: ["COOKING_DEVIATION.lot_number"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "COOKING_DEVIATION.lot_number": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "unit_name",
                    title: "Unit Name",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "150px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["COOKING_DEVIATION.total_records"],
                        dimensions: ["COOKING_DEVIATION.unit_name"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "COOKING_DEVIATION.unit_name": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "sale_order",
                    title: "Customer PO",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "150px",
                    expandable: true,
                    maxLength: 25,
                    expandButtonSize: "sm",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["COOKING_DEVIATION.total_records"],
                        dimensions: ["COOKING_DEVIATION.sale_order"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "COOKING_DEVIATION.sale_order": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "cooking_count",
                    title: "Cooking Count",
                    type: "number",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "120px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["COOKING_DEVIATION.total_records"],
                        dimensions: ["COOKING_DEVIATION.cooking_count"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "COOKING_DEVIATION.cooking_count": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "created_at",
                    title: "Created Date",
                    type: "date",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "150px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["COOKING_DEVIATION.total_records"],
                        dimensions: ["COOKING_DEVIATION.created_at"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "COOKING_DEVIATION.created_at": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "sku",
                    title: "Product SKU",
                    type: "number",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "120px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["COOKING_DEVIATION.total_records"],
                        dimensions: ["COOKING_DEVIATION.sku"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "COOKING_DEVIATION.sku": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "cooking_temp",
                    title: "Cooking Temp",
                    type: "number",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "120px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["COOKING_DEVIATION.total_records"],
                        dimensions: ["COOKING_DEVIATION.cooking_temp"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "COOKING_DEVIATION.cooking_temp": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "cooking_min_temp",
                    title: "Cooking Min Temp",
                    type: "number",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "120px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["COOKING_DEVIATION.total_records"],
                        dimensions: ["COOKING_DEVIATION.cooking_min_temp"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "COOKING_DEVIATION.cooking_min_temp": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "cooking_max_temp",
                    title: "Cooking Max Temp",
                    type: "number",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "120px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["COOKING_DEVIATION.total_records"],
                        dimensions: ["COOKING_DEVIATION.cooking_max_temp"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "COOKING_DEVIATION.cooking_max_temp": "asc",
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
                emptyMessage: "No active lot data found",
              },
            },
            data: [
              {
                source: "cube",
                cubeQuery: {
                  measures: [],
                  dimensions: [
                    "COOKING_DEVIATION.lot_number",
                    "COOKING_DEVIATION.unit_name",
                    "COOKING_DEVIATION.cooking_count",
                    "COOKING_DEVIATION.sale_order",
                    "COOKING_DEVIATION.created_at",
                    "COOKING_DEVIATION.sku",
                    "COOKING_DEVIATION.cooking_temp",
                    "COOKING_DEVIATION.cooking_min_temp",
                    "COOKING_DEVIATION.cooking_max_temp",
                  ],
                  filters: [
                    {
                      member: "COOKING_DEVIATION.cooking_deviation",
                      operator: "equals",
                      values: ["1"],
                    },
                    {
                      member: "COOKING_DEVIATION.created_at",
                      operator: "inDateRange",
                      values: ["{{globalTimePeriod}}"],
                    },
                  ],
                  order: {
                    "COOKING_DEVIATION.created_at": "desc",
                  },
                  timeDimensions: [
                    {
                      dimension: "COOKING_DEVIATION.created_at",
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
                measures: ["COOKING_DEVIATION.distinct_lots"],
                dimensions: [],
                filters: [
                  {
                    member: "COOKING_DEVIATION.cooking_deviation",
                    operator: "equals",
                    values: ["1"],
                  },
                  {
                    member: "COOKING_DEVIATION.created_at",
                    operator: "inDateRange",
                    values: ["{{globalTimePeriod}}"],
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
        position: {
          x: 4.8,
          y: 0,
          width: 2.4,
          height: 1.04,
        },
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
            unit: " lots",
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
          drilldownConfig: {
            enabled: true,
            title: "Lots with Avg Lifecycle Time More than 3 Hrs",
            description:
              "Detailed view of number of Lots with Avg Lifecycle Time More than 3 Hrs",
            chartType: "data-table",
            config: {
              dataTableConfig: {
                title: "Lots with Avg Lifecycle Time More than 3 Hrs",
                subtitle:
                  "Detailed view of number of Lots with Avg Lifecycle Time More than 3 Hrs",
                columns: [
                  {
                    key: "plant_lot_number",
                    title: "Lot Name",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "150px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["AVERAGE_LIFECYCLE.total_records"],
                        dimensions: ["AVERAGE_LIFECYCLE.plant_lot_number"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "AVERAGE_LIFECYCLE.plant_lot_number": "asc",
                        },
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
                    width: "150px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["AVERAGE_LIFECYCLE.total_records"],
                        dimensions: ["AVERAGE_LIFECYCLE.grn_date"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "AVERAGE_LIFECYCLE.grn_date": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "soaking_closed",
                    title: "Soaking Closed Date",
                    type: "date",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "150px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["AVERAGE_LIFECYCLE.total_records"],
                        dimensions: ["AVERAGE_LIFECYCLE.soaking_closed"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "AVERAGE_LIFECYCLE.soaking_closed": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "lifecycle_hours",
                    title: "Lifecycle Days",
                    type: "number",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "120px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["AVERAGE_LIFECYCLE.total_records"],
                        dimensions: ["AVERAGE_LIFECYCLE.lifecycle_hours"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "AVERAGE_LIFECYCLE.lifecycle_hours": "asc",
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
                emptyMessage: "No active lot data found",
              },
            },
            data: [
              {
                source: "cube",
                cubeQuery: {
                  measures: [],
                  dimensions: [
                    "AVERAGE_LIFECYCLE.plant_lot_number",
                    "AVERAGE_LIFECYCLE.grn_date",
                    "AVERAGE_LIFECYCLE.soaking_closed",
                    "AVERAGE_LIFECYCLE.lifecycle_hours",
                  ],
                  filters: [
                    {
                      member: "AVERAGE_LIFECYCLE.grn_date",
                      operator: "inDateRange",
                      values: ["{{globalTimePeriod}}"],
                    },
                  ],
                  order: {
                    "AVERAGE_LIFECYCLE.grn_date": "desc",
                  },
                  timeDimensions: [
                    {
                      dimension: "AVERAGE_LIFECYCLE.grn_date",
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
                measures: ["AVERAGE_LIFECYCLE.distinct_lots"],
                dimensions: [],
                filters: [
                  {
                    member: "AVERAGE_LIFECYCLE.grn_date",
                    operator: "inDateRange",
                    values: ["{{globalTimePeriod}}"],
                  },
                ],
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
        position: {
          x: 7.2,
          y: 0,
          width: 2.4,
          height: 1.04,
        },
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
            color: "#3637FF",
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
              color: "#3637FF",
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
                        measures: ["UNASSIGNED_PACKING.total_records"],
                        dimensions: ["UNASSIGNED_PACKING.sku"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "UNASSIGNED_PACKING.sku": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "unit_name",
                    title: "Unit Name",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "120px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["UNASSIGNED_PACKING.total_records"],
                        dimensions: ["UNASSIGNED_PACKING.unit_name"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "UNASSIGNED_PACKING.unit_name": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "total_packing_weight",
                    title: "Total Packing Weight",
                    type: "number",
                    sortable: true,
                    filterable: false,
                    multiSelect: false,
                    width: "120px",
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
                        measures: ["UNASSIGNED_PACKING.total_records"],
                        dimensions: ["UNASSIGNED_PACKING.pack_sale_order"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "UNASSIGNED_PACKING.pack_sale_order": "asc",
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
                    "UNASSIGNED_PACKING.unit_name",
                    "UNASSIGNED_PACKING.pack_sale_order",
                  ],
                  filters: [
                    {
                      member: "UNASSIGNED_PACKING.pack_sale_order",
                      operator: "contains",
                      values: ["Dummy"],
                    },
                    {
                      member: "UNASSIGNED_PACKING.created_at",
                      operator: "inDateRange",
                      values: ["{{globalTimePeriod}}"],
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
                  {
                    member: "UNASSIGNED_PACKING.created_at",
                    operator: "inDateRange",
                    values: ["{{globalTimePeriod}}"],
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
        position: {
          x: 10.2,
          y: 0,
          width: 2.4,
          height: 1.04,
        },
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
          globalFilterInsensitive: true,
          dataTableConfig: {
            title: "Lots with Abnormal Yield Performance",
            subtitle:
              "Production lots with significant deviations from target yield",
            columns: [
              {
                key: "LOTS_WITH_ABNORMAL_YIELD.created_at",
                title: "Date",
                type: "date",
                sortable: true,
                filterable: true,
                multiSelect: true,
                width: "90px",
                style: {
                  fontSize: "12px",
                },
                filterQuery: {
                  source: "cube",
                  cubeQuery: {
                    measures: ["LOTS_WITH_ABNORMAL_YIELD.total_records"],
                    dimensions: ["LOTS_WITH_ABNORMAL_YIELD.created_at"],
                    filters: [],
                    timeDimensions: [],
                    order: {
                      "LOTS_WITH_ABNORMAL_YIELD.created_at": "asc",
                    },
                    limit: 1000,
                  },
                },
              },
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
                    order: {
                      "LOTS_WITH_ABNORMAL_YIELD.lot_number": "asc",
                    },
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
                    order: {
                      "LOTS_WITH_ABNORMAL_YIELD.mf_unit": "asc",
                    },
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
                    order: {
                      "LOTS_WITH_ABNORMAL_YIELD.sku": "asc",
                    },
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
                expandable: true,
                maxLength: 20,
                expandButtonSize: "sm",
                filterQuery: {
                  source: "cube",
                  cubeQuery: {
                    measures: ["LOTS_WITH_ABNORMAL_YIELD.total_records"],
                    dimensions: ["LOTS_WITH_ABNORMAL_YIELD.customer_po"],
                    filters: [],
                    timeDimensions: [],
                    order: {
                      "LOTS_WITH_ABNORMAL_YIELD.customer_po": "asc",
                    },
                    limit: 1000,
                  },
                },
              },
              {
                key: "LOTS_WITH_ABNORMAL_YIELD.source_created_at",
                title: "Created At",
                type: "date",
                sortable: true,
                filterable: true,
                multiSelect: true,
                width: "180px",
                expandable: true,
                maxLength: 20,
                expandButtonSize: "sm",
                filterQuery: {
                  source: "cube",
                  cubeQuery: {
                    measures: ["LOTS_WITH_ABNORMAL_YIELD.total_records"],
                    dimensions: ["LOTS_WITH_ABNORMAL_YIELD.source_created_at"],
                    filters: [],
                    timeDimensions: [],
                    order: {
                      "LOTS_WITH_ABNORMAL_YIELD.source_created_at": "asc",
                    },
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
                    order: {
                      "LOTS_WITH_ABNORMAL_YIELD.process_stage": "asc",
                    },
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
                  "LOTS_WITH_ABNORMAL_YIELD.created_at",
                  "LOTS_WITH_ABNORMAL_YIELD.lot_number",
                  "LOTS_WITH_ABNORMAL_YIELD.process_stage",
                  "LOTS_WITH_ABNORMAL_YIELD.mf_unit",
                  "LOTS_WITH_ABNORMAL_YIELD.sku",
                  "LOTS_WITH_ABNORMAL_YIELD.customer_po",
                  "LOTS_WITH_ABNORMAL_YIELD.accepted_yield",
                  "LOTS_WITH_ABNORMAL_YIELD.yield_loss_thres",
                  "LOTS_WITH_ABNORMAL_YIELD.actual_yield",
                  "LOTS_WITH_ABNORMAL_YIELD.source_created_at",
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
        position: {
          x: 0,
          y: 14,
          width: 12,
          height: 4,
        },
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
            titleIcon: "Package",
            subtitle: 'Real-time metrics for "Lot": {{lotNumber}}',
            lotNumber: "5P2-464",
            borderColor: "hsl(var(--border))",
            filters: [
              {
                label: "Date",
                value: "",
                type: "date",
                options: [],
              },
              {
                label: "SKU",
                value: "",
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
                title: "Indent - Farmer Notification",
                metadata: {
                  stage: "grn",
                  cardStyle: {
                    borderColor: "#3637FF",
                    backgroundColor: "#E8E9FF",
                  },
                },
                labelOverrides: {
                  "INDENT_GRN.total_indent_quantity": "Total Quantity",
                  "INDENT_GRN.avg_indent_yield": "Average Yield",
                },
                unitOverrides: {
                  "INDENT_GRN.total_indent_quantity": "kg",
                  "INDENT_GRN.avg_indent_yield": "%",
                },
                drilldownConfig: {
                  enabled: true,
                  title: "Indent Details",
                  description: "Detailed breakdown of indent data",
                  chartType: "data-table",
                  config: {
                    dataTableConfig: {
                      title: "Indent Details",
                      subtitle: "Detailed breakdown of indent data",
                      columns: [
                        {
                          key: "plant_lot_number",
                          title: "Lot Number",
                          type: "text",
                          sortable: true,
                          filterable: true,
                          multiSelect: true,
                          width: "150px",
                        },
                        {
                          key: "indent_created_at",
                          title: "Indent Created At",
                          type: "text",
                          sortable: true,
                          filterable: true,
                          multiSelect: true,
                          width: "150px",
                        },
                        {
                          key: "indent_count",
                          title: "Indent Count",
                          type: "text",
                          sortable: true,
                          filterable: true,
                          multiSelect: true,
                          width: "150px",
                        },
                        {
                          key: "species",
                          title: "Species",
                          type: "text",
                          sortable: true,
                          width: "150px",
                        },
                        {
                          key: "unit_name",
                          title: "Unit Name",
                          type: "text",
                          sortable: true,
                          width: "150px",
                        },
                        {
                          key: "indent_quantity",
                          title: "Indent Quantity",
                          type: "text",
                          sortable: true,
                          width: "150px",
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
                      emptyMessage: "No packing data found",
                    },
                  },
                  data: [
                    {
                      source: "cube",
                      cubeQuery: {
                        measures: [],
                        dimensions: [
                          "INDENT_GRN.plant_lot_number",
                          "INDENT_GRN.indent_created_at",
                          "INDENT_GRN.indent_count",
                          "INDENT_GRN.species",
                          "INDENT_GRN.unit_name",
                          "INDENT_GRN.indent_quantity",
                        ],
                        filters: [
                          {
                            member: "INDENT_GRN.grn_created_at",
                            operator: "inDateRange",
                            values: ["{{globalTimePeriod}}"],
                          },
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

                        order: {
                          "INDENT_GRN.plant_lot_number": "asc",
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
                          member: "INDENT_GRN.grn_created_at",
                          operator: "inDateRange",
                          values: ["{{globalTimePeriod}}"],
                        },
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
                    backgroundColor: "#E6F2FF",
                  },
                },
                labelOverrides: {
                  "INDENT_GRN.total_grn_quantity": "Total GRN Quantity",
                  "INDENT_GRN.avg_grn_yield": "Average GRN Yield",
                },
                unitOverrides: {
                  "INDENT_GRN.total_grn_quantity": "kg",
                  "INDENT_GRN.avg_grn_yield": "%",
                },
                drilldownConfig: {
                  enabled: true,
                  title: "GRN Details",
                  description: "Detailed breakdown of grn data",
                  chartType: "data-table",
                  config: {
                    dataTableConfig: {
                      title: "GRN Details",
                      subtitle: "Detailed breakdown of GRN data",
                      columns: [
                        {
                          key: "plant_lot_number",
                          title: "Lot Number",
                          type: "text",
                          sortable: true,
                          filterable: true,
                          multiSelect: true,
                          width: "150px",
                        },
                        {
                          key: "grn_created_at",
                          title: "GRN Created At",
                          type: "text",
                          sortable: true,
                          filterable: true,
                          multiSelect: true,
                          width: "150px",
                        },
                        {
                          key: "grn_count",
                          title: "GRN Count",
                          type: "text",
                          sortable: true,
                          width: "150px",
                        },
                        {
                          key: "species",
                          title: "Species",
                          type: "text",
                          sortable: true,
                          width: "150px",
                        },
                        {
                          key: "unit_name",
                          title: "Unit Name",
                          type: "text",
                          sortable: true,
                          width: "150px",
                        },
                        {
                          key: "grn_quantity",
                          title: "GRN Quantity",
                          type: "text",
                          sortable: true,
                          width: "150px",
                        },
                        {
                          key: "grn_yield",
                          title: "GRN Yield",
                          type: "text",
                          sortable: true,
                          width: "150px",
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
                      emptyMessage: "No packing data found",
                    },
                  },
                  data: [
                    {
                      source: "cube",
                      cubeQuery: {
                        measures: [],
                        dimensions: [
                          "INDENT_GRN.plant_lot_number",
                          "INDENT_GRN.grn_created_at",
                          "INDENT_GRN.grn_count",
                          "INDENT_GRN.species",
                          "INDENT_GRN.unit_name",
                          "INDENT_GRN.grn_quantity",
                          "INDENT_GRN.grn_yield",
                        ],
                        filters: [],
                        order: {
                          "INDENT_GRN.plant_lot_number": "asc",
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
                          member: "INDENT_GRN.grn_created_at",
                          operator: "inDateRange",
                          values: ["{{globalTimePeriod}}"],
                        },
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
                    backgroundColor: "#E6FFFD",
                  },
                },
                labelOverrides: {
                  "GRADING.total_grading_weight": "Total Grading Weight",
                  "INDENT_GRN.avg_grading_yield": "Average Grading Yield",
                },
                unitOverrides: {
                  "GRADING.total_grading_weight": "kg",
                  "INDENT_GRN.avg_grading_yield": "%",
                },
                drilldownConfig: {
                  enabled: true,
                  title: "GRN Details",
                  description: "Detailed breakdown of grn data",
                  chartType: "data-table",
                  config: {
                    dataTableConfig: {
                      title: "GRN Details",
                      subtitle: "Detailed breakdown of GRN data",
                      columns: [
                        {
                          key: "plant_lot_number",
                          title: "Lot Number",
                          type: "text",
                          sortable: true,
                          filterable: true,
                          multiSelect: true,
                          width: "150px",
                        },
                        {
                          key: "grn_created_at",
                          title: "GRN Created At",
                          type: "text",
                          sortable: true,
                          filterable: true,
                          multiSelect: true,
                          width: "150px",
                        },
                        {
                          key: "grn_count",
                          title: "GRN Count",
                          type: "text",
                          sortable: true,
                          width: "150px",
                        },
                        {
                          key: "species",
                          title: "Species",
                          type: "text",
                          sortable: true,
                          width: "150px",
                        },
                        {
                          key: "unit_name",
                          title: "Unit Name",
                          type: "text",
                          sortable: true,
                          width: "150px",
                        },
                        {
                          key: "grn_quantity",
                          title: "GRN Quantity",
                          type: "text",
                          sortable: true,
                          width: "150px",
                        },
                        {
                          key: "hl_weight",
                          title: "HL Weight",
                          type: "text",
                          sortable: true,
                          width: "150px",
                        },
                        {
                          key: "grading_yield",
                          title: "Grading Yield",
                          type: "text",
                          sortable: true,
                          width: "150px",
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
                      emptyMessage: "No packing data found",
                    },
                  },
                  data: [
                    {
                      source: "cube",
                      cubeQuery: {
                        measures: [],
                        dimensions: [
                          "INDENT_GRN.plant_lot_number",
                          "INDENT_GRN.grn_created_at",
                          "INDENT_GRN.grn_count",
                          "INDENT_GRN.species",
                          "INDENT_GRN.unit_name",
                          "INDENT_GRN.grn_quantity",
                          "INDENT_GRN.hl_weight",
                          "INDENT_GRN.grading_yield",
                        ],
                        filters: [],
                        order: {
                          "INDENT_GRN.grn_created_at": "desc",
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
                      limit: 5000,
                      measures: [
                        "GRADING.total_grading_weight",
                        "INDENT_GRN.avg_grading_yield",
                      ],
                      dimensions: [],
                      timeDimensions: [
                        {
                          dimension: "GRADING.created_at",
                        },
                      ],
                      filters: [
                        {
                          member: "GRADING.created_at",
                          operator: "inDateRange",
                          values: ["{{globalTimePeriod}}"],
                        },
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
                    backgroundColor: "#FFE6EB",
                  },
                },
                labelOverrides: {
                  "SOAKING.total_soaking_weight": "Total Soaking Weight",
                  "GRADING.avg_soaking_yield": "Average Soaking Yield",
                },
                unitOverrides: {
                  "SOAKING.total_soaking_weight": "kg",
                  "GRADING.avg_soaking_yield": "%",
                },
                drilldownConfig: {
                  enabled: true,
                  title: "GRN Details",
                  description: "Detailed breakdown of grn data",
                  chartType: "data-table",
                  config: {
                    dataTableConfig: {
                      title: "GRN Details",
                      subtitle: "Detailed breakdown of GRN data",
                      columns: [
                        {
                          key: "plant_lot_number",
                          title: "Lot Number",
                          type: "text",
                          sortable: true,
                          filterable: true,
                          multiSelect: true,
                          width: "150px",
                        },
                        {
                          key: "grading_created_at",
                          title: "Grading Created At",
                          type: "text",
                          sortable: true,
                          filterable: true,
                          multiSelect: true,
                          width: "150px",
                        },
                        {
                          key: "grading_count",
                          title: "Grading Count",
                          type: "text",
                          sortable: true,
                          width: "150px",
                        },
                        {
                          key: "unit_name",
                          title: "Unit Name",
                          type: "text",
                          sortable: true,
                          width: "150px",
                        },
                        {
                          key: "grading_weight",
                          title: "Grading Weight",
                          type: "text",
                          sortable: true,
                          width: "150px",
                        },
                        {
                          key: "soaking_weight",
                          title: "Soaking Weight",
                          type: "text",
                          sortable: true,
                          width: "150px",
                        },
                        {
                          key: "avg_soaking_yield",
                          title: "Soaking Yield",
                          type: "text",
                          sortable: true,
                          width: "150px",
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
                      emptyMessage: "No packing data found",
                    },
                  },
                  data: [
                    {
                      source: "cube",
                      cubeQuery: {
                        measures: ["GRADING.avg_soaking_yield"],
                        dimensions: [
                          "GRADING.plant_lot_number",
                          "GRADING.sku",
                          "GRADING.grading_created_at",
                          "GRADING.grading_count",
                          "GRADING.unit_name",
                          "GRADING.grading_weight",
                          "SOAKING.soaking_weight",
                        ],
                        filters: [],
                        order: {
                          "GRADING.grading_created_at": "desc",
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
                      limit: 5000,
                      measures: [
                        "SOAKING.total_soaking_weight",
                        "GRADING.avg_soaking_yield",
                      ],
                      dimensions: [],
                      timeDimensions: [
                        {
                          dimension: "SOAKING.created_at",
                        },
                      ],
                      filters: [
                        {
                          member: "SOAKING.created_at",
                          operator: "inDateRange",
                          values: ["{{globalTimePeriod}}"],
                        },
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
                    backgroundColor: "#E8E9FF",
                  },
                },
                labelOverrides: {
                  "COOKING.cooking_temp": "Maximum Cooking Temperature",
                  "COOKING.chilling_temp": "Maximum Chilling Temperature",
                },
                unitOverrides: {
                  "COOKING.cooking_temp": "°C",
                  "COOKING.chilling_temp": "°C",
                },
                drilldownConfig: {
                  enabled: true,
                  title: "GRN Details",
                  description: "Detailed breakdown of grn data",
                  chartType: "data-table",
                  config: {
                    dataTableConfig: {
                      title: "GRN Details",
                      subtitle: "Detailed breakdown of GRN data",
                      columns: [
                        {
                          key: "plant_lot_number",
                          title: "Lot Number",
                          type: "text",
                          sortable: true,
                          filterable: true,
                          multiSelect: true,
                          width: "150px",
                        },
                        {
                          key: "sale_order",
                          title: "Sale Order",
                          type: "text",
                          sortable: true,
                          filterable: true,
                          multiSelect: true,
                          width: "150px",
                        },
                        {
                          key: "created_at",
                          title: "Created At",
                          type: "text",
                          sortable: true,
                          filterable: true,
                          multiSelect: true,
                          width: "150px",
                        },
                        {
                          key: "cooking_count",
                          title: "Cooking Count",
                          type: "text",
                          sortable: true,
                          width: "150px",
                        },
                        {
                          key: "unit_name",
                          title: "Unit Name",
                          type: "text",
                          sortable: true,
                          width: "150px",
                        },
                        {
                          key: "max_cooking_temp",
                          title: "Cooking Temperature",
                          type: "text",
                          sortable: true,
                          width: "150px",
                        },
                        {
                          key: "max_chilling_temp",
                          title: "Chilling Temp",
                          type: "text",
                          sortable: true,
                          width: "150px",
                        },
                        {
                          key: "max_water_zone_temp",
                          title: "Water Zone Temp",
                          type: "text",
                          sortable: true,
                          width: "150px",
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
                      emptyMessage: "No packing data found",
                    },
                  },
                  data: [
                    {
                      source: "cube",
                      cubeQuery: {
                        measures: [],
                        dimensions: [
                          "COOKING.plant_lot_number",
                          "COOKING.sku",
                          "COOKING.sale_order",
                          "COOKING.created_at",
                          "COOKING.cooking_count",
                          "COOKING.unit_name",
                          "COOKING.max_cooking_temp",
                          "COOKING.max_chilling_temp",
                          "COOKING.max_water_zone_temp",
                        ],
                        filters: [],
                        order: {
                          "COOKING.created_at": "desc",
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
                      limit: 5000,
                      measures: [
                        "COOKING.cooking_temp",
                        "COOKING.chilling_temp",
                      ],
                      dimensions: [],
                      timeDimensions: [
                        {
                          dimension: "COOKING.created_at",
                        },
                      ],
                      filters: [
                        {
                          member: "COOKING.created_at",
                          operator: "inDateRange",
                          values: ["{{globalTimePeriod}}"],
                        },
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
                    backgroundColor: "#E8E9FF",
                  },
                },
                labelOverrides: {
                  "PACKING_YIELD.total_packing_weight": "Total Packing Weight",
                  "PACKING_YIELD.avg_packing_yield": "Average Packing Yield",
                },
                unitOverrides: {
                  "PACKING_YIELD.total_packing_weight": "kg",
                  "PACKING_YIELD.avg_packing_yield": "%",
                },
                drilldownConfig: {
                  enabled: true,
                  title: "Packing & Pouches Details",
                  description: "Detailed breakdown of packing and pouches data",
                  chartType: "data-table",
                  config: {
                    dataTableConfig: {
                      title: "Packing & Pouches Details",
                      subtitle:
                        "Comprehensive view of packing weights and yields",
                      columns: [
                        {
                          key: "lot_number",
                          title: "Lot Number",
                          type: "text",
                          sortable: true,
                          filterable: true,
                          multiSelect: true,
                          width: "150px",
                        },
                        {
                          key: "pack_sale_order",
                          title: "Customer PO",
                          type: "text",
                          sortable: true,
                          filterable: true,
                          multiSelect: true,
                          width: "150px",
                        },
                        {
                          key: "sku",
                          title: "SKU",
                          type: "text",
                          sortable: true,
                          filterable: true,
                          multiSelect: true,
                          width: "150px",
                        },
                        {
                          key: "total_packing_weight",
                          title: "Packing Weight",
                          type: "text",
                          sortable: true,
                          width: "150px",
                        },
                        {
                          key: "avg_packing_yield",
                          title: "Packing Yield",
                          type: "text",
                          sortable: true,
                          width: "150px",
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
                      emptyMessage: "No packing data found",
                    },
                  },
                  data: [
                    {
                      source: "cube",
                      cubeQuery: {
                        measures: [
                          "PACKING_YIELD.total_packing_weight",
                          "PACKING_YIELD.avg_packing_yield",
                        ],
                        dimensions: [
                          "PACKING_YIELD.lot_number",
                          "PACKING_YIELD.pack_sale_order",
                          "PACKING_YIELD.sku",
                        ],
                        filters: [],
                        order: {
                          "PACKING_YIELD.lot_number": "asc",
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
                      limit: 5000,
                      measures: [
                        "PACKING_YIELD.total_packing_weight",
                        "PACKING_YIELD.avg_packing_yield",
                      ],
                      dimensions: [],
                      timeDimensions: [
                        {
                          dimension: "PACKING_YIELD.created_at",
                        },
                      ],
                      filters: [
                        {
                          member: "PACKING_YIELD.created_at",
                          operator: "inDateRange",
                          values: ["{{globalTimePeriod}}"],
                        },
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
            recommendations: {
              title: "AI Insights & Recommendations",
              subtitle: "Smart analysis for production optimization",
              dataSource: {
                source: "cube",
                cubeQuery: {
                  measures: [],
                  dimensions: [
                    "ANOMALY_NUMBER.id",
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
                    "ANOMALY_NUMBER.updated_at",
                  ],
                  filters: [
                    {
                      member: "ANOMALY_NUMBER.created_at",
                      operator: "inDateRange",
                      values: ["{{globalTimePeriod}}"],
                    },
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
                  timeDimensions: [
                    {
                      dimension: "ANOMALY_NUMBER.created_at",
                    },
                  ],
                  order: {},
                  limit: 5000,
                },
              },
            },
          },
        },
        position: {
          x: 0,
          y: 1.75,
          width: 12,
          height: 2.65,
        },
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
          globalFilterInsensitive: true,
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
                    order: {
                      "FARMER_RANK.farmer": "asc",
                    },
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
                    order: {
                      "FARMER_RANK.rank": "asc",
                    },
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
            data: [],
            sortable: true,
            filterable: true,
            pagination: {
              enabled: true,
              pageSize: 10,
              pageSizeOptions: [5, 10, 25, 50],
            },
            emptyMessage: "No farmer performance data found",
          },
          data: [
            {
              source: "cube",
              cubeQuery: {
                measures: [],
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
                order: {
                  "FARMER_RANK.rank": "asc",
                },
                timeDimensions: [],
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
        position: {
          x: 0,
          y: 4,
          width: 12,
          height: 5.2,
        },
        isResizable: true,
        isDraggable: true,
        isEditable: true,
      },
      {
        id: "chart-po-assignment-001",
        type: "po-assignment",
        title: "Customer PO Assignment",
        description: "Search and assign customer purchase orders",
        config: {
          hideTitle: false,
          appearance: {
            style: "bordered",
            borderStyle: "rounded",
          },
          poAssignmentConfig: {
            title: "Customer PO Assignment",
            placeholder: "Enter Customer PO Number (e.g., PO-2024-001)",
            searchResults: [],
            loading: false,
          },
        },
        position: {
          x: 0,
          y: 20,
          width: 12,
          height: 2,
        },
        isResizable: true,
        isDraggable: true,
        isEditable: true,
      },
    ],
    published: 1,
    status: 1,
    createdBy: 901,
    modifiedBy: 901,
    CreatedOn: "2025-07-31T07:37:15.000Z",
    ModifiedOn: "2025-07-31T11:27:15.000Z",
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
    }
  ];
}

// Hook to fetch dashboard manifest from API or JSON file
export const useDashboardManifest = () => {
  return useQuery<MainResponse<DashboardManifest>, Error>({
    queryKey: ["dashboard-manifest"],
    queryFn: async () => {
      // API call - comment this out to use mock data from JSON file
      return await get("/dashboard/manifest");

      // Mock data from JSON file - uncomment this when API is commented out
      // const response = await fetch("/json/dashboard_manifest.json");
      // if (!response.ok) {
      //   throw new Error("Failed to fetch dashboard manifest from JSON");
      // }
      // const jsonData = await response.json();
      // return {
      //   success: true,
      //   data: {
      //     manifests: [
      //       {
      //         id: "json-dashboard-1",
      //         name: jsonData.name || "JSON Dashboard",
      //         description: jsonData.description || "Dashboard from JSON file",
      //         manifest_json: jsonData,
      //         is_active: true,
      //       },
      //     ],
      //   },
      //   message: "Dashboard loaded from JSON file",
      // };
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
