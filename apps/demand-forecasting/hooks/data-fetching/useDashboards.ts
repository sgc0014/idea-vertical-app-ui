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
      // Export and copy functionality configuration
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

    // Forecasting Table specific
    forecastingTableConfig?: {
      title?: string;
      subtitle?: string;
      titleIcon?: {
        name: string;
        color?: string;
        size?: number;
      };
      // Comprehensive query configuration
      queries?: {
        // Main data query (for left sticky columns)
        mainDataQuery?: {
          id: string;
          description?: string;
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
          method?: "GET" | "POST";
          headers?: Record<string, string>;
          requestBody?: Record<string, any>;
          staticData?: any;
          columnMapping?: Record<string, string>;
          cache?: {
            enabled: boolean;
            ttl?: number;
            key?: string;
          };
        };
        // Month data query (for right scrollable columns)
        monthDataQuery?: {
          id: string;
          description?: string;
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
          method?: "GET" | "POST";
          headers?: Record<string, string>;
          requestBody?: Record<string, any>;
          staticData?: any;
          monthRange?: {
            startMonth: string;
            endMonth: string;
            year: number;
          };
          columnMapping?: Record<string, string>;
          cache?: {
            enabled: boolean;
            ttl?: number;
            key?: string;
          };
        };
        // Expanded data query (for row expansion)
        expandedDataQuery?: {
          id: string;
          description?: string;
          source: "cube" | "api" | "static";
          parentRowKey: string;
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
          method?: "GET" | "POST";
          headers?: Record<string, string>;
          requestBody?: Record<string, any>;
          staticData?: any;
          columnMapping?: Record<string, string>;
          cache?: {
            enabled: boolean;
            ttl?: number;
            key?: string;
          };
        };
        // Global filters applied to all queries
        globalFilters?: Array<{
          member: string;
          operator: string;
          values?: string[];
        }>;
        // Query execution strategy
        executionStrategy?: "parallel" | "sequential" | "dependent";
        // Refresh interval in milliseconds
        refreshInterval?: number;
        // Auto-refresh enabled
        autoRefresh?: boolean;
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
      // Month columns removed - right side no longer needed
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
        rowId?: string;
        metadata?: Record<string, any>;
      }>;
      expandable?: boolean;
      sortable?: boolean;
      filterable?: boolean;
      emptyMessage?: string;
      // Side panel configuration
      sidePanel?: {
        enabled: boolean;
        title: string;
        panelDataQuery?: {
          id: string;
          description?: string;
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
          method?: "GET" | "POST";
          headers?: Record<string, string>;
          requestBody?: Record<string, any>;
          staticData?: any;
        };
      };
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
      // Drilldown configuration for cell clicks
      drilldownConfig?: {
        enabled: boolean;
        title?: string;
        description?: string;
        chartType: "data-table";
        config?: {
          dataTableConfig?: {
            columns: Array<{
              key: string;
              title: string;
              type?:
                | "text"
                | "number"
                | "percentage"
                | "status"
                | "badge"
                | "date";
              sortable?: boolean;
              width?: string;
              align?: "left" | "center" | "right";
            }>;
            sortable?: boolean;
            filterable?: boolean;
          };
        };
        query?: {
          source: "cube";
          cubeQuery: {
            measures: string[];
            dimensions: string[];
            filters: Array<{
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
        };
        // Callback to dynamically build filters based on clicked cell context
        onBuildFilters?: (context: {
          row: any;
          columnKey?: string;
          weekNumber?: string;
          value?: any;
        }) => Array<{
          member: string;
          operator: string;
          values?: string[];
        }>;
      };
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
  // Global filters configuration for the entire dashboard
  globalFilters?: FilterConfig[];
  // Master switch to enable/disable auto-refresh (defaults to false)
  enableAutoRefresh?: boolean;
  // Refresh interval in milliseconds (only used if enableAutoRefresh is true)
  refreshInterval?: number | null;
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
              name: "wos",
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
              source: "cube",
              cubeQuery: {
                measures: ["WOS_ON_FORECAST.total_records"],
                dimensions: [],
                filters: [],
                timeDimensions: [],
                order: {},
                limit: 1000,
                dataElement: "WOS_ON_FORECAST.total_records",
              },
            },
          ],
          drilldownConfig: {
            enabled: true,
            title: "Current Week of Supply on Forecast Details",
            description: "Detailed breakdown of WOS on forecast data",
            chartType: "data-table",
            config: {
              dataTableConfig: {
                title: "Current Week of Supply on Forecast Details",
                subtitle:
                  '<span style="display:inline-block;width:8px;height:8px;border-radius:50%;background-color:#EF4444;margin:0 4px"></span>RED (Critical shortage) <span style="display:inline-block;width:8px;height:8px;border-radius:50%;background-color:#F97316;margin:0 4px"></span>ORANGE (Warning level) <span style="display:inline-block;width:8px;height:8px;border-radius:50%;background-color:#EAB308;margin:0 4px"></span>BELOW CUSTOMER RECOMMENDATION (Below recommended levels) <span style="display:inline-block;width:8px;height:8px;border-radius:50%;background-color:#22C55E;margin:0 4px"></span>OKAY (Adequate stock)',
                columns: [
                  {
                    key: "az_sku",
                    title: "AZ SKU",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "100px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["WOS_ON_FORECAST.total_records"],
                        dimensions: ["WOS_ON_FORECAST.az_sku"],
                        filters: [],
                        timeDimensions: [],
                        order: { "WOS_ON_FORECAST.az_sku": "asc" },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "current_wos",
                    title: "Current WOS",
                    type: "number",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "120px",
                    align: "right",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["WOS_ON_FORECAST.total_records"],
                        dimensions: ["WOS_ON_FORECAST.current_wos"],
                        filters: [],
                        timeDimensions: [],
                        order: { "WOS_ON_FORECAST.current_wos": "asc" },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "target_wos",
                    title: "Target WOS",
                    type: "number",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "120px",
                    align: "right",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["WOS_ON_FORECAST.total_records"],
                        dimensions: ["WOS_ON_FORECAST.target_wos"],
                        filters: [],
                        timeDimensions: [],
                        order: { "WOS_ON_FORECAST.target_wos": "asc" },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "deviation",
                    title: "Deviation",
                    type: "number",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "120px",
                    align: "right",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["WOS_ON_FORECAST.total_records"],
                        dimensions: ["WOS_ON_FORECAST.deviation"],
                        filters: [],
                        timeDimensions: [],
                        order: { "WOS_ON_FORECAST.deviation": "asc" },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "forecast",
                    title: "Forecast",
                    type: "number",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "120px",
                    align: "right",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["WOS_ON_FORECAST.total_records"],
                        dimensions: ["WOS_ON_FORECAST.forecast"],
                        filters: [],
                        timeDimensions: [],
                        order: { "WOS_ON_FORECAST.forecast": "asc" },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "whi_quantity",
                    title: "WHI Quantity",
                    type: "number",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "140px",
                    align: "right",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["WOS_ON_FORECAST.total_records"],
                        dimensions: ["WOS_ON_FORECAST.whi_quantity"],
                        filters: [],
                        timeDimensions: [],
                        order: { "WOS_ON_FORECAST.whi_quantity": "asc" },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "status",
                    title: "Status",
                    type: "badge",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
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
                          value: "Overstock",
                          style: {
                            backgroundColor: "#f0fdf4",
                            textColor: "#16a34a",
                            fontWeight: "semibold",
                          },
                        },
                        {
                          operator: "equals",
                          value: "Normal",
                          style: {
                            backgroundColor: "#eff6ff",
                            textColor: "#2563eb",
                            fontWeight: "semibold",
                          },
                        },
                      ],
                    },
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["WOS_ON_FORECAST.total_records"],
                        dimensions: ["WOS_ON_FORECAST.status"],
                        filters: [],
                        timeDimensions: [],
                        order: { "WOS_ON_FORECAST.status": "asc" },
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
                emptyMessage: "No WOS on forecast data found",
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
            },
            size: "lg",
            data: [
              {
                source: "cube",
                cubeQuery: {
                  measures: [],
                  dimensions: [
                    "WOS_ON_FORECAST.az_sku",
                    "WOS_ON_FORECAST.current_wos",
                    "WOS_ON_FORECAST.target_wos",
                    "WOS_ON_FORECAST.deviation",
                    "WOS_ON_FORECAST.forecast",
                    "WOS_ON_FORECAST.whi_quantity",
                    "WOS_ON_FORECAST.status",
                  ],
                  filters: [],
                  timeDimensions: [],
                  order: { "WOS_ON_FORECAST.az_sku": "asc" },
                  limit: 1000,
                },
              },
            ],
          },
        },
        position: { x: 0, y: 0, width: 2.4, height: 1.04 },
        isResizable: true,
        isDraggable: true,
        isEditable: true,
      },
      {
        id: "chart-open-orders",
        type: "number",
        title: "Open Orders",
        description: "Committed demand pending supply",
        config: {
          hideTitle: false,
          appearance: {
            style: "seamless",
            borderStyle: "curved",
          },
          numberConfig: {
            title: "Open Orders",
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
              name: "walmart",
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
              source: "cube",
              cubeQuery: {
                measures: ["OPEN_SALES_ORDERS.total_quantity"],
                dimensions: [],
                filters: [
                  {
                    values: ["Walmart"],
                    member: "OPEN_SALES_ORDERS.customer_name",
                    operator: "contains",
                  },
                ],
                timeDimensions: [],
                order: {},
                limit: 1000,
                dataElement: "OPEN_SALES_ORDERS.total_quantity",
              },
            },
          ],
          drilldownConfig: {
            enabled: true,
            title: "Open Orders Details",
            description: "Detailed breakdown of open sales orders",
            chartType: "data-table",
            config: {
              dataTableConfig: {
                title: "Open Orders Details",
                subtitle:
                  '<span style="display:inline-block;width:8px;height:8px;border-radius:50%;background-color:#EF4444;margin:0 4px"></span>RED (Critical shortage) <span style="display:inline-block;width:8px;height:8px;border-radius:50%;background-color:#F97316;margin:0 4px"></span>ORANGE (Warning level) <span style="display:inline-block;width:8px;height:8px;border-radius:50%;background-color:#EAB308;margin:0 4px"></span>BELOW CUSTOMER RECOMMENDATION (Below recommended levels) <span style="display:inline-block;width:8px;height:8px;border-radius:50%;background-color:#22C55E;margin:0 4px"></span>OKAY (Adequate stock)',
                columns: [
                  {
                    key: "sales_order_item_id",
                    title: "Sales Order Item ID",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "180px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["OPEN_SALES_ORDERS.total_records"],
                        dimensions: ["OPEN_SALES_ORDERS.sales_order_item_id"],
                        filters: [
                          {
                            values: ["Walmart"],
                            member: "OPEN_SALES_ORDERS.customer_name",
                            operator: "contains",
                          },
                        ],
                        timeDimensions: [],
                        order: {
                          "OPEN_SALES_ORDERS.sales_order_item_id": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "customer_name",
                    title: "Customer Name",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "120px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["OPEN_SALES_ORDERS.total_records"],
                        dimensions: ["OPEN_SALES_ORDERS.customer_name"],
                        filters: [
                          {
                            values: ["Walmart"],
                            member: "OPEN_SALES_ORDERS.customer_name",
                            operator: "contains",
                          },
                        ],
                        timeDimensions: [],
                        order: { "OPEN_SALES_ORDERS.customer_name": "asc" },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "sku",
                    title: "SKU",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "100px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["OPEN_SALES_ORDERS.total_records"],
                        dimensions: ["OPEN_SALES_ORDERS.sku"],
                        filters: [
                          {
                            values: ["Walmart"],
                            member: "OPEN_SALES_ORDERS.customer_name",
                            operator: "contains",
                          },
                        ],
                        timeDimensions: [],
                        order: { "OPEN_SALES_ORDERS.sku": "asc" },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "quantity",
                    title: "Quantity",
                    type: "number",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "120px",
                    align: "right",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["OPEN_SALES_ORDERS.total_records"],
                        dimensions: ["OPEN_SALES_ORDERS.quantity"],
                        filters: [
                          {
                            values: ["Walmart"],
                            member: "OPEN_SALES_ORDERS.customer_name",
                            operator: "contains",
                          },
                        ],
                        timeDimensions: [],
                        order: { "OPEN_SALES_ORDERS.quantity": "asc" },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "order_date",
                    title: "Order Date",
                    type: "date",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "120px",
                    align: "center",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["OPEN_SALES_ORDERS.total_records"],
                        dimensions: ["OPEN_SALES_ORDERS.order_date"],
                        filters: [
                          {
                            values: ["Walmart"],
                            member: "OPEN_SALES_ORDERS.customer_name",
                            operator: "contains",
                          },
                        ],
                        timeDimensions: [],
                        order: { "OPEN_SALES_ORDERS.order_date": "desc" },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "expected_shipment_date",
                    title: "Expected Shipment Date",
                    type: "date",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "160px",
                    align: "center",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["OPEN_SALES_ORDERS.total_records"],
                        dimensions: [
                          "OPEN_SALES_ORDERS.expected_shipment_date",
                        ],
                        filters: [
                          {
                            values: ["Walmart"],
                            member: "OPEN_SALES_ORDERS.customer_name",
                            operator: "contains",
                          },
                        ],
                        timeDimensions: [],
                        order: {
                          "OPEN_SALES_ORDERS.expected_shipment_date": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "status",
                    title: "Status",
                    type: "badge",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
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
                          value: "Pending",
                          style: {
                            backgroundColor: "#fef3c7",
                            textColor: "#d97706",
                            fontWeight: "semibold",
                          },
                        },
                        {
                          operator: "equals",
                          value: "Confirmed",
                          style: {
                            backgroundColor: "#d1fae5",
                            textColor: "#059669",
                            fontWeight: "semibold",
                          },
                        },
                        {
                          operator: "equals",
                          value: "In Progress",
                          style: {
                            backgroundColor: "#dbeafe",
                            textColor: "#2563eb",
                            fontWeight: "semibold",
                          },
                        },
                        {
                          operator: "equals",
                          value: "Cancelled",
                          style: {
                            backgroundColor: "#fee2e2",
                            textColor: "#dc2626",
                            fontWeight: "semibold",
                          },
                        },
                      ],
                    },
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["OPEN_SALES_ORDERS.total_records"],
                        dimensions: ["OPEN_SALES_ORDERS.status"],
                        filters: [
                          {
                            values: ["Walmart"],
                            member: "OPEN_SALES_ORDERS.customer_name",
                            operator: "contains",
                          },
                        ],
                        timeDimensions: [],
                        order: { "OPEN_SALES_ORDERS.status": "asc" },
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
                emptyMessage: "No open orders found",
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
            },
            size: "lg",
            data: [
              {
                source: "cube",
                cubeQuery: {
                  measures: [],
                  filters: [
                    {
                      values: ["Walmart"],
                      member: "OPEN_SALES_ORDERS.customer_name",
                      operator: "contains",
                    },
                  ],
                  dimensions: [
                    "OPEN_SALES_ORDERS.sales_order_item_id",
                    "OPEN_SALES_ORDERS.customer_name",
                    "OPEN_SALES_ORDERS.sku",
                    "OPEN_SALES_ORDERS.quantity",
                    "OPEN_SALES_ORDERS.order_date",
                    "OPEN_SALES_ORDERS.expected_shipment_date",
                    "OPEN_SALES_ORDERS.status",
                  ],
                  timeDimensions: [],
                  order: { "OPEN_SALES_ORDERS.order_date": "desc" },
                  limit: 1000,
                },
              },
            ],
          },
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
              name: "receipts",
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
                measures: ["WEEKLY_RECEIPTS.total_quantity"],
                dimensions: [],
                filters: [
                  {
                    values: ["Walmart"],
                    member: "WEEKLY_RECEIPTS.customer_name",
                    operator: "contains",
                  },
                  {
                    member: "WEEKLY_RECEIPTS.bill_status",
                    operator: "equals",
                    values: ["Draft", "Open"],
                  },
                ],
                timeDimensions: [],
                order: {},
                limit: 1000,
                dataElement: "WEEKLY_RECEIPTS.total_quantity",
              },
            },
          ],
          drilldownConfig: {
            enabled: true,
            title: "Weekly Receipts Expected Details",
            description:
              "Detailed breakdown of expected weekly receipts from suppliers",
            chartType: "data-table",
            config: {
              dataTableConfig: {
                title: "Weekly Receipts Expected Details",
                subtitle: "ETA from suppliers this week",
                columns: [
                  {
                    key: "vendor_name",
                    title: "Vendor Name",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "150px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["WEEKLY_RECEIPTS.total_records"],
                        dimensions: ["WEEKLY_RECEIPTS.vendor_name"],
                        filters: [
                          {
                            values: ["Walmart"],
                            member: "WEEKLY_RECEIPTS.customer_name",
                            operator: "contains",
                          },
                          {
                            member: "WEEKLY_RECEIPTS.bill_status",
                            operator: "equals",
                            values: ["Draft", "Open"],
                          },
                        ],
                        timeDimensions: [],
                        order: { "WEEKLY_RECEIPTS.vendor_name": "asc" },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "sku_name",
                    title: "SKU Name",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "120px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["WEEKLY_RECEIPTS.total_records"],
                        dimensions: ["WEEKLY_RECEIPTS.sku_name"],
                        filters: [
                          {
                            values: ["Walmart"],
                            member: "WEEKLY_RECEIPTS.customer_name",
                            operator: "contains",
                          },
                          {
                            member: "WEEKLY_RECEIPTS.bill_status",
                            operator: "equals",
                            values: ["Draft", "Open"],
                          },
                        ],
                        timeDimensions: [],
                        order: { "WEEKLY_RECEIPTS.sku_name": "asc" },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "expected_quantity",
                    title: "Expected Quantity",
                    type: "number",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "150px",
                    align: "right",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["WEEKLY_RECEIPTS.total_records"],
                        dimensions: ["WEEKLY_RECEIPTS.expected_quantity"],
                        filters: [
                          {
                            values: ["Walmart"],
                            member: "WEEKLY_RECEIPTS.customer_name",
                            operator: "contains",
                          },
                          {
                            member: "WEEKLY_RECEIPTS.bill_status",
                            operator: "equals",
                            values: ["Draft", "Open"],
                          },
                        ],
                        timeDimensions: [],
                        order: { "WEEKLY_RECEIPTS.expected_quantity": "desc" },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "eta",
                    title: "ETA",
                    type: "date",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "120px",
                    align: "center",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["WEEKLY_RECEIPTS.total_records"],
                        dimensions: ["WEEKLY_RECEIPTS.eta"],
                        filters: [
                          {
                            values: ["Walmart"],
                            member: "WEEKLY_RECEIPTS.customer_name",
                            operator: "contains",
                          },
                          {
                            member: "WEEKLY_RECEIPTS.bill_status",
                            operator: "equals",
                            values: ["Draft", "Open"],
                          },
                        ],
                        timeDimensions: [],
                        order: { "WEEKLY_RECEIPTS.eta": "asc" },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "vessel",
                    title: "Vessel",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "120px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["WEEKLY_RECEIPTS.total_records"],
                        dimensions: ["WEEKLY_RECEIPTS.vessel"],
                        filters: [
                          {
                            values: ["Walmart"],
                            member: "WEEKLY_RECEIPTS.customer_name",
                            operator: "contains",
                          },
                          {
                            member: "WEEKLY_RECEIPTS.bill_status",
                            operator: "equals",
                            values: ["Draft", "Open"],
                          },
                        ],
                        timeDimensions: [],
                        order: { "WEEKLY_RECEIPTS.vessel": "asc" },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "bill_status",
                    title: "Bill Status",
                    type: "badge",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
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
                          value: "Draft",
                          style: {
                            backgroundColor: "#fef3c7",
                            textColor: "#d97706",
                            fontWeight: "semibold",
                          },
                        },
                        {
                          operator: "equals",
                          value: "Open",
                          style: {
                            backgroundColor: "#d1fae5",
                            textColor: "#059669",
                            fontWeight: "semibold",
                          },
                        },
                        {
                          operator: "equals",
                          value: "Closed",
                          style: {
                            backgroundColor: "#e5e7eb",
                            textColor: "#6b7280",
                            fontWeight: "semibold",
                          },
                        },
                      ],
                    },
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["WEEKLY_RECEIPTS.total_records"],
                        dimensions: ["WEEKLY_RECEIPTS.bill_status"],
                        filters: [
                          {
                            values: ["Walmart"],
                            member: "WEEKLY_RECEIPTS.customer_name",
                            operator: "contains",
                          },
                          {
                            member: "WEEKLY_RECEIPTS.bill_status",
                            operator: "equals",
                            values: ["Draft", "Open"],
                          },
                        ],
                        timeDimensions: [],
                        order: { "WEEKLY_RECEIPTS.bill_status": "asc" },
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
                emptyMessage: "No weekly receipts foun",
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
            },
            size: "lg",
            data: [
              {
                source: "cube",
                cubeQuery: {
                  measures: [],
                  filters: [
                    {
                      values: ["Walmart"],
                      member: "WEEKLY_RECEIPTS.customer_name",
                      operator: "contains",
                    },
                    {
                      member: "WEEKLY_RECEIPTS.bill_status",
                      operator: "equals",
                      values: ["Draft", "Open"],
                    },
                  ],
                  dimensions: [
                    "WEEKLY_RECEIPTS.vendor_name",
                    "WEEKLY_RECEIPTS.sku_name",
                    "WEEKLY_RECEIPTS.expected_quantity",
                    "WEEKLY_RECEIPTS.eta",
                    "WEEKLY_RECEIPTS.vessel",
                    "WEEKLY_RECEIPTS.bill_status",
                  ],
                  timeDimensions: [],
                  order: { "WEEKLY_RECEIPTS.eta": "asc" },
                  limit: 1000,
                },
              },
            ],
          },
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
              name: "water",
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
              source: "cube",
              cubeQuery: {
                measures: ["WEEKLY_RECEIPTS.total_quantity"],
                dimensions: [],
                filters: [
                  {
                    values: ["Walmart"],
                    member: "WEEKLY_RECEIPTS.customer_name",
                    operator: "contains",
                  },
                  {
                    member: "WEEKLY_RECEIPTS.bill_status",
                    operator: "equals",
                    values: ["Draft"],
                  },
                ],
                timeDimensions: [],
                order: {},
                limit: 1000,
                dataElement: "WEEKLY_RECEIPTS.total_quantity",
              },
            },
          ],
          drilldownConfig: {
            enabled: true,
            title: "On Water Inventory Details",
            description:
              "Detailed breakdown of on water inventory goods shipped but not yet delivered",
            chartType: "data-table",
            config: {
              dataTableConfig: {
                title: "On Water Inventory Details",
                subtitle: "Goods shipped, not yet delivered",
                columns: [
                  {
                    key: "vendor_name",
                    title: "Vendor Name",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "150px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["WEEKLY_RECEIPTS.total_records"],
                        dimensions: ["WEEKLY_RECEIPTS.vendor_name"],
                        filters: [
                          {
                            values: ["Walmart"],
                            member: "WEEKLY_RECEIPTS.customer_name",
                            operator: "contains",
                          },
                          {
                            member: "WEEKLY_RECEIPTS.bill_status",
                            operator: "equals",
                            values: ["Draft"],
                          },
                        ],
                        timeDimensions: [],
                        order: { "WEEKLY_RECEIPTS.vendor_name": "asc" },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "sku_name",
                    title: "SKU Name",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "120px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["WEEKLY_RECEIPTS.total_records"],
                        dimensions: ["WEEKLY_RECEIPTS.sku_name"],
                        filters: [
                          {
                            values: ["Walmart"],
                            member: "WEEKLY_RECEIPTS.customer_name",
                            operator: "contains",
                          },
                          {
                            member: "WEEKLY_RECEIPTS.bill_status",
                            operator: "equals",
                            values: ["Draft"],
                          },
                        ],
                        timeDimensions: [],
                        order: { "WEEKLY_RECEIPTS.sku_name": "asc" },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "expected_quantity",
                    title: "Expected Quantity",
                    type: "number",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "150px",
                    align: "right",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["WEEKLY_RECEIPTS.total_records"],
                        dimensions: ["WEEKLY_RECEIPTS.expected_quantity"],
                        filters: [
                          {
                            values: ["Walmart"],
                            member: "WEEKLY_RECEIPTS.customer_name",
                            operator: "contains",
                          },
                          {
                            member: "WEEKLY_RECEIPTS.bill_status",
                            operator: "equals",
                            values: ["Draft"],
                          },
                        ],
                        timeDimensions: [],
                        order: { "WEEKLY_RECEIPTS.expected_quantity": "desc" },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "eta",
                    title: "ETA",
                    type: "date",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "120px",
                    align: "center",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["WEEKLY_RECEIPTS.total_records"],
                        dimensions: ["WEEKLY_RECEIPTS.eta"],
                        filters: [
                          {
                            values: ["Walmart"],
                            member: "WEEKLY_RECEIPTS.customer_name",
                            operator: "contains",
                          },
                          {
                            member: "WEEKLY_RECEIPTS.bill_status",
                            operator: "equals",
                            values: ["Draft"],
                          },
                        ],
                        timeDimensions: [],
                        order: { "WEEKLY_RECEIPTS.eta": "asc" },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "vessel",
                    title: "Vessel",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "120px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["WEEKLY_RECEIPTS.total_records"],
                        dimensions: ["WEEKLY_RECEIPTS.vessel"],
                        filters: [
                          {
                            values: ["Walmart"],
                            member: "WEEKLY_RECEIPTS.customer_name",
                            operator: "contains",
                          },
                          {
                            member: "WEEKLY_RECEIPTS.bill_status",
                            operator: "equals",
                            values: ["Draft"],
                          },
                        ],
                        timeDimensions: [],
                        order: { "WEEKLY_RECEIPTS.vessel": "asc" },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "bill_status",
                    title: "Bill Status",
                    type: "badge",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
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
                          value: "Draft",
                          style: {
                            backgroundColor: "#fef3c7",
                            textColor: "#d97706",
                            fontWeight: "semibold",
                          },
                        },
                        {
                          operator: "equals",
                          value: "Open",
                          style: {
                            backgroundColor: "#d1fae5",
                            textColor: "#059669",
                            fontWeight: "semibold",
                          },
                        },
                        {
                          operator: "equals",
                          value: "Closed",
                          style: {
                            backgroundColor: "#e5e7eb",
                            textColor: "#6b7280",
                            fontWeight: "semibold",
                          },
                        },
                      ],
                    },
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["WEEKLY_RECEIPTS.total_records"],
                        dimensions: ["WEEKLY_RECEIPTS.bill_status"],
                        filters: [
                          {
                            values: ["Walmart"],
                            member: "WEEKLY_RECEIPTS.customer_name",
                            operator: "contains",
                          },
                          {
                            member: "WEEKLY_RECEIPTS.bill_status",
                            operator: "equals",
                            values: ["Draft"],
                          },
                        ],
                        timeDimensions: [],
                        order: { "WEEKLY_RECEIPTS.bill_status": "asc" },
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
                emptyMessage: "No on water inventory found",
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
            },
            size: "lg",
            data: [
              {
                source: "cube",
                cubeQuery: {
                  measures: [],
                  filters: [
                    {
                      values: ["Walmart"],
                      member: "WEEKLY_RECEIPTS.customer_name",
                      operator: "contains",
                    },
                    {
                      member: "WEEKLY_RECEIPTS.bill_status",
                      operator: "equals",
                      values: ["Draft"],
                    },
                  ],
                  dimensions: [
                    "WEEKLY_RECEIPTS.vendor_name",
                    "WEEKLY_RECEIPTS.sku_name",
                    "WEEKLY_RECEIPTS.expected_quantity",
                    "WEEKLY_RECEIPTS.eta",
                    "WEEKLY_RECEIPTS.vessel",
                    "WEEKLY_RECEIPTS.bill_status",
                  ],
                  timeDimensions: [],
                  order: { "WEEKLY_RECEIPTS.eta": "asc" },
                  limit: 1000,
                },
              },
            ],
          },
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
              name: "error",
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
              source: "cube",
              cubeQuery: {
                measures: ["STOCK_STATUS_ALERT.total_records"],
                dimensions: [],
                filters: [],
                timeDimensions: [],
                order: {},
                limit: 1000,
                dataElement: "STOCK_STATUS_ALERT.total_records",
              },
            },
          ],
          drilldownConfig: {
            enabled: true,
            title: "Stock Status Alert Details",
            description:
              "Detailed breakdown of stock status alerts requiring attention",
            chartType: "data-table",
            config: {
              dataTableConfig: {
                title: "Stock Status Alert Details",
                subtitle:
                  '<span style="display:inline-block;width:8px;height:8px;border-radius:50%;background-color:#EF4444;margin:0 4px"></span>RED (Critical shortage) <span style="display:inline-block;width:8px;height:8px;border-radius:50%;background-color:#F97316;margin:0 4px"></span>ORANGE (Warning level) <span style="display:inline-block;width:8px;height:8px;border-radius:50%;background-color:#EAB308;margin:0 4px"></span>BELOW CUSTOMER RECOMMENDATION (Below recommended levels) <span style="display:inline-block;width:8px;height:8px;border-radius:50%;background-color:#22C55E;margin:0 4px"></span>OKAY (Adequate stock)',
                columns: [
                  {
                    key: "az_sku",
                    title: "AZ SKU",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "120px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["STOCK_STATUS_ALERT.total_records"],
                        dimensions: ["STOCK_STATUS_ALERT.az_sku"],
                        filters: [],
                        timeDimensions: [],
                        order: { "STOCK_STATUS_ALERT.az_sku": "asc" },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "status",
                    title: "Status",
                    type: "badge",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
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
                          value: "Overstock",
                          style: {
                            backgroundColor: "#f0fdf4",
                            textColor: "#16a34a",
                            fontWeight: "semibold",
                          },
                        },
                        {
                          operator: "equals",
                          value: "Normal",
                          style: {
                            backgroundColor: "#eff6ff",
                            textColor: "#2563eb",
                            fontWeight: "semibold",
                          },
                        },
                        {
                          operator: "equals",
                          value: "Action Required",
                          style: {
                            backgroundColor: "#fef2f2",
                            textColor: "#dc2626",
                            fontWeight: "bold",
                          },
                        },
                      ],
                    },
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["STOCK_STATUS_ALERT.total_records"],
                        dimensions: ["STOCK_STATUS_ALERT.status"],
                        filters: [],
                        timeDimensions: [],
                        order: { "STOCK_STATUS_ALERT.status": "asc" },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "current_wos",
                    title: "Current WOS",
                    type: "number",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "120px",
                    align: "right",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["STOCK_STATUS_ALERT.total_records"],
                        dimensions: ["STOCK_STATUS_ALERT.current_wos"],
                        filters: [],
                        timeDimensions: [],
                        order: { "STOCK_STATUS_ALERT.current_wos": "asc" },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "shortfall",
                    title: "Shortfall",
                    type: "number",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "120px",
                    align: "right",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["STOCK_STATUS_ALERT.total_records"],
                        dimensions: ["STOCK_STATUS_ALERT.shortfall"],
                        filters: [],
                        timeDimensions: [],
                        order: { "STOCK_STATUS_ALERT.shortfall": "desc" },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "target_wos",
                    title: "Target WOS",
                    type: "number",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "120px",
                    align: "right",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["STOCK_STATUS_ALERT.total_records"],
                        dimensions: ["STOCK_STATUS_ALERT.target_wos"],
                        filters: [],
                        timeDimensions: [],
                        order: { "STOCK_STATUS_ALERT.target_wos": "asc" },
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
                emptyMessage: "No stock status alerts found",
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
            },
            size: "lg",
            data: [
              {
                source: "cube",
                cubeQuery: {
                  measures: [],
                  dimensions: [
                    "STOCK_STATUS_ALERT.az_sku",
                    "STOCK_STATUS_ALERT.status",
                    "STOCK_STATUS_ALERT.current_wos",
                    "STOCK_STATUS_ALERT.shortfall",
                    "STOCK_STATUS_ALERT.target_wos",
                  ],
                  filters: [],
                  timeDimensions: [],
                  order: { "STOCK_STATUS_ALERT.shortfall": "desc" },
                  limit: 1000,
                },
              },
            ],
          },
        },
        position: { x: 9.6, y: 0, width: 2.4, height: 1.04 },
        isResizable: true,
        isDraggable: true,
        isEditable: true,
      },
      {
        id: "chart-weekly-shipment-matrix",
        type: "forecasting-table",
        title: "Weekly Shipment Matrix",
        description: "Total container shipments by item type and week",
        config: {
          hideTitle: false,
          appearance: {
            style: "seamless",
            borderStyle: "curved",
          },
          forecastingTableConfig: {
            title: "Weekly Shipment Matrix",
            subtitle: "Total Container (Weekly Receipts)",
            titleIcon: {
              name: "package",
              color: "#6B7280",
              size: 20,
            },
            data: [], // Empty - data comes from cube query
            mainColumns: [
              {
                key: "item_type",
                title: "Item Type",
                type: "text",
                sortable: true,
                filterable: false,
                width: "200px",
                align: "left",
              },
            ],
            expandable: false, // No row expansion - values shown directly in parent row
            queries: {
              mainDataQuery: {
                id: "shipment-matrix-main",
                description: "Weekly shipment data by item type",
                source: "cube",
                cubeQuery: {
                  dimensions: [
                    "WEEKWISE_CAL.item_type",
                    "WEEKWISE_CAL.wm_yr_wk_nbr",
                  ],
                  measures: [
                    "WEEKWISE_CAL.total_container_weekly_receipts_measure",
                  ],
                  filters: [
                    {
                      member: "WEEKWISE_CAL.customer_name",
                      operator: "equals",
                      values: ["Walmart Inc."],
                    },
                  ],
                  timeDimensions: [],
                  order: {
                    "WEEKWISE_CAL.item_type": "asc",
                    "WEEKWISE_CAL.wm_yr_wk_nbr": "asc",
                  },
                },
              },
            },
            exportConfig: {
              enabled: true,
              buttonText: "Export",
              buttonIcon: "download",
              filename: "weekly-shipment-matrix",
              fileFormat: "csv",
            },
            copyConfig: {
              enabled: true,
              buttonText: "Copy",
              buttonIcon: "copy",
              includeHeaders: true,
              format: "csv",
            },
            drilldownConfig: {
              enabled: true,
              title: "Weekly Shipment Details",
              description: "Detailed view of shipments for the selected cell",
              chartType: "data-table",
              config: {
                dataTableConfig: {
                  columns: [
                    {
                      key: "WEEKWISE_CAL_W0_FILTER.item_type",
                      title: "Item Type",
                      type: "text",
                      sortable: true,
                      width: "150px",
                      align: "left",
                    },
                    {
                      key: "WEEKWISE_CAL_W0_FILTER.wm_item_nbr",
                      title: "Item Number",
                      type: "text",
                      sortable: true,
                      width: "120px",
                      align: "left",
                    },
                    {
                      key: "WEEKWISE_CAL_W0_FILTER.sku",
                      title: "SKU",
                      type: "text",
                      sortable: true,
                      width: "150px",
                      align: "left",
                    },
                    {
                      key: "WEEKWISE_CAL_W0_FILTER.vendor_id",
                      title: "Vendor ID",
                      type: "text",
                      sortable: true,
                      width: "120px",
                      align: "left",
                    },
                    {
                      key: "WEEKWISE_CAL_W0_FILTER.wm_yr_wk_nbr",
                      title: "Week",
                      type: "text",
                      sortable: true,
                      width: "100px",
                      align: "center",
                    },
                    {
                      key: "WEEKWISE_CAL_W0_FILTER.total_container_weekly_receipts_measure",
                      title: "Total Containers",
                      type: "number",
                      sortable: true,
                      width: "150px",
                      align: "right",
                    },
                  ],
                  sortable: true,
                  filterable: true,
                },
              },
              query: {
                source: "cube",
                cubeQuery: {
                  dimensions: [
                    "WEEKWISE_CAL_W0_FILTER.item_type",
                    "WEEKWISE_CAL_W0_FILTER.wm_item_nbr",
                    "WEEKWISE_CAL_W0_FILTER.sku",
                    "WEEKWISE_CAL_W0_FILTER.wm_yr_wk_nbr",
                    "WEEKWISE_CAL_W0_FILTER.vendor_id",
                  ],
                  measures: [
                    "WEEKWISE_CAL_W0_FILTER.total_container_weekly_receipts_measure",
                  ],
                  filters: [],
                  order: {
                    "WEEKWISE_CAL_W0_FILTER.total_container_weekly_receipts_measure":
                      "desc",
                  },
                  limit: 1000,
                },
              },
              onBuildFilters: (context) => {
                const { row, weekNumber } = context;
                const itemType =
                  row.mainData?.item_type ||
                  row.mainData?.["WEEKWISE_CAL.item_type"];

                const filters: Array<{
                  member: string;
                  operator: string;
                  values?: string[];
                }> = [];

                // Add item type filter
                if (itemType) {
                  filters.push({
                    member: "WEEKWISE_CAL_W0_FILTER.item_type",
                    operator: "equals",
                    values: [itemType],
                  });
                }

                // Add week number filter
                if (weekNumber) {
                  filters.push({
                    member: "WEEKWISE_CAL_W0_FILTER.wm_yr_wk_nbr",
                    operator: "equals",
                    values: [weekNumber],
                  });
                }

                // Filter for values greater than 0
                filters.push({
                  member:
                    "WEEKWISE_CAL_W0_FILTER.total_container_weekly_receipts_measure",
                  operator: "gt",
                  values: ["0"],
                });

                return filters;
              },
            },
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
        position: { x: 0, y: 1.2, width: 12, height: 3.0 },
        isResizable: true,
        isDraggable: true,
        isEditable: true,
      },
      {
        id: "chart-on-water-matrix",
        type: "forecasting-table",
        title: "On Water Container Matrix",
        description: "Total container on water by item type and week",
        config: {
          hideTitle: false,
          appearance: {
            style: "seamless",
            borderStyle: "curved",
          },
          forecastingTableConfig: {
            title: "On Water Container Matrix",
            subtitle: "Total Container (On Water)",
            titleIcon: {
              name: "package",
              color: "#6B7280",
              size: 20,
            },
            data: [], // Empty - data comes from cube query
            mainColumns: [
              {
                key: "item_type",
                title: "Item Type",
                type: "text",
                sortable: true,
                filterable: false,
                width: "200px",
                align: "left",
              },
            ],
            expandable: false, // No row expansion - values shown directly in parent row
            queries: {
              mainDataQuery: {
                id: "on-water-matrix-main",
                description: "Weekly on water data by item type",
                source: "cube",
                cubeQuery: {
                  dimensions: [
                    "WEEKWISE_CAL.item_type",
                    "WEEKWISE_CAL.wm_yr_wk_nbr",
                  ],
                  measures: [
                    "WEEKWISE_CAL.total_container_on_water_receipts_measure",
                  ],
                  filters: [
                    {
                      member: "WEEKWISE_CAL.customer_name",
                      operator: "equals",
                      values: ["Walmart Inc."],
                    },
                  ],
                  timeDimensions: [],
                  order: {
                    "WEEKWISE_CAL.item_type": "asc",
                    "WEEKWISE_CAL.wm_yr_wk_nbr": "asc",
                  },
                },
              },
            },
            exportConfig: {
              enabled: true,
              buttonText: "Export",
              buttonIcon: "download",
              filename: "on-water-container-matrix",
              fileFormat: "csv",
            },
            copyConfig: {
              enabled: true,
              buttonText: "Copy",
              buttonIcon: "copy",
              includeHeaders: true,
              format: "csv",
            },
            drilldownConfig: {
              enabled: true,
              title: "On Water Container Details",
              description:
                "Detailed view of on water containers for the selected cell",
              chartType: "data-table",
              config: {
                dataTableConfig: {
                  columns: [
                    {
                      key: "WEEKWISE_CAL_W0_FILTER.item_type",
                      title: "Item Type",
                      type: "text",
                      sortable: true,
                      width: "150px",
                      align: "left",
                    },
                    {
                      key: "WEEKWISE_CAL_W0_FILTER.wm_item_nbr",
                      title: "Item Number",
                      type: "text",
                      sortable: true,
                      width: "120px",
                      align: "left",
                    },
                    {
                      key: "WEEKWISE_CAL_W0_FILTER.sku",
                      title: "SKU",
                      type: "text",
                      sortable: true,
                      width: "150px",
                      align: "left",
                    },
                    {
                      key: "WEEKWISE_CAL_W0_FILTER.vendor_id",
                      title: "Vendor ID",
                      type: "text",
                      sortable: true,
                      width: "120px",
                      align: "left",
                    },
                    {
                      key: "WEEKWISE_CAL_W0_FILTER.wm_yr_wk_nbr",
                      title: "Week",
                      type: "text",
                      sortable: true,
                      width: "100px",
                      align: "center",
                    },
                    {
                      key: "WEEKWISE_CAL_W0_FILTER.total_container_on_water_receipts_measure",
                      title: "Total Containers (On Water)",
                      type: "number",
                      sortable: true,
                      width: "180px",
                      align: "right",
                    },
                  ],
                  sortable: true,
                  filterable: true,
                },
              },
              query: {
                source: "cube",
                cubeQuery: {
                  dimensions: [
                    "WEEKWISE_CAL_W0_FILTER.item_type",
                    "WEEKWISE_CAL_W0_FILTER.wm_item_nbr",
                    "WEEKWISE_CAL_W0_FILTER.sku",
                    "WEEKWISE_CAL_W0_FILTER.wm_yr_wk_nbr",
                    "WEEKWISE_CAL_W0_FILTER.vendor_id",
                  ],
                  measures: [
                    "WEEKWISE_CAL_W0_FILTER.total_container_on_water_receipts_measure",
                  ],
                  filters: [],
                  order: {
                    "WEEKWISE_CAL_W0_FILTER.total_container_on_water_receipts_measure":
                      "desc",
                  },
                  limit: 1000,
                },
              },
              onBuildFilters: (context) => {
                const { row, weekNumber } = context;
                const itemType =
                  row.mainData?.item_type ||
                  row.mainData?.["WEEKWISE_CAL.item_type"];

                const filters: Array<{
                  member: string;
                  operator: string;
                  values?: string[];
                }> = [];

                // Add item type filter
                if (itemType) {
                  filters.push({
                    member: "WEEKWISE_CAL_W0_FILTER.item_type",
                    operator: "equals",
                    values: [itemType],
                  });
                }

                // Add week number filter
                if (weekNumber) {
                  filters.push({
                    member: "WEEKWISE_CAL_W0_FILTER.wm_yr_wk_nbr",
                    operator: "equals",
                    values: [weekNumber],
                  });
                }

                // Filter for values greater than 0
                filters.push({
                  member:
                    "WEEKWISE_CAL_W0_FILTER.total_container_on_water_receipts_measure",
                  operator: "gt",
                  values: ["0"],
                });

                return filters;
              },
            },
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
          data: [
            {
              source: "cube",
              cubeQuery: {
                dimensions: [
                  "WEEKWISE_CAL.item_type",
                  "WEEKWISE_CAL.wm_yr_wk_nbr",
                ],
                measures: [
                  "WEEKWISE_CAL.total_container_on_water_receipts_measure",
                ],
                filters: [
                  {
                    member: "WEEKWISE_CAL.customer_name",
                    operator: "equals",
                    values: ["Walmart Inc."],
                  },
                ],
                timeDimensions: [],
                order: {
                  "WEEKWISE_CAL.item_type": "asc",
                  "WEEKWISE_CAL.wm_yr_wk_nbr": "asc",
                },
              },
            },
          ],
        },
        position: { x: 0, y: 4.7, width: 12, height: 3.0 },
        isResizable: true,
        isDraggable: true,
        isEditable: true,
      },
      {
        id: "chart-on-water-matrix-2",
        type: "forecasting-table",
        title: "Total Container (Recommendations)",
        description: "Total container recommendations by item type and week",
        config: {
          hideTitle: false,
          appearance: {
            style: "seamless",
            borderStyle: "curved",
          },
          forecastingTableConfig: {
            title: "Total Container (Recommendations)",
            subtitle: "Total Container (Recommendations)",
            titleIcon: {
              name: "package",
              color: "#6B7280",
              size: 20,
            },
            data: [], // Empty - data comes from cube query
            mainColumns: [
              {
                key: "item_type",
                title: "Item Type",
                type: "text",
                sortable: true,
                filterable: false,
                width: "200px",
                align: "left",
              },
            ],
            expandable: false, // No row expansion - values shown directly in parent row
            queries: {
              mainDataQuery: {
                id: "on-water-matrix-main-2",
                description: "Weekly recommendations data by item type",
                source: "cube",
                cubeQuery: {
                  dimensions: [
                    "WEEKWISE_CAL.item_type",
                    "WEEKWISE_CAL.wm_yr_wk_nbr",
                  ],
                  measures: [
                    "WEEKWISE_CAL.total_container_incoming_recommendation_measure",
                  ],
                  filters: [
                    {
                      member: "WEEKWISE_CAL.customer_name",
                      operator: "equals",
                      values: ["Walmart Inc."],
                    },
                  ],
                  timeDimensions: [],
                  order: {
                    "WEEKWISE_CAL.item_type": "asc",
                    "WEEKWISE_CAL.wm_yr_wk_nbr": "asc",
                  },
                },
              },
            },
            exportConfig: {
              enabled: true,
              buttonText: "Export",
              buttonIcon: "download",
              filename: "total-container-recommendations",
              fileFormat: "csv",
            },
            copyConfig: {
              enabled: true,
              buttonText: "Copy",
              buttonIcon: "copy",
              includeHeaders: true,
              format: "csv",
            },
            drilldownConfig: {
              enabled: true,
              title: "Recommendation Details",
              description:
                "Detailed view of container recommendations for the selected cell",
              chartType: "data-table",
              config: {
                dataTableConfig: {
                  columns: [
                    {
                      key: "WEEKWISE_CAL_W0_FILTER.item_type",
                      title: "Item Type",
                      type: "text",
                      sortable: true,
                      width: "150px",
                      align: "left",
                    },
                    {
                      key: "WEEKWISE_CAL_W0_FILTER.wm_item_nbr",
                      title: "Item Number",
                      type: "text",
                      sortable: true,
                      width: "120px",
                      align: "left",
                    },
                    {
                      key: "WEEKWISE_CAL_W0_FILTER.sku",
                      title: "SKU",
                      type: "text",
                      sortable: true,
                      width: "150px",
                      align: "left",
                    },
                    {
                      key: "WEEKWISE_CAL_W0_FILTER.vendor_id",
                      title: "Vendor ID",
                      type: "text",
                      sortable: true,
                      width: "120px",
                      align: "left",
                    },
                    {
                      key: "WEEKWISE_CAL_W0_FILTER.wm_yr_wk_nbr",
                      title: "Week",
                      type: "text",
                      sortable: true,
                      width: "100px",
                      align: "center",
                    },
                    {
                      key: "WEEKWISE_CAL_W0_FILTER.total_container_incoming_recommendation_measure",
                      title: "Recommended Containers",
                      type: "number",
                      sortable: true,
                      width: "180px",
                      align: "right",
                    },
                  ],
                  sortable: true,
                  filterable: true,
                },
              },
              query: {
                source: "cube",
                cubeQuery: {
                  dimensions: [
                    "WEEKWISE_CAL_W0_FILTER.item_type",
                    "WEEKWISE_CAL_W0_FILTER.wm_item_nbr",
                    "WEEKWISE_CAL_W0_FILTER.sku",
                    "WEEKWISE_CAL_W0_FILTER.wm_yr_wk_nbr",
                    "WEEKWISE_CAL_W0_FILTER.vendor_id",
                  ],
                  measures: [
                    "WEEKWISE_CAL_W0_FILTER.total_container_incoming_recommendation_measure",
                  ],
                  filters: [],
                  order: {
                    "WEEKWISE_CAL_W0_FILTER.total_container_incoming_recommendation_measure":
                      "desc",
                  },
                  limit: 1000,
                },
              },
              onBuildFilters: (context) => {
                const { row, weekNumber } = context;
                const itemType =
                  row.mainData?.item_type ||
                  row.mainData?.["WEEKWISE_CAL.item_type"];

                const filters: Array<{
                  member: string;
                  operator: string;
                  values?: string[];
                }> = [];

                // Add item type filter
                if (itemType) {
                  filters.push({
                    member: "WEEKWISE_CAL_W0_FILTER.item_type",
                    operator: "equals",
                    values: [itemType],
                  });
                }

                // Add week number filter
                if (weekNumber) {
                  filters.push({
                    member: "WEEKWISE_CAL_W0_FILTER.wm_yr_wk_nbr",
                    operator: "equals",
                    values: [weekNumber],
                  });
                }

                // Filter for values greater than 0
                filters.push({
                  member:
                    "WEEKWISE_CAL_W0_FILTER.total_container_incoming_recommendation_measure",
                  operator: "gt",
                  values: ["0"],
                });

                return filters;
              },
            },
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
          data: [
            {
              source: "cube",
              cubeQuery: {
                dimensions: [
                  "WEEKWISE_CAL.item_type",
                  "WEEKWISE_CAL.wm_yr_wk_nbr",
                ],
                measures: [
                  "WEEKWISE_CAL.total_container_incoming_recommendation_measure",
                ],
                filters: [
                  {
                    member: "WEEKWISE_CAL.customer_name",
                    operator: "equals",
                    values: ["Walmart Inc."],
                  },
                ],
                timeDimensions: [],
                order: {
                  "WEEKWISE_CAL.item_type": "asc",
                  "WEEKWISE_CAL.wm_yr_wk_nbr": "asc",
                },
              },
            },
          ],
        },
        position: { x: 0, y: 7.7, width: 12, height: 3.0 },
        isResizable: true,
        isDraggable: true,
        isEditable: true,
      },
      {
        id: "chart-enhanced-forecasting-table",
        type: "forecasting-table",
        title: "Enhanced Forecasting Table",
        description:
          "Expandable forecasting table with sticky left columns and scrollable month columns",
        config: {
          hideTitle: false,
          appearance: {
            style: "seamless",
            borderStyle: "curved",
          },
          forecastingTableConfig: {
            title: "Weekly Planning Matrix",
            subtitle:
              'Stock status by SKU and week.<br><span style="display:inline-block;width:8px;height:8px;border-radius:50%;background-color:#EF4444;margin:0 4px"></span>RED (Critical shortage) <span style="display:inline-block;width:8px;height:8px;border-radius:50%;background-color:#F97316;margin:0 4px"></span>ORANGE (Warning level) <span style="display:inline-block;width:8px;height:8px;border-radius:50%;background-color:#EAB308;margin:0 4px"></span>BELOW CUSTOMER RECOMMENDATION (Below recommended levels) <span style="display:inline-block;width:8px;height:8px;border-radius:50%;background-color:#22C55E;margin:0 4px"></span>OKAY (Adequate stock)',
            titleIcon: {
              name: "package",
              color: "#6B7280",
              size: 20,
            },
            // Query configuration - executed by dynamic-chart-renderer
            queries: {
              // Main data query for left sticky columns
              mainDataQuery: {
                id: "forecasting-main-data",
                description: "Main forecasting data for left columns",
                source: "cube",
                cubeQuery: {
                  measures: [], // No measures needed for this query
                  dimensions: [
                    "ITEM_VENDOR_SUMMARY.customer_item_number",
                    "ITEM_VENDOR_SUMMARY.sku",
                    "ITEM_VENDOR_SUMMARY.item_name",
                    "ITEM_VENDOR_SUMMARY.item_type",
                    "ITEM_VENDOR_SUMMARY.vendor",
                    "ITEM_VENDOR_SUMMARY.vendor_id",
                    "ITEM_VENDOR_SUMMARY.moq",
                  ],
                  filters: [
                    {
                      member: "ITEM_VENDOR_SUMMARY.customer_name",
                      operator: "equals",
                      values: ["Walmart Inc."],
                    },
                  ],
                  timeDimensions: [],
                  order: {},
                },
                // columnMapping removed - using automatic key matching like data-table
                context: {
                  vendor_id: "1410873000000201701",
                },
                cache: {
                  enabled: true,
                  ttl: 300, // 5 minutes
                },
              } as any,
              // Month data query for right scrollable columns
              monthDataQuery: {
                id: "forecasting-month-data",
                description: "Monthly forecasting data for right columns",
                source: "static",
                staticData: [
                  {
                    itemNumber: "658806980",
                    jan_forecast: 3412,
                    jan_orders: 584,
                    jan_inventory: 720,
                    feb_forecast: 2683,
                    feb_orders: 772,
                    feb_inventory: 683,
                    mar_forecast: 2891,
                    mar_orders: 650,
                    mar_inventory: 750,
                    apr_forecast: 3156,
                    apr_orders: 890,
                    apr_inventory: 680,
                  },
                  {
                    itemNumber: "659265414",
                    jan_forecast: 3888,
                    jan_orders: 2121,
                    jan_inventory: 62,
                    feb_forecast: 3030,
                    feb_orders: 920,
                    feb_inventory: 812,
                    mar_forecast: 3250,
                    mar_orders: 1100,
                    mar_inventory: 750,
                    apr_forecast: 3450,
                    apr_orders: 1200,
                    apr_inventory: 680,
                  },
                  {
                    itemNumber: "658912345",
                    jan_forecast: 2100,
                    jan_orders: 500,
                    jan_inventory: 2800,
                    feb_forecast: 1950,
                    feb_orders: 450,
                    feb_inventory: 2650,
                    mar_forecast: 2200,
                    mar_orders: 520,
                    mar_inventory: 2900,
                    apr_forecast: 2050,
                    apr_orders: 480,
                    apr_inventory: 2750,
                  },
                  {
                    itemNumber: "659123456",
                    jan_forecast: 1800,
                    jan_orders: 300,
                    jan_inventory: 8500,
                    feb_forecast: 1650,
                    feb_orders: 280,
                    feb_inventory: 8200,
                    mar_forecast: 1750,
                    mar_orders: 290,
                    mar_inventory: 8300,
                    apr_forecast: 1700,
                    apr_orders: 285,
                    apr_inventory: 8250,
                  },
                  {
                    itemNumber: "658789012",
                    jan_forecast: 1200,
                    jan_orders: 200,
                    jan_inventory: 1500,
                    feb_forecast: 1100,
                    feb_orders: 180,
                    feb_inventory: 1400,
                    mar_forecast: 1250,
                    mar_orders: 210,
                    mar_inventory: 1550,
                    apr_forecast: 1150,
                    apr_orders: 190,
                    apr_inventory: 1450,
                  },
                ],
                monthRange: {
                  startMonth: "January",
                  endMonth: "April",
                  year: 2025,
                },
                columnMapping: {
                  jan_forecast: "jan_forecast",
                  jan_orders: "jan_orders",
                  jan_inventory: "jan_inventory",
                  feb_forecast: "feb_forecast",
                  feb_orders: "feb_orders",
                  feb_inventory: "feb_inventory",
                  mar_forecast: "mar_forecast",
                  mar_orders: "mar_orders",
                  mar_inventory: "mar_inventory",
                  apr_forecast: "apr_forecast",
                  apr_orders: "apr_orders",
                  apr_inventory: "apr_inventory",
                },
                context: {
                  vendor_id: "1410873000000201701",
                } as any,
                cache: {
                  enabled: true,
                  ttl: 600, // 10 minutes
                },
              } as any,
              // Week-wise data query for expanded rows
              expandedDataQuery: {
                id: "forecasting-expanded-data",
                description: "Week-wise data for expanded table rows",
                source: "cube",
                parentRowKey: "wm_item_nbr",
                cubeQuery: {
                  measures: [],
                  dimensions: [
                    "WEEKWISE_CAL.wm_item_nbr",
                    "WEEKWISE_CAL.wm_yr_wk_nbr",
                    "WEEKWISE_CAL.forecast",
                    "WEEKWISE_CAL.open_order_quantity",
                    "WEEKWISE_CAL.whi_quantity",
                    "WEEKWISE_CAL.weekly_receipts",
                    "WEEKWISE_CAL.on_water_receipts",
                    "WEEKWISE_CAL.vendor_id",
                    "WEEKWISE_CAL.total_container_on_water_receipts",
                    "WEEKWISE_CAL.total_container_weekly_receipts",
                    "WEEKWISE_CAL.incoming_recommendation",
                    "WEEKWISE_CAL.total_container_incoming_recommendation",
                    "WEEKWISE_CAL.net_quantity",
                    "WEEKWISE_CAL.wos",
                    "WEEKWISE_CAL.wos_status",
                  ],
                  filters: [
                    {
                      member: "WEEKWISE_CAL.wm_item_nbr",
                      operator: "equals",
                      values: ["{{itemNumber}}"], // Dynamic placeholder - will be replaced with actual item number from row
                    },
                  ],
                  timeDimensions: [],
                  order: {},
                },
                context: {
                  vendor_id: "1410873000000201701",
                } as any,
                cache: {
                  enabled: true,
                  ttl: 300, // 5 minutes
                },
              } as any,
              // Global filters applied to all queries
              globalFilters: [
                {
                  member: "status",
                  operator: "equals",
                  values: ["active"],
                },
              ],
              // Query execution strategy
              executionStrategy: "parallel",
              // Auto-refresh configuration
              autoRefresh: true,
              refreshInterval: 300000, // 5 minutes
            },
            // Main columns (sticky left side) - keys match cube query dimensions
            mainColumns: [
              {
                key: "customer_item_number",
                title: "Item #",
                type: "text",
                sortable: true,
                filterable: true,
                width: "140px",
                align: "left",
              },
              {
                key: "item_name",
                title: "Item Name",
                type: "text",
                sortable: true,
                filterable: true,
                width: "280px",
                align: "left",
              },
              {
                key: "item_type",
                title: "Type",
                type: "text",
                sortable: true,
                filterable: true,
                width: "120px",
                align: "left",
              },
              {
                key: "moq",
                title: "MOQ",
                type: "number",
                sortable: true,
                filterable: true,
                width: "120px",
                align: "right",
              },
              {
                key: "vendor",
                title: "Supplier Name",
                type: "text",
                sortable: true,
                filterable: true,
                width: "220px",
                align: "left",
              },
            ],
            // Month columns removed - right side no longer needed
            // Mock data for immediate display - will be replaced by dynamic-chart-renderer
            data: [
              {
                mainData: {
                  itemNumber: "658806980",
                  itemName: "FZ GV FLNDR FIL 2LB",
                  type: "Fish",
                  targetWos: 12,
                  supplierName: "Dalian Haiqing",
                },
                monthData: {
                  jan_forecast: 3412,
                  jan_orders: 584,
                  jan_inventory: 720,
                  feb_forecast: 2683,
                  feb_orders: 772,
                  feb_inventory: 683,
                  mar_forecast: 2891,
                  mar_orders: 650,
                  mar_inventory: 750,
                  apr_forecast: 3156,
                  apr_orders: 890,
                  apr_inventory: 680,
                },
                isExpanded: false,
                expandedData: [
                  {
                    week: "2025-W01",
                    forecast: 850,
                    orders: 146,
                    inventory: 180,
                    trend: "stable",
                    variance: 2.3,
                    jan_forecast: 1200,
                    jan_orders: 800,
                    jan_inventory: 1500,
                    feb_forecast: 1300,
                    feb_orders: 1000,
                    feb_inventory: 1700,
                    mar_forecast: 1100,
                    mar_orders: 900,
                    mar_inventory: 1600,
                    apr_forecast: 1400,
                    apr_orders: 1100,
                    apr_inventory: 1800,
                  },
                  {
                    week: "2025-W02",
                    forecast: 820,
                    orders: 142,
                    inventory: 175,
                    trend: "declining",
                    variance: -1.8,
                    jan_forecast: 1300,
                    jan_orders: 1000,
                    jan_inventory: 1600,
                    feb_forecast: 1400,
                    feb_orders: 1100,
                    feb_inventory: 1800,
                    mar_forecast: 1200,
                    mar_orders: 1000,
                    mar_inventory: 1700,
                    apr_forecast: 1500,
                    apr_orders: 1200,
                    apr_inventory: 1900,
                  },
                  {
                    week: "2025-W03",
                    forecast: 890,
                    orders: 155,
                    inventory: 190,
                    trend: "rising",
                    variance: 4.2,
                    jan_forecast: 1100,
                    jan_orders: 1200,
                    jan_inventory: 1400,
                    feb_forecast: 1200,
                    feb_orders: 1300,
                    feb_inventory: 1500,
                    mar_forecast: 1000,
                    mar_orders: 1100,
                    mar_inventory: 1300,
                    apr_forecast: 1300,
                    apr_orders: 1400,
                    apr_inventory: 1600,
                  },
                  {
                    week: "2025-W04",
                    forecast: 852,
                    orders: 141,
                    inventory: 175,
                    trend: "stable",
                    variance: 0.5,
                    jan_forecast: 1500,
                    jan_orders: 1000,
                    jan_inventory: 1800,
                    feb_forecast: 1600,
                    feb_orders: 1100,
                    feb_inventory: 1900,
                    mar_forecast: 1400,
                    mar_orders: 900,
                    mar_inventory: 1700,
                    apr_forecast: 1700,
                    apr_orders: 1200,
                    apr_inventory: 2000,
                  },
                ],
                rowId: "658806980",
                metadata: {
                  lastUpdated: "2025-01-15T10:30:00Z",
                  status: "active",
                  priority: "high",
                },
              },
              {
                mainData: {
                  itemNumber: "659265414",
                  itemName: "FZ 31/40 RAW PD SHMP",
                  type: "Raw Shrimp",
                  targetWos: 12,
                  supplierName: "Sandhya Aqua Exports",
                },
                monthData: {
                  jan_forecast: 3888,
                  jan_orders: 2121,
                  jan_inventory: 62,
                  feb_forecast: 3030,
                  feb_orders: 920,
                  feb_inventory: 812,
                  mar_forecast: 3250,
                  mar_orders: 1100,
                  mar_inventory: 750,
                  apr_forecast: 3450,
                  apr_orders: 1200,
                  apr_inventory: 680,
                },
                isExpanded: false,
                expandedData: [
                  {
                    week: "2025-W01",
                    forecast: 972,
                    orders: 530,
                    inventory: 15,
                    trend: "rising",
                    variance: 8.5,
                  },
                  {
                    week: "2025-W02",
                    forecast: 950,
                    orders: 520,
                    inventory: 18,
                    trend: "stable",
                    variance: 1.2,
                  },
                  {
                    week: "2025-W03",
                    forecast: 980,
                    orders: 540,
                    inventory: 20,
                    trend: "rising",
                    variance: 3.8,
                  },
                  {
                    week: "2025-W04",
                    forecast: 986,
                    orders: 531,
                    inventory: 9,
                    trend: "declining",
                    variance: -2.1,
                  },
                ],
                rowId: "659265414",
                metadata: {
                  lastUpdated: "2025-01-15T11:15:00Z",
                  status: "active",
                  priority: "medium",
                },
              },
              {
                mainData: {
                  itemNumber: "658912345",
                  itemName: "FZ SC AHI TUNA STK",
                  type: "Tuna",
                  targetWos: 10,
                  supplierName: "Pacific Seafood Co.",
                },
                monthData: {
                  jan_forecast: 2100,
                  jan_orders: 500,
                  jan_inventory: 2800,
                  feb_forecast: 1950,
                  feb_orders: 450,
                  feb_inventory: 2650,
                  mar_forecast: 2200,
                  mar_orders: 520,
                  mar_inventory: 2900,
                  apr_forecast: 2050,
                  apr_orders: 480,
                  apr_inventory: 2750,
                },
                isExpanded: false,
                expandedData: [
                  {
                    week: "2025-W01",
                    forecast: 525,
                    orders: 125,
                    inventory: 700,
                    trend: "stable",
                    variance: 0.8,
                  },
                  {
                    week: "2025-W02",
                    forecast: 510,
                    orders: 120,
                    inventory: 680,
                    trend: "declining",
                    variance: -1.5,
                  },
                  {
                    week: "2025-W03",
                    forecast: 540,
                    orders: 130,
                    inventory: 720,
                    trend: "rising",
                    variance: 3.2,
                  },
                  {
                    week: "2025-W04",
                    forecast: 515,
                    orders: 122,
                    inventory: 690,
                    trend: "stable",
                    variance: 0.3,
                  },
                ],
                rowId: "658912345",
                metadata: {
                  lastUpdated: "2025-01-15T09:45:00Z",
                  status: "active",
                  priority: "low",
                },
              },
              {
                mainData: {
                  itemNumber: "659123456",
                  itemName: "FZ 21/25 RW SHRP VB",
                  type: "Shrimp",
                  targetWos: 15,
                  supplierName: "Gulf Coast Seafood",
                },
                monthData: {
                  jan_forecast: 1800,
                  jan_orders: 300,
                  jan_inventory: 8500,
                  feb_forecast: 1650,
                  feb_orders: 280,
                  feb_inventory: 8200,
                  mar_forecast: 1750,
                  mar_orders: 290,
                  mar_inventory: 8300,
                  apr_forecast: 1700,
                  apr_orders: 285,
                  apr_inventory: 8250,
                },
                isExpanded: false,
                expandedData: [
                  {
                    week: "2025-W01",
                    forecast: 450,
                    orders: 75,
                    inventory: 2125,
                    trend: "stable",
                    variance: 1.1,
                  },
                  {
                    week: "2025-W02",
                    forecast: 440,
                    orders: 73,
                    inventory: 2080,
                    trend: "declining",
                    variance: -0.8,
                  },
                  {
                    week: "2025-W03",
                    forecast: 460,
                    orders: 77,
                    inventory: 2160,
                    trend: "rising",
                    variance: 2.4,
                  },
                  {
                    week: "2025-W04",
                    forecast: 445,
                    orders: 74,
                    inventory: 2095,
                    trend: "stable",
                    variance: 0.6,
                  },
                ],
                rowId: "659123456",
                metadata: {
                  lastUpdated: "2025-01-15T14:20:00Z",
                  status: "active",
                  priority: "high",
                },
              },
              {
                mainData: {
                  itemNumber: "658789012",
                  itemName: "FZ GV COD LOIN 3LB",
                  type: "Fish",
                  targetWos: 8,
                  supplierName: "Atlantic Fisheries",
                },
                monthData: {
                  jan_forecast: 1200,
                  jan_orders: 200,
                  jan_inventory: 1500,
                  feb_forecast: 1100,
                  feb_orders: 180,
                  feb_inventory: 1400,
                  mar_forecast: 1250,
                  mar_orders: 210,
                  mar_inventory: 1550,
                  apr_forecast: 1150,
                  apr_orders: 190,
                  apr_inventory: 1450,
                },
                isExpanded: false,
                expandedData: [
                  {
                    week: "2025-W01",
                    forecast: 300,
                    orders: 50,
                    inventory: 375,
                    trend: "rising",
                    variance: 4.2,
                  },
                  {
                    week: "2025-W02",
                    forecast: 290,
                    orders: 48,
                    inventory: 360,
                    trend: "stable",
                    variance: 0.9,
                  },
                  {
                    week: "2025-W03",
                    forecast: 310,
                    orders: 52,
                    inventory: 385,
                    trend: "rising",
                    variance: 3.1,
                  },
                  {
                    week: "2025-W04",
                    forecast: 295,
                    orders: 49,
                    inventory: 365,
                    trend: "declining",
                    variance: -1.2,
                  },
                ],
                rowId: "658789012",
                metadata: {
                  lastUpdated: "2025-01-15T13:10:00Z",
                  status: "active",
                  priority: "medium",
                },
              },
            ],
            expandable: true,
            sortable: true,
            filterable: true,
            emptyMessage: "No forecasting data available",
            // Side panel configuration
            sidePanel: {
              enabled: true,
              title: "Item Details",
              // Query configuration for panel data
              panelDataQuery: {
                id: "forecasting-panel-data",
                description: "Detailed panel data for selected item",
                source: "cube",
                cubeQuery: {
                  measures: [],
                  dimensions: [
                    "SIDE_PANEL.wm_item_nbr",
                    "SIDE_PANEL.item_name",
                    "SIDE_PANEL.customer_name",
                    "SIDE_PANEL.item_type",
                    "SIDE_PANEL.vendor_id",
                    "SIDE_PANEL.moq",
                    "SIDE_PANEL.wos_status",
                    "SIDE_PANEL.forecast",
                    "SIDE_PANEL.on_water_receipts",
                    "SIDE_PANEL.weekly_receipts",
                    "SIDE_PANEL.open_order_quantity",
                    "SIDE_PANEL.net_quantity",
                    "SIDE_PANEL.total_container_on_water_receipts",
                    "SIDE_PANEL.total_container_weekly_receipts",
                  ],
                  filters: [],
                  timeDimensions: [],
                  order: {},
                },
              },
            },
            exportConfig: {
              enabled: true,
              buttonText: "Export",
              buttonIcon: "download",
              apiEndpoint: "/api/export/enhanced-forecasting",
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              requestBody: {
                format: "csv",
                includeExpandedData: true,
              },
              filename: "enhanced-forecasting",
              fileFormat: "csv",
            },
            copyConfig: {
              enabled: true,
              buttonText: "Copy",
              buttonIcon: "copy",
              includeHeaders: true,
              format: "csv",
            },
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
        position: { x: 0, y: 10.7, width: 12, height: 6 },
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
