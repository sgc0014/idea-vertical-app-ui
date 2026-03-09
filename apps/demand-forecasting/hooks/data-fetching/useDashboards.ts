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
  infoTag?: string;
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
            index: number,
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
      weekOffset?: number;
      filterPastWeeks?: boolean;
      /** When true, the main (sticky left) columns section can be collapsed/expanded via a sidebar-style toggle. Default true. */
      mainColumnsCollapsible?: boolean;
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
          context?: Record<string, any>;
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
          context?: Record<string, any>;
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
          context?: Record<string, any>;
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
        expandable?: boolean;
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
          context?: Record<string, any>;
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
        exportQuery?: {
          source: "cube";
          cubeQuery?: {
            measures: string[];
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
            dataElement?: string;
            segments?: string[];
          };
          apiEndpoint?: string;
          method?: "GET" | "POST";
          headers?: Record<string, string>;
          requestBody?: Record<string, any>;
          staticData?: any;
          context?: Record<string, any>;
        };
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
            title?: string;
            subtitle?: string;
            pdfExportConfig?: {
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
            exportQuery?: {
              source: "cube";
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
                segments?: string[];
              };
              apiEndpoint?: string;
              staticData?: any;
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
                | "date";
              sortable?: boolean;
              filterable?: boolean;
              expandable?: boolean;
              filterQuery?: {
                source: "cube";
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
                staticData?: any;
              };
              width?: string;
              align?: "left" | "center" | "right";
              maxLength?: number;
              expandButtonSize?: "sm" | "md" | "lg";
            }>;
            sortable?: boolean;
            filterable?: boolean;
            pagination?: {
              enabled: boolean;
              pageSize?: number;
              pageSizeOptions?: number[];
            };
          };
        };
        query?: {
          source: "cube";
          cubeQuery?: {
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
      searchTerm?: string,
    ) => Promise<{
      options: Array<{ label: string; value: string }>;
      hasMore: boolean;
      total?: number;
    }>;
    // Callback to update filter options (for lazy loading)
    onFilterOptionsUpdate?: (
      filterLabel: string,
      options: Array<{ label: string; value: string }>,
    ) => void;
    // Loading flags
    filtersLoading?: boolean;
    // Individual filter loading states
    filterLoadingStates?: Record<string, boolean>;

    // Drilldown configuration
    drilldownConfig?: {
      enabled: boolean;
      filterable?: boolean;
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
        cubeQuery: {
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
  category?: string;
  position: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  isResizable?: boolean;
  isDraggable?: boolean;
  isEditable?: boolean;
  filterable?: boolean;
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
  category_config?: Record<
    string,
    { displayName: string; color: string; bgColor: string }
  >;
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
    name: "Supply Planning Dashboard",
    enableAutoRefresh: true,
    refreshInterval: 300000,
    globalFilters: [
      {
        label: "Demand Source",
        "value": "3fe30236-caa1-4d62-8243-12a32a919fd3",
        multiSelect: true,
        data: [
          {
            source: "cube",
            cubeQuery: {
              dimensions: [
                "DEMAND_CUSTOMER_MAPPING.demand_source_id",
                "DEMAND_CUSTOMER_MAPPING.demand_source_name",
              ],
              measures: ["DEMAND_CUSTOMER_MAPPING.total_records"],
              filters: [],
              timeDimensions: [],
              order: {
                "DEMAND_CUSTOMER_MAPPING.demand_source_id": "asc",
              },
              limit: 100,
              dataElement: "DEMAND_CUSTOMER_MAPPING.demand_source_id",
              labelDimension: "DEMAND_CUSTOMER_MAPPING.demand_source_name",
              valueDimension: "DEMAND_CUSTOMER_MAPPING.demand_source_id",
            },
          },
        ],
      },
    ],
    items: [
      {
        id: "chart-current-wos-alert",
        infoTag: "current-wos-below-target",
        type: "number",
        title: "Current WOS Below Target",
        description: "Below Target",
        config: {
          hideTitle: false,
          appearance: {
            style: "seamless",
            borderStyle: "curved",
          },
          numberConfig: {
            title: "Current WOS Below Target",
            subtitle: "Below Target",
            prefix: "",
            suffix: "",
            unit: " items",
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
              name: "wos",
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
          data: [
            {
              source: "cube",
              cubeQuery: {
                measures: [
                  "CURRENT_WEEKWISE_CAL_W0_FILTER.distinct_wm_item_nbr",
                ],
                dimensions: [],
                filters: [
                  {
                    values: ["12"],
                    member: "CURRENT_WEEKWISE_CAL_W0_FILTER.wos",
                    operator: "lt",
                  },
                ],
                timeDimensions: [],
                order: {},
                limit: 1000,
                dataElement:
                  "CURRENT_WEEKWISE_CAL_W0_FILTER.distinct_wm_item_nbr",
              },
            },
          ],
          drilldownConfig: {
            filterable: true,
            enabled: true,
            title: "Current WOS Below Target Details",
            description: "",
            chartType: "data-table",
            config: {
              dataTableConfig: {
                title: "Current WOS Below Target Details",
                pdfExportConfig: {
                  enabled: true,
                },
                subtitle:
                  '<span style="display:inline-block;width:8px;height:8px;border-radius:50%;background-color:#F5BEBE;margin:0 4px"></span>Critical shortage <span style="display:inline-block;width:8px;height:8px;border-radius:50%;background-color:#FFCFB3;margin:0 4px"></span>Warning level <span style="display:inline-block;width:8px;height:8px;border-radius:50%;background-color:#FFEEB5;margin:0 4px"></span>Below recommended levels <span style="display:inline-block;width:8px;height:8px;border-radius:50%;background-color:#B7EAD9;margin:0 4px"></span>Adequate stock',
                columns: [
                  {
                    key: "wm_item_nbr",
                    title: "Wm Item Nbr",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "200px",
                    expandable: true,
                    maxLength: 25,
                    expandButtonSize: "sm",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: [
                          "CURRENT_WEEKWISE_CAL_W0_FILTER.total_records",
                        ],
                        dimensions: [
                          "CURRENT_WEEKWISE_CAL_W0_FILTER.wm_item_nbr",
                        ],
                        filters: [
                          {
                            values: ["12"],
                            member: "CURRENT_WEEKWISE_CAL_W0_FILTER.wos",
                            operator: "lt",
                          },
                        ],
                        timeDimensions: [],
                        order: {
                          "CURRENT_WEEKWISE_CAL_W0_FILTER.wm_item_nbr": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "sku",
                    title: "AZ SKU",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "200px",
                    expandable: true,
                    maxLength: 25,
                    expandButtonSize: "sm",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: [
                          "CURRENT_WEEKWISE_CAL_W0_FILTER.total_records",
                        ],
                        dimensions: ["CURRENT_WEEKWISE_CAL_W0_FILTER.sku"],
                        filters: [
                          {
                            values: ["12"],
                            member: "CURRENT_WEEKWISE_CAL_W0_FILTER.wos",
                            operator: "lt",
                          },
                        ],
                        timeDimensions: [],
                        order: {
                          "CURRENT_WEEKWISE_CAL_W0_FILTER.sku": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "wos",
                    title: "Current WOS",
                    type: "number",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "150px",
                    align: "right",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: [
                          "CURRENT_WEEKWISE_CAL_W0_FILTER.total_records",
                        ],
                        dimensions: ["CURRENT_WEEKWISE_CAL_W0_FILTER.wos"],
                        filters: [
                          {
                            values: ["12"],
                            member: "CURRENT_WEEKWISE_CAL_W0_FILTER.wos",
                            operator: "lt",
                          },
                        ],
                        timeDimensions: [],
                        order: {
                          "CURRENT_WEEKWISE_CAL_W0_FILTER.wos": "asc",
                        },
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
                    width: "150px",
                    align: "right",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: [
                          "CURRENT_WEEKWISE_CAL_W0_FILTER.total_records",
                        ],
                        dimensions: [
                          "CURRENT_WEEKWISE_CAL_W0_FILTER.target_wos",
                        ],
                        filters: [
                          {
                            values: ["12"],
                            member: "CURRENT_WEEKWISE_CAL_W0_FILTER.wos",
                            operator: "lt",
                          },
                        ],
                        timeDimensions: [],
                        order: {
                          "CURRENT_WEEKWISE_CAL_W0_FILTER.target_wos": "asc",
                        },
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
                    width: "150px",
                    align: "right",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: [
                          "CURRENT_WEEKWISE_CAL_W0_FILTER.total_records",
                        ],
                        dimensions: ["CURRENT_WEEKWISE_CAL_W0_FILTER.forecast"],
                        filters: [
                          {
                            values: ["12"],
                            member: "CURRENT_WEEKWISE_CAL_W0_FILTER.wos",
                            operator: "lt",
                          },
                        ],
                        timeDimensions: [],
                        order: {
                          "CURRENT_WEEKWISE_CAL_W0_FILTER.forecast": "asc",
                        },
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
                    width: "170px",
                    align: "right",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: [
                          "CURRENT_WEEKWISE_CAL_W0_FILTER.total_records",
                        ],
                        dimensions: [
                          "CURRENT_WEEKWISE_CAL_W0_FILTER.whi_quantity",
                        ],
                        filters: [
                          {
                            values: ["12"],
                            member: "CURRENT_WEEKWISE_CAL_W0_FILTER.wos",
                            operator: "lt",
                          },
                        ],
                        timeDimensions: [],
                        order: {
                          "CURRENT_WEEKWISE_CAL_W0_FILTER.whi_quantity": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "weekly_receipts",
                    title: "Weekly Receipts",
                    type: "number",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "170px",
                    align: "right",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: [
                          "CURRENT_WEEKWISE_CAL_W0_FILTER.total_records",
                        ],
                        dimensions: [
                          "CURRENT_WEEKWISE_CAL_W0_FILTER.weekly_receipts",
                        ],
                        filters: [
                          {
                            values: ["12"],
                            member: "CURRENT_WEEKWISE_CAL_W0_FILTER.wos",
                            operator: "lt",
                          },
                        ],
                        timeDimensions: [],
                        order: {
                          "CURRENT_WEEKWISE_CAL_W0_FILTER.weekly_receipts":
                            "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "wos_status",
                    title: "Status",
                    type: "badge",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "150px",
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
                        measures: [
                          "CURRENT_WEEKWISE_CAL_W0_FILTER.total_records",
                        ],
                        dimensions: [
                          "CURRENT_WEEKWISE_CAL_W0_FILTER.wos_status",
                        ],
                        filters: [
                          {
                            values: ["12"],
                            member: "CURRENT_WEEKWISE_CAL_W0_FILTER.wos",
                            operator: "lt",
                          },
                        ],
                        timeDimensions: [],
                        order: {
                          "CURRENT_WEEKWISE_CAL_W0_FILTER.wos_status": "asc",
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
                    "CURRENT_WEEKWISE_CAL_W0_FILTER.wm_item_nbr",
                    "CURRENT_WEEKWISE_CAL_W0_FILTER.wos",
                    "CURRENT_WEEKWISE_CAL_W0_FILTER.sku",
                    "CURRENT_WEEKWISE_CAL_W0_FILTER.target_wos",
                    "CURRENT_WEEKWISE_CAL_W0_FILTER.deviation",
                    "CURRENT_WEEKWISE_CAL_W0_FILTER.forecast",
                    "CURRENT_WEEKWISE_CAL_W0_FILTER.whi_quantity",
                    "CURRENT_WEEKWISE_CAL_W0_FILTER.weekly_receipts",
                    "CURRENT_WEEKWISE_CAL_W0_FILTER.wos_status",
                  ],
                  filters: [
                    {
                      values: ["12"],
                      member: "CURRENT_WEEKWISE_CAL_W0_FILTER.wos",
                      operator: "lt",
                    },
                  ],
                  timeDimensions: [],
                  order: {
                    "CURRENT_WEEKWISE_CAL_W0_FILTER.wm_item_nbr": "asc",
                  },
                  limit: 1000,
                },
              },
            ],
          },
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
        filterable: true,
      },
      {
        id: "chart-current-wos-sufficient",
        type: "number",
        infoTag: "current-wos-above-target",
        title: "Current WOS Above Target",
        description: "Above Target",
        config: {
          hideTitle: false,
          appearance: {
            style: "seamless",
            borderStyle: "curved",
          },
          numberConfig: {
            title: "Current WOS Above Target",
            subtitle: "Above Target",
            prefix: "",
            suffix: "",
            unit: " items",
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
              name: "wos",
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
          data: [
            {
              source: "cube",
              cubeQuery: {
                measures: [
                  "CURRENT_WEEKWISE_CAL_W0_FILTER.distinct_wm_item_nbr",
                ],
                dimensions: [],
                filters: [
                  {
                    values: ["12"],
                    member: "CURRENT_WEEKWISE_CAL_W0_FILTER.wos",
                    operator: "gte",
                  },
                ],
                timeDimensions: [],
                order: {},
                limit: 1000,
                dataElement:
                  "CURRENT_WEEKWISE_CAL_W0_FILTER.distinct_wm_item_nbr",
              },
            },
          ],
          drilldownConfig: {
            filterable: true,
            enabled: true,
            title: "Current WOS Above Target Details",
            description: "",
            chartType: "data-table",
            config: {
              dataTableConfig: {
                title: "Current WOS Above Target Details",
                pdfExportConfig: {
                  enabled: true,
                },
                subtitle:
                  '<span style="display:inline-block;width:8px;height:8px;border-radius:50%;background-color:#F5BEBE;margin:0 4px"></span>Critical shortage <span style="display:inline-block;width:8px;height:8px;border-radius:50%;background-color:#FFCFB3;margin:0 4px"></span>Warning level <span style="display:inline-block;width:8px;height:8px;border-radius:50%;background-color:#FFEEB5;margin:0 4px"></span>Below recommended levels <span style="display:inline-block;width:8px;height:8px;border-radius:50%;background-color:#B7EAD9;margin:0 4px"></span>Adequate stock',
                columns: [
                  {
                    key: "wm_item_nbr",
                    title: "Wm Item Nbr",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "200px",
                    expandable: true,
                    maxLength: 25,
                    expandButtonSize: "sm",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: [
                          "CURRENT_WEEKWISE_CAL_W0_FILTER.total_records",
                        ],
                        dimensions: [
                          "CURRENT_WEEKWISE_CAL_W0_FILTER.wm_item_nbr",
                        ],
                        filters: [
                          {
                            values: ["12"],
                            member: "CURRENT_WEEKWISE_CAL_W0_FILTER.wos",
                            operator: "gte",
                          },
                        ],
                        timeDimensions: [],
                        order: {
                          "CURRENT_WEEKWISE_CAL_W0_FILTER.wm_item_nbr": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "sku",
                    title: "AZ SKU",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "200px",
                    expandable: true,
                    maxLength: 25,
                    expandButtonSize: "sm",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: [
                          "CURRENT_WEEKWISE_CAL_W0_FILTER.total_records",
                        ],
                        dimensions: ["CURRENT_WEEKWISE_CAL_W0_FILTER.sku"],
                        filters: [
                          {
                            values: ["12"],
                            member: "CURRENT_WEEKWISE_CAL_W0_FILTER.wos",
                            operator: "gte",
                          },
                        ],
                        timeDimensions: [],
                        order: {
                          "CURRENT_WEEKWISE_CAL_W0_FILTER.sku": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "wos",
                    title: "Current WOS",
                    type: "number",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "150px",
                    align: "right",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: [
                          "CURRENT_WEEKWISE_CAL_W0_FILTER.total_records",
                        ],
                        dimensions: ["CURRENT_WEEKWISE_CAL_W0_FILTER.wos"],
                        filters: [
                          {
                            values: ["12"],
                            member: "CURRENT_WEEKWISE_CAL_W0_FILTER.wos",
                            operator: "gte",
                          },
                        ],
                        timeDimensions: [],
                        order: {
                          "CURRENT_WEEKWISE_CAL_W0_FILTER.wos": "asc",
                        },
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
                    width: "150px",
                    align: "right",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: [
                          "CURRENT_WEEKWISE_CAL_W0_FILTER.total_records",
                        ],
                        dimensions: [
                          "CURRENT_WEEKWISE_CAL_W0_FILTER.target_wos",
                        ],
                        filters: [
                          {
                            values: ["12"],
                            member: "CURRENT_WEEKWISE_CAL_W0_FILTER.wos",
                            operator: "gte",
                          },
                        ],
                        timeDimensions: [],
                        order: {
                          "CURRENT_WEEKWISE_CAL_W0_FILTER.target_wos": "asc",
                        },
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
                    width: "150px",
                    align: "right",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: [
                          "CURRENT_WEEKWISE_CAL_W0_FILTER.total_records",
                        ],
                        dimensions: ["CURRENT_WEEKWISE_CAL_W0_FILTER.forecast"],
                        filters: [
                          {
                            values: ["12"],
                            member: "CURRENT_WEEKWISE_CAL_W0_FILTER.wos",
                            operator: "gte",
                          },
                        ],
                        timeDimensions: [],
                        order: {
                          "CURRENT_WEEKWISE_CAL_W0_FILTER.forecast": "asc",
                        },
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
                    width: "170px",
                    align: "right",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: [
                          "CURRENT_WEEKWISE_CAL_W0_FILTER.total_records",
                        ],
                        dimensions: [
                          "CURRENT_WEEKWISE_CAL_W0_FILTER.whi_quantity",
                        ],
                        filters: [
                          {
                            values: ["12"],
                            member: "CURRENT_WEEKWISE_CAL_W0_FILTER.wos",
                            operator: "gte",
                          },
                        ],
                        timeDimensions: [],
                        order: {
                          "CURRENT_WEEKWISE_CAL_W0_FILTER.whi_quantity": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "weekly_receipts",
                    title: "Weekly Receipts",
                    type: "number",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "170px",
                    align: "right",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: [
                          "CURRENT_WEEKWISE_CAL_W0_FILTER.total_records",
                        ],
                        dimensions: [
                          "CURRENT_WEEKWISE_CAL_W0_FILTER.weekly_receipts",
                        ],
                        filters: [
                          {
                            values: ["12"],
                            member: "CURRENT_WEEKWISE_CAL_W0_FILTER.wos",
                            operator: "gte",
                          },
                        ],
                        timeDimensions: [],
                        order: {
                          "CURRENT_WEEKWISE_CAL_W0_FILTER.weekly_receipts":
                            "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "wos_status",
                    title: "Status",
                    type: "badge",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "150px",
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
                        measures: [
                          "CURRENT_WEEKWISE_CAL_W0_FILTER.total_records",
                        ],
                        dimensions: [
                          "CURRENT_WEEKWISE_CAL_W0_FILTER.wos_status",
                        ],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "CURRENT_WEEKWISE_CAL_W0_FILTER.wos_status": "asc",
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
                    "CURRENT_WEEKWISE_CAL_W0_FILTER.wm_item_nbr",
                    "CURRENT_WEEKWISE_CAL_W0_FILTER.sku",
                    "CURRENT_WEEKWISE_CAL_W0_FILTER.wos",
                    "CURRENT_WEEKWISE_CAL_W0_FILTER.target_wos",
                    "CURRENT_WEEKWISE_CAL_W0_FILTER.deviation",
                    "CURRENT_WEEKWISE_CAL_W0_FILTER.forecast",
                    "CURRENT_WEEKWISE_CAL_W0_FILTER.whi_quantity",
                    "CURRENT_WEEKWISE_CAL_W0_FILTER.weekly_receipts",
                    "CURRENT_WEEKWISE_CAL_W0_FILTER.wos_status",
                  ],
                  filters: [
                    {
                      values: ["12"],
                      member: "CURRENT_WEEKWISE_CAL_W0_FILTER.wos",
                      operator: "gte",
                    },
                  ],
                  timeDimensions: [],
                  order: {
                    "CURRENT_WEEKWISE_CAL_W0_FILTER.wm_item_nbr": "asc",
                  },
                  limit: 1000,
                },
              },
            ],
          },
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
        filterable: true,
      },
      {
        id: "chart-open-orders",
        infoTag: "open-orders",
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
            unit: " items",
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
              name: "walmart",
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
          data: [
            {
              source: "cube",
              cubeQuery: {
                measures: ["OPEN_SALES_ORDERS.total_records"],
                dimensions: [],
                filters: [],
                timeDimensions: [],
                order: {},
                limit: 1000,
                dataElement: "OPEN_SALES_ORDERS.total_records",
              },
            },
          ],
          drilldownConfig: {
            filterable: true,
            enabled: true,
            title: "Open Orders Details",
            description: "",
            chartType: "data-table",
            config: {
              dataTableConfig: {
                title: "Open Orders Details",
                pdfExportConfig: {
                  enabled: true,
                },
                subtitle:
                  '<span style="display:inline-block;width:8px;height:8px;border-radius:50%;background-color:#F5BEBE;margin:0 4px"></span>Critical shortage <span style="display:inline-block;width:8px;height:8px;border-radius:50%;background-color:#FFCFB3;margin:0 4px"></span>Warning level <span style="display:inline-block;width:8px;height:8px;border-radius:50%;background-color:#FFEEB5;margin:0 4px"></span>Below recommended levels <span style="display:inline-block;width:8px;height:8px;border-radius:50%;background-color:#B7EAD9;margin:0 4px"></span>Adequate stock',
                columns: [
                  {
                    key: "sales_order",
                    title: "Sales Order Id",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "250px",
                    expandable: true,
                    maxLength: 30,
                    expandButtonSize: "sm",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["OPEN_SALES_ORDERS.total_records"],
                        dimensions: ["OPEN_SALES_ORDERS.sales_order"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "OPEN_SALES_ORDERS.sales_order_item_id": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "invoice_number",
                    title: "Invoice Id",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "250px",
                    expandable: true,
                    maxLength: 30,
                    expandButtonSize: "sm",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["OPEN_SALES_ORDERS.total_records"],
                        dimensions: ["OPEN_SALES_ORDERS.invoice_number"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "OPEN_SALES_ORDERS.sales_order_item_id": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "customer_item_number",
                    title: "Wm Item Number",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "250px",
                    expandable: true,
                    maxLength: 30,
                    expandButtonSize: "sm",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["OPEN_SALES_ORDERS.total_records"],
                        dimensions: ["OPEN_SALES_ORDERS.customer_item_number"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "OPEN_SALES_ORDERS.customer_item_number": "asc",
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
                    width: "220px",
                    expandable: true,
                    maxLength: 28,
                    expandButtonSize: "sm",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["OPEN_SALES_ORDERS.total_records"],
                        dimensions: ["OPEN_SALES_ORDERS.customer_name"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "OPEN_SALES_ORDERS.customer_name": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "sku",
                    title: "AZ SKU",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "200px",
                    expandable: true,
                    maxLength: 25,
                    expandButtonSize: "sm",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["OPEN_SALES_ORDERS.total_records"],
                        dimensions: ["OPEN_SALES_ORDERS.sku"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "OPEN_SALES_ORDERS.sku": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "item_type",
                    title: "Item Type",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "200px",
                    expandable: true,
                    maxLength: 25,
                    expandButtonSize: "sm",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["OPEN_SALES_ORDERS.total_records"],
                        dimensions: ["OPEN_SALES_ORDERS.item_type"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "OPEN_SALES_ORDERS.item_type": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "package",
                    title: "Packing Style",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "200px",
                    expandable: true,
                    maxLength: 25,
                    expandButtonSize: "sm",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["OPEN_SALES_ORDERS.total_records"],
                        dimensions: ["OPEN_SALES_ORDERS.package"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "OPEN_SALES_ORDERS.package": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "actual_quantity",
                    title: "Actual Quantity",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "200px",
                    expandable: true,
                    maxLength: 25,
                    expandButtonSize: "sm",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["OPEN_SALES_ORDERS.total_records"],
                        dimensions: ["OPEN_SALES_ORDERS.actual_quantity"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "OPEN_SALES_ORDERS.actual_quantity": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "quantity",
                    title: "Calc Quantity (Lbs)",
                    type: "number",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "150px",
                    align: "right",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["OPEN_SALES_ORDERS.total_records"],
                        dimensions: ["OPEN_SALES_ORDERS.quantity"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "OPEN_SALES_ORDERS.quantity": "asc",
                        },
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
                    width: "150px",
                    align: "center",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["OPEN_SALES_ORDERS.total_records"],
                        dimensions: ["OPEN_SALES_ORDERS.order_date"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "OPEN_SALES_ORDERS.order_date": "desc",
                        },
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
                    width: "200px",
                    align: "center",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["OPEN_SALES_ORDERS.total_records"],
                        dimensions: [
                          "OPEN_SALES_ORDERS.expected_shipment_date",
                        ],
                        filters: [],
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
                    width: "150px",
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
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "OPEN_SALES_ORDERS.status": "asc",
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
                  filters: [],
                  dimensions: [
                    "OPEN_SALES_ORDERS.item_type",
                    "OPEN_SALES_ORDERS.package",
                    "OPEN_SALES_ORDERS.actual_quantity",
                    "OPEN_SALES_ORDERS.sales_order",
                    "OPEN_SALES_ORDERS.invoice_number",
                    "OPEN_SALES_ORDERS.customer_item_number",
                    "OPEN_SALES_ORDERS.customer_name",
                    "OPEN_SALES_ORDERS.sku",
                    "OPEN_SALES_ORDERS.quantity",
                    "OPEN_SALES_ORDERS.order_date",
                    "OPEN_SALES_ORDERS.expected_shipment_date",
                    "OPEN_SALES_ORDERS.status",
                  ],
                  timeDimensions: [],
                  order: {
                    "OPEN_SALES_ORDERS.order_date": "desc",
                  },
                  limit: 1000,
                },
              },
            ],
          },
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
        filterable: true,
      },
      {
        id: "chart-on-hand-inventory",
        infoTag: "on-hand-inventory",
        type: "number",
        title: "On Hand Inventory",
        description: "On Hand Inventory",
        config: {
          hideTitle: false,
          appearance: {
            style: "seamless",
            borderStyle: "curved",
          },
          numberConfig: {
            title: "On Hand Inventory",
            subtitle: "On Hand Inventory",
            prefix: "",
            suffix: "",
            unit: " lbs",
            decimalPlaces: 0,
            showTrend: false,
            size: "md",
            alignment: "left",
            color: "#ef4444",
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
              color: "#ef4444",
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
                measures: ["ON_HAND_INVENTORY.overall_balance_quantity"],
                dimensions: [],
                filters: [],
                timeDimensions: [],
                order: {},
                limit: 1000,
                dataElement: "ON_HAND_INVENTORY.overall_balance_quantity",
              },
            },
          ],
          drilldownConfig: {
            filterable: true,
            enabled: true,
            title: "On Hand Inventory Details",
            description: "Detailed breakdown of On Hand Inventory",
            chartType: "data-table",
            config: {
              dataTableConfig: {
                title: "On Hand Inventory Details",
                pdfExportConfig: {
                  enabled: true,
                },
                subtitle:
                  '<span style="display:inline-block;width:8px;height:8px;border-radius:50%;background-color:#F5BEBE;margin:0 4px"></span>Critical shortage <span style="display:inline-block;width:8px;height:8px;border-radius:50%;background-color:#FFCFB3;margin:0 4px"></span>Warning level <span style="display:inline-block;width:8px;height:8px;border-radius:50%;background-color:#FFEEB5;margin:0 4px"></span>Below recommended levels <span style="display:inline-block;width:8px;height:8px;border-radius:50%;background-color:#B7EAD9;margin:0 4px"></span>Adequate stock',
                columns: [
                  {
                    key: "item_id",
                    title: "Item ID",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "250px",
                    expandable: true,
                    maxLength: 30,
                    expandButtonSize: "sm",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: [],
                        dimensions: ["ON_HAND_INVENTORY.item_id"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "ON_HAND_INVENTORY.item_id": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "batch_number",
                    title: "Batch Number",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "200px",
                    expandable: true,
                    maxLength: 25,
                    expandButtonSize: "sm",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: [],
                        dimensions: ["ON_HAND_INVENTORY.batch_number"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "ON_HAND_INVENTORY.batch_number": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "purchase_order_number",
                    title: "Purchase Order Number",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "350px",
                    expandable: true,
                    maxLength: 45,
                    expandButtonSize: "sm",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: [],
                        dimensions: ["ON_HAND_INVENTORY.purchase_order_number"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "ON_HAND_INVENTORY.purchase_order_number": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "az_sku",
                    title: "AZ SKU",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "350px",
                    expandable: true,
                    maxLength: 45,
                    expandButtonSize: "sm",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: [],
                        dimensions: ["ON_HAND_INVENTORY.az_sku"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "ON_HAND_INVENTORY.az_sku": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "actual_in_quantity",
                    title: "Actual Quantity In",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "200px",
                    expandable: true,
                    maxLength: 25,
                    expandButtonSize: "sm",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: [],
                        dimensions: ["ON_HAND_INVENTORY.actual_in_quantity"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "ON_HAND_INVENTORY.actual_in_quantity": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "total_in_quantity",
                    title: "Quantity In",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "200px",
                    expandable: true,
                    maxLength: 25,
                    expandButtonSize: "sm",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: [],
                        dimensions: ["ON_HAND_INVENTORY.total_in_quantity"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "ON_HAND_INVENTORY.total_in_quantity": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "actual_balance_quantity",
                    title: "Actual Quantity",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "250px",
                    expandable: true,
                    maxLength: 30,
                    expandButtonSize: "sm",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: [],
                        dimensions: [
                          "ON_HAND_INVENTORY.actual_balance_quantity",
                        ],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "ON_HAND_INVENTORY.actual_balance_quantity": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "total_balance_quantity",
                    title: "Quantity Available",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "250px",
                    expandable: true,
                    maxLength: 30,
                    expandButtonSize: "sm",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: [],
                        dimensions: [
                          "ON_HAND_INVENTORY.total_balance_quantity",
                        ],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "ON_HAND_INVENTORY.total_balance_quantity": "asc",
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
                  measures: ["ON_HAND_INVENTORY.overall_balance_quantity"],
                  dimensions: [
                    "ON_HAND_INVENTORY.item_id",
                    "ON_HAND_INVENTORY.purchase_order_number",
                    "ON_HAND_INVENTORY.az_sku",
                    "ON_HAND_INVENTORY.total_balance_quantity",
                    "ON_HAND_INVENTORY.total_in_quantity",
                    "ON_HAND_INVENTORY.batch_number",
                    "ON_HAND_INVENTORY.actual_balance_quantity",
                    "ON_HAND_INVENTORY.actual_in_quantity",
                  ],
                  filters: [],
                  timeDimensions: [],
                  order: {
                    "STOCK_STATUS_ALERT.customer_item_number": "desc",
                  },
                  limit: 1000,
                },
              },
            ],
          },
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
        filterable: true,
      },
      {
        id: "chart-weekly-receipts",
        infoTag: "weekly-receipts-expected",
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
            unit: " items",
            decimalPlaces: 0,
            showTrend: false,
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
              name: "receipts",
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
                measures: ["WEEKLY_RECEIPTS.total_records"],
                dimensions: [],
                filters: [
                  {
                    member: "WEEKLY_RECEIPTS.bill_status",
                    operator: "equals",
                    values: ["Draft", "Open"],
                  },
                ],
                timeDimensions: [],
                order: {},
                limit: 1000,
                dataElement: "WEEKLY_RECEIPTS.total_records",
              },
            },
          ],
          drilldownConfig: {
            filterable: true,
            enabled: true,
            title: "Weekly Receipts Expected Details",
            description:
              "Detailed breakdown of expected weekly receipts from suppliers",
            chartType: "data-table",
            config: {
              dataTableConfig: {
                title: "Weekly Receipts Expected Details",
                pdfExportConfig: {
                  enabled: true,
                },
                subtitle: "ETA from suppliers this week",
                columns: [
                  {
                    key: "customer_item_number",
                    title: "Wm Item Number",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "250px",
                    expandable: true,
                    maxLength: 30,
                    expandButtonSize: "sm",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["WEEKLY_RECEIPTS.total_records"],
                        dimensions: ["WEEKLY_RECEIPTS.customer_item_number"],
                        filters: [
                          {
                            member: "WEEKLY_RECEIPTS.bill_status",
                            operator: "equals",
                            values: ["Draft", "Open"],
                          },
                        ],
                        timeDimensions: [],
                        order: {
                          "WEEKLY_RECEIPTS.customer_item_number": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "purchase_order_number",
                    title: "AZ PO#",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "250px",
                    expandable: true,
                    maxLength: 30,
                    expandButtonSize: "sm",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["WEEKLY_RECEIPTS.total_records"],
                        dimensions: ["WEEKLY_RECEIPTS.purchase_order_number"],
                        filters: [
                          {
                            member: "WEEKLY_RECEIPTS.bill_status",
                            operator: "equals",
                            values: ["Draft"],
                          },
                        ],
                        timeDimensions: [],
                        order: {
                          "WEEKLY_RECEIPTS.vendor_name": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "sku",
                    title: "AZ SKU",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "250px",
                    expandable: true,
                    maxLength: 30,
                    expandButtonSize: "sm",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["WEEKLY_RECEIPTS.total_records"],
                        dimensions: ["WEEKLY_RECEIPTS.sku"],
                        filters: [
                          {
                            member: "WEEKLY_RECEIPTS.bill_status",
                            operator: "equals",
                            values: ["Draft", "Open"],
                          },
                        ],
                        timeDimensions: [],
                        order: {
                          "WEEKLY_RECEIPTS.sku": "asc",
                        },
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
                    width: "220px",
                    expandable: true,
                    maxLength: 28,
                    expandButtonSize: "sm",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["WEEKLY_RECEIPTS.total_records"],
                        dimensions: ["WEEKLY_RECEIPTS.sku_name"],
                        filters: [
                          {
                            member: "WEEKLY_RECEIPTS.bill_status",
                            operator: "equals",
                            values: ["Draft", "Open"],
                          },
                        ],
                        timeDimensions: [],
                        order: {
                          "WEEKLY_RECEIPTS.sku_name": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "item_type",
                    title: "Item Type",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "220px",
                    expandable: true,
                    maxLength: 28,
                    expandButtonSize: "sm",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["WEEKLY_RECEIPTS.total_records"],
                        dimensions: ["WEEKLY_RECEIPTS.item_type"],
                        filters: [
                          {
                            member: "WEEKLY_RECEIPTS.bill_status",
                            operator: "equals",
                            values: ["Draft", "Open"],
                          },
                        ],
                        timeDimensions: [],
                        order: {
                          "WEEKLY_RECEIPTS.item_type": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "wk_nbr",
                    title: "Week Number",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "220px",
                    expandable: true,
                    maxLength: 28,
                    expandButtonSize: "sm",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["WEEKLY_RECEIPTS.total_records"],
                        dimensions: ["WEEKLY_RECEIPTS.wk_nbr"],
                        filters: [
                          {
                            member: "WEEKLY_RECEIPTS.bill_status",
                            operator: "equals",
                            values: ["Draft", "Open"],
                          },
                        ],
                        timeDimensions: [],
                        order: {
                          "WEEKLY_RECEIPTS.wk_nbr": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "package",
                    title: "Packing Style",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "220px",
                    expandable: true,
                    maxLength: 28,
                    expandButtonSize: "sm",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["WEEKLY_RECEIPTS.total_records"],
                        dimensions: ["WEEKLY_RECEIPTS.package"],
                        filters: [
                          {
                            member: "WEEKLY_RECEIPTS.bill_status",
                            operator: "equals",
                            values: ["Draft", "Open"],
                          },
                        ],
                        timeDimensions: [],
                        order: {
                          "WEEKLY_RECEIPTS.package": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "actual_quantity",
                    title: "Actual Quantity",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "220px",
                    expandable: true,
                    maxLength: 28,
                    expandButtonSize: "sm",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["WEEKLY_RECEIPTS.total_records"],
                        dimensions: ["WEEKLY_RECEIPTS.actual_quantity"],
                        filters: [
                          {
                            member: "WEEKLY_RECEIPTS.bill_status",
                            operator: "equals",
                            values: ["Draft", "Open"],
                          },
                        ],
                        timeDimensions: [],
                        order: {
                          "WEEKLY_RECEIPTS.actual_quantity": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "expected_quantity",
                    title: "Calc Quantity (Lbs)",
                    type: "number",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "180px",
                    align: "right",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["WEEKLY_RECEIPTS.total_records"],
                        dimensions: ["WEEKLY_RECEIPTS.expected_quantity"],
                        filters: [
                          {
                            member: "WEEKLY_RECEIPTS.bill_status",
                            operator: "equals",
                            values: ["Draft", "Open"],
                          },
                        ],
                        timeDimensions: [],
                        order: {
                          "WEEKLY_RECEIPTS.expected_quantity": "desc",
                        },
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
                    width: "150px",
                    align: "center",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["WEEKLY_RECEIPTS.total_records"],
                        dimensions: ["WEEKLY_RECEIPTS.eta"],
                        filters: [
                          {
                            member: "WEEKLY_RECEIPTS.bill_status",
                            operator: "equals",
                            values: ["Draft", "Open"],
                          },
                        ],
                        timeDimensions: [],
                        order: {
                          "WEEKLY_RECEIPTS.eta": "asc",
                        },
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
                    width: "200px",
                    expandable: true,
                    maxLength: 25,
                    expandButtonSize: "sm",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["WEEKLY_RECEIPTS.total_records"],
                        dimensions: ["WEEKLY_RECEIPTS.vessel"],
                        filters: [
                          {
                            member: "WEEKLY_RECEIPTS.bill_status",
                            operator: "equals",
                            values: ["Draft", "Open"],
                          },
                        ],
                        timeDimensions: [],
                        order: {
                          "WEEKLY_RECEIPTS.vessel": "asc",
                        },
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
                    width: "150px",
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
                            member: "WEEKLY_RECEIPTS.bill_status",
                            operator: "equals",
                            values: ["Draft", "Open"],
                          },
                        ],
                        timeDimensions: [],
                        order: {
                          "WEEKLY_RECEIPTS.bill_status": "asc",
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
                      member: "WEEKLY_RECEIPTS.bill_status",
                      operator: "equals",
                      values: ["Draft", "Open"],
                    },
                  ],
                  dimensions: [
                    "WEEKLY_RECEIPTS.customer_item_number",
                    "WEEKLY_RECEIPTS.item_type",
                    "WEEKLY_RECEIPTS.package",
                    "WEEKLY_RECEIPTS.actual_quantity",
                    "WEEKLY_RECEIPTS.purchase_order_number",
                    "WEEKLY_RECEIPTS.bill_item_id",
                    "WEEKLY_RECEIPTS.sku",
                    "WEEKLY_RECEIPTS.sku_name",
                    "WEEKLY_RECEIPTS.expected_quantity",
                    "WEEKLY_RECEIPTS.eta",
                    "WEEKLY_RECEIPTS.wk_nbr",
                    "WEEKLY_RECEIPTS.vessel",
                    "WEEKLY_RECEIPTS.bill_status",
                  ],
                  timeDimensions: [],
                  order: {
                    "WEEKLY_RECEIPTS.eta": "asc",
                  },
                  limit: 1000,
                },
              },
            ],
          },
        },
        position: {
          x: 9.6,
          y: 0,
          width: 2.4,
          height: 1.04,
        },
        isResizable: true,
        isDraggable: true,
        isEditable: true,
        filterable: true,
      },
      {
        id: "chart-on-water-inventory",
        infoTag: "on-water-inventory",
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
            unit: " items",
            decimalPlaces: 0,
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
              name: "water",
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
                measures: ["ON_WATER_INVENTORY.total_records"],
                dimensions: [],
                filters: [],
                timeDimensions: [],
                order: {},
                limit: 1000,
                dataElement: "ON_WATER_INVENTORY.total_records",
              },
            },
          ],
          drilldownConfig: {
            filterable: true,
            enabled: true,
            title: "On Water Inventory Details",
            description:
              "Detailed breakdown of on water inventory goods shipped but not yet delivered",
            chartType: "data-table",
            config: {
              dataTableConfig: {
                title: "On Water Inventory Details",
                pdfExportConfig: {
                  enabled: true,
                },
                subtitle: "Goods shipped, not yet delivered",
                columns: [
                  {
                    key: "customer_item_number",
                    title: "Customer Item Number",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "250px",
                    expandable: true,
                    maxLength: 30,
                    expandButtonSize: "sm",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["ON_WATER_INVENTORY.total_records"],
                        dimensions: ["ON_WATER_INVENTORY.customer_item_number"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "ON_WATER_INVENTORY.customer_item_number": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "sku",
                    title: "AZ SKU",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "200px",
                    expandable: true,
                    maxLength: 28,
                    expandButtonSize: "sm",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["ON_WATER_INVENTORY.total_records"],
                        dimensions: ["ON_WATER_INVENTORY.sku"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "ON_WATER_INVENTORY.sku": "asc",
                        },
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
                    width: "200px",
                    expandable: true,
                    maxLength: 28,
                    expandButtonSize: "sm",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["ON_WATER_INVENTORY.total_records"],
                        dimensions: ["ON_WATER_INVENTORY.sku_name"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "ON_WATER_INVENTORY.sku_name": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "item_type",
                    title: "Item Type",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "200px",
                    expandable: true,
                    maxLength: 28,
                    expandButtonSize: "sm",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["ON_WATER_INVENTORY.total_records"],
                        dimensions: ["ON_WATER_INVENTORY.item_type"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "ON_WATER_INVENTORY.item_type": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "wm_yr_wk_nbr",
                    title: "Week Number",
                    type: "string",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "200px",
                    expandable: true,
                    maxLength: 28,
                    expandButtonSize: "sm",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["ON_WATER_INVENTORY.total_records"],
                        dimensions: ["ON_WATER_INVENTORY.wm_yr_wk_nbr"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "ON_WATER_INVENTORY.wm_yr_wk_nbr": "asc",
                        },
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
                    width: "180px",
                    align: "right",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["ON_WATER_INVENTORY.total_records"],
                        dimensions: ["ON_WATER_INVENTORY.expected_quantity"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "ON_WATER_INVENTORY.expected_quantity": "desc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "rolling_expected_quantity",
                    title: "On Water Quantity",
                    type: "number",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "180px",
                    align: "right",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["ON_WATER_INVENTORY.total_records"],
                        dimensions: [
                          "ON_WATER_INVENTORY.rolling_expected_quantity",
                        ],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "ON_WATER_INVENTORY.rolling_expected_quantity":
                            "desc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "total_on_water_containers",
                    title: "Total On Water Containers",
                    type: "number",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "150px",
                    align: "center",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["ON_WATER_INVENTORY.total_records"],
                        dimensions: [
                          "ON_WATER_INVENTORY.total_on_water_containers",
                        ],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "ON_WATER_INVENTORY.total_on_water_containers": "asc",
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
                  measures: ["ON_WATER_INVENTORY.total_records"],
                  filters: [],
                  dimensions: [
                    "ON_WATER_INVENTORY.actual_quantity",
                    "ON_WATER_INVENTORY.customer_item_number",
                    "ON_WATER_INVENTORY.customer_name",
                    "ON_WATER_INVENTORY.expected_quantity",
                    "ON_WATER_INVENTORY.rolling_expected_quantity",
                    "ON_WATER_INVENTORY.sku",
                    "ON_WATER_INVENTORY.sku_name",
                    "ON_WATER_INVENTORY.item_type",
                    "ON_WATER_INVENTORY.total_on_water_containers",
                    "ON_WATER_INVENTORY.wm_yr_wk_nbr",
                  ],
                  timeDimensions: [],
                  order: {
                    "ON_WATER_INVENTORY.customer_item_number": "desc",
                    "ON_WATER_INVENTORY.sku": "asc",
                    "ON_WATER_INVENTORY.wm_yr_wk_nbr": "asc",
                  },
                  limit: 1000,
                },
              },
            ],
          },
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
        filterable: true,
      },
      {
        id: "chart-stock-status-alert-2",
        infoTag: "unshipped-quantity",
        type: "number",
        title: "Unshipped Quantity",
        description: "Unshipped Quantities requiring attention",
        config: {
          hideTitle: false,
          appearance: {
            style: "seamless",
            borderStyle: "curved",
          },
          numberConfig: {
            title: "Unshipped Quantity",
            subtitle: "Unshipped Quantities requiring attention",
            prefix: "",
            suffix: "",
            unit: " items",
            decimalPlaces: 0,
            showTrend: false,
            size: "md",
            alignment: "left",
            color: "#ef4444",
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
              color: "#ef4444",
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
                measures: ["UNSHIPPED.distinct_purchase_order_items"],
                dimensions: [],
                filters: [],
                timeDimensions: [],
                order: {},
                limit: 1000,
                dataElement: "UNSHIPPED.distinct_purchase_order_items",
              },
            },
          ],
          drilldownConfig: {
            filterable: true,
            enabled: true,
            title: "Unshipped Quantities Details",
            description:
              "Detailed breakdown of Unshipped Quantities requiring attention",
            chartType: "data-table",
            config: {
              dataTableConfig: {
                title: "Unshipped Quantities Details",
                pdfExportConfig: {
                  enabled: true,
                },
                subtitle:
                  '<span style="display:inline-block;width:8px;height:8px;border-radius:50%;background-color:#F5BEBE;margin:0 4px"></span>Critical shortage <span style="display:inline-block;width:8px;height:8px;border-radius:50%;background-color:#FFCFB3;margin:0 4px"></span>Warning level <span style="display:inline-block;width:8px;height:8px;border-radius:50%;background-color:#FFEEB5;margin:0 4px"></span>Below recommended levels <span style="display:inline-block;width:8px;height:8px;border-radius:50%;background-color:#B7EAD9;margin:0 4px"></span>Adequate stock',
                columns: [
                  {
                    key: "customer_item_number",
                    title: "Customer Item Number",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "250px",
                    expandable: true,
                    maxLength: 30,
                    expandButtonSize: "sm",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["UNSHIPPED.total_records"],
                        dimensions: ["UNSHIPPED.customer_item_number"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "UNSHIPPED.customer_item_number": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "az_sku",
                    title: "AZ SKU",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "200px",
                    expandable: true,
                    maxLength: 25,
                    expandButtonSize: "sm",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["UNSHIPPED.total_records"],
                        dimensions: ["UNSHIPPED.az_sku"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "UNSHIPPED.az_sku": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "customer_item_name",
                    title: "Customer Item Name",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "350px",
                    expandable: true,
                    maxLength: 45,
                    expandButtonSize: "sm",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["UNSHIPPED.total_records"],
                        dimensions: ["UNSHIPPED.customer_item_name"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "UNSHIPPED.customer_item_name": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "item_type",
                    title: "Item Type",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "200px",
                    expandable: true,
                    maxLength: 25,
                    expandButtonSize: "sm",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["UNSHIPPED.total_records"],
                        dimensions: ["UNSHIPPED.item_type"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "UNSHIPPED.item_type": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "purchase_order_number",
                    title: "Purchase Order Number",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "250px",
                    expandable: true,
                    maxLength: 30,
                    expandButtonSize: "sm",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["UNSHIPPED.total_records"],
                        dimensions: ["UNSHIPPED.purchase_order_number"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "UNSHIPPED.purchase_order_number": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "created_at",
                    title: "PO Created At",
                    type: "date",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "220px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["UNSHIPPED.total_records"],
                        dimensions: ["UNSHIPPED.created_at"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "UNSHIPPED.created_at": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "quantity",
                    title: "Quantity",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "170px",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["UNSHIPPED.total_records"],
                        dimensions: ["UNSHIPPED.quantity"],
                        filters: [],
                        timeDimensions: [],
                        order: {
                          "UNSHIPPED.quantity": "asc",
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
                    "UNSHIPPED.customer_item_number",
                    "UNSHIPPED.az_sku",
                    "UNSHIPPED.customer_item_name",
                    "UNSHIPPED.item_type",
                    "UNSHIPPED.purchase_order_id",
                    "UNSHIPPED.purchase_order_item_id",
                    "UNSHIPPED.purchase_order_number",
                    "UNSHIPPED.created_at",
                    "UNSHIPPED.quantity",
                  ],
                  filters: [],
                  timeDimensions: [],
                  order: {
                    "STOCK_STATUS_ALERT.customer_item_number": "desc",
                  },
                  limit: 1000,
                },
              },
            ],
          },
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
        filterable: true,
      },
      {
        id: "chart-on-hold-inventory",
        infoTag: "on-hold-inventory",
        type: "number",
        title: "On Hold Inventory",
        description: "On hold inventory",
        config: {
          hideTitle: false,
          appearance: {
            style: "seamless",
            borderStyle: "curved",
          },
          numberConfig: {
            title: "On Hold Inventory",
            subtitle: "On hold inventory",
            prefix: "",
            suffix: "",
            unit: " items",
            decimalPlaces: 0,
            showTrend: false,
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
              name: "on-hold-inventory",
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
                measures: ["ON_HOLD_INVENTORY.total_records"],
                dimensions: [],
                filters: [
                  {
                    member: "ON_HOLD_INVENTORY.bill_status",
                    operator: "equals",
                    values: ["Draft"],
                  },
                ],
                timeDimensions: [],
                order: {},
                limit: 1000,
                dataElement: "ON_HOLD_INVENTORY.total_records",
              },
            },
          ],
          drilldownConfig: {
            filterable: true,
            enabled: true,
            title: "On Hold Inventory Details",
            description: "Detailed breakdown of on hold inventory",
            chartType: "data-table",
            config: {
              dataTableConfig: {
                title: "On Hold Inventory Details",
                pdfExportConfig: {
                  enabled: true,
                },
                subtitle: "On hold inventory",
                columns: [
                  {
                    key: "customer_item_number",
                    title: "Wm Item Number",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "250px",
                    expandable: true,
                    maxLength: 30,
                    expandButtonSize: "sm",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["ON_HOLD_INVENTORY.total_records"],
                        dimensions: ["ON_HOLD_INVENTORY.customer_item_number"],
                        filters: [
                          {
                            member: "ON_HOLD_INVENTORY.bill_status",
                            operator: "equals",
                            values: ["Draft"],
                          },
                        ],
                        timeDimensions: [],
                        order: {
                          "ON_HOLD_INVENTORY.customer_item_number": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "purchase_order_number",
                    title: "AZ PO#",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "250px",
                    expandable: true,
                    maxLength: 30,
                    expandButtonSize: "sm",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["ON_HOLD_INVENTORY.total_records"],
                        dimensions: ["ON_HOLD_INVENTORY.purchase_order_number"],
                        filters: [
                          {
                            member: "ON_HOLD_INVENTORY.bill_status",
                            operator: "equals",
                            values: ["Draft"],
                          },
                        ],
                        timeDimensions: [],
                        order: {
                          "ON_HOLD_INVENTORY.vendor_name": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "sku",
                    title: "AZ SKU",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "250px",
                    expandable: true,
                    maxLength: 30,
                    expandButtonSize: "sm",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["ON_HOLD_INVENTORY.total_records"],
                        dimensions: ["ON_HOLD_INVENTORY.sku"],
                        filters: [
                          {
                            member: "ON_HOLD_INVENTORY.bill_status",
                            operator: "equals",
                            values: ["Draft"],
                          },
                        ],
                        timeDimensions: [],
                        order: {
                          "ON_HOLD_INVENTORY.sku": "asc",
                        },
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
                    width: "220px",
                    expandable: true,
                    maxLength: 28,
                    expandButtonSize: "sm",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["ON_HOLD_INVENTORY.total_records"],
                        dimensions: ["ON_HOLD_INVENTORY.sku_name"],
                        filters: [
                          {
                            member: "ON_HOLD_INVENTORY.bill_status",
                            operator: "equals",
                            values: ["Draft"],
                          },
                        ],
                        timeDimensions: [],
                        order: {
                          "ON_HOLD_INVENTORY.sku_name": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "item_type",
                    title: "Item Type",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "220px",
                    expandable: true,
                    maxLength: 28,
                    expandButtonSize: "sm",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["ON_HOLD_INVENTORY.total_records"],
                        dimensions: ["ON_HOLD_INVENTORY.item_type"],
                        filters: [
                          {
                            member: "ON_HOLD_INVENTORY.bill_status",
                            operator: "equals",
                            values: ["Draft"],
                          },
                        ],
                        timeDimensions: [],
                        order: {
                          "ON_HOLD_INVENTORY.item_type": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "wk_nbr",
                    title: "Week Number",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "220px",
                    expandable: true,
                    maxLength: 28,
                    expandButtonSize: "sm",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["ON_HOLD_INVENTORY.total_records"],
                        dimensions: ["ON_HOLD_INVENTORY.wk_nbr"],
                        filters: [
                          {
                            member: "ON_HOLD_INVENTORY.bill_status",
                            operator: "equals",
                            values: ["Draft"],
                          },
                        ],
                        timeDimensions: [],
                        order: {
                          "ON_HOLD_INVENTORY.wk_nbr": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "package",
                    title: "Packing Style",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "220px",
                    expandable: true,
                    maxLength: 28,
                    expandButtonSize: "sm",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["ON_HOLD_INVENTORY.total_records"],
                        dimensions: ["ON_HOLD_INVENTORY.package"],
                        filters: [
                          {
                            member: "ON_HOLD_INVENTORY.bill_status",
                            operator: "equals",
                            values: ["Draft"],
                          },
                        ],
                        timeDimensions: [],
                        order: {
                          "ON_HOLD_INVENTORY.package": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "actual_quantity",
                    title: "Actual Quantity",
                    type: "text",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "220px",
                    expandable: true,
                    maxLength: 28,
                    expandButtonSize: "sm",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["ON_HOLD_INVENTORY.total_records"],
                        dimensions: ["ON_HOLD_INVENTORY.actual_quantity"],
                        filters: [
                          {
                            member: "ON_HOLD_INVENTORY.bill_status",
                            operator: "equals",
                            values: ["Draft"],
                          },
                        ],
                        timeDimensions: [],
                        order: {
                          "WEEKLY_RECEIPTS.actual_quantity": "asc",
                        },
                        limit: 1000,
                      },
                    },
                  },
                  {
                    key: "expected_quantity",
                    title: "Calc Quantity (Lbs)",
                    type: "number",
                    sortable: true,
                    filterable: true,
                    multiSelect: true,
                    width: "180px",
                    align: "right",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["ON_HOLD_INVENTORY.total_records"],
                        dimensions: ["ON_HOLD_INVENTORY.expected_quantity"],
                        filters: [
                          {
                            member: "ON_HOLD_INVENTORY.bill_status",
                            operator: "equals",
                            values: ["Draft"],
                          },
                        ],
                        timeDimensions: [],
                        order: {
                          "ON_HOLD_INVENTORY.expected_quantity": "desc",
                        },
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
                    width: "150px",
                    align: "center",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["ON_HOLD_INVENTORY.total_records"],
                        dimensions: ["ON_HOLD_INVENTORY.eta"],
                        filters: [
                          {
                            member: "ON_HOLD_INVENTORY.bill_status",
                            operator: "equals",
                            values: ["Draft"],
                          },
                        ],
                        timeDimensions: [],
                        order: {
                          "ON_HOLD_INVENTORY.eta": "asc",
                        },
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
                    width: "200px",
                    expandable: true,
                    maxLength: 25,
                    expandButtonSize: "sm",
                    filterQuery: {
                      source: "cube",
                      cubeQuery: {
                        measures: ["ON_HOLD_INVENTORY.total_records"],
                        dimensions: ["ON_HOLD_INVENTORY.vessel"],
                        filters: [
                          {
                            member: "ON_HOLD_INVENTORY.bill_status",
                            operator: "equals",
                            values: ["Draft"],
                          },
                        ],
                        timeDimensions: [],
                        order: {
                          "ON_HOLD_INVENTORY.vessel": "asc",
                        },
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
                    width: "150px",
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
                        measures: ["ON_HOLD_INVENTORY.total_records"],
                        dimensions: ["ON_HOLD_INVENTORY.bill_status"],
                        filters: [
                          {
                            member: "ON_HOLD_INVENTORY.bill_status",
                            operator: "equals",
                            values: ["Draft"],
                          },
                        ],
                        timeDimensions: [],
                        order: {
                          "WEEKLY_RECEIPTS.bill_status": "asc",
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
                      member: "ON_HOLD_INVENTORY.bill_status",
                      operator: "equals",
                      values: ["Draft"],
                    },
                  ],
                  dimensions: [
                    "ON_HOLD_INVENTORY.customer_item_number",
                    "ON_HOLD_INVENTORY.item_type",
                    "ON_HOLD_INVENTORY.package",
                    "ON_HOLD_INVENTORY.actual_quantity",
                    "ON_HOLD_INVENTORY.purchase_order_number",
                    "ON_HOLD_INVENTORY.bill_item_id",
                    "ON_HOLD_INVENTORY.sku",
                    "ON_HOLD_INVENTORY.sku_name",
                    "ON_HOLD_INVENTORY.expected_quantity",
                    "ON_HOLD_INVENTORY.eta",
                    "ON_HOLD_INVENTORY.wk_nbr",
                    "ON_HOLD_INVENTORY.vessel",
                    "ON_HOLD_INVENTORY.bill_status",
                  ],
                  timeDimensions: [],
                  order: {
                    "ON_HOLD_INVENTORY.eta": "asc",
                  },
                  limit: 1000,
                },
              },
            ],
          },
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
        filterable: true,
      },
      {
        id: "chart-enhanced-forecasting-table",
        type: "forecasting-table",
        infoTag: "weekly-planning-matrix",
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
              '<div style="width:100%;display:flex;align-items:center;justify-content:space-between;"><div>Stock status by SKU and week.</div><div style="display:flex;align-items:center;gap:4px;"><div style="display:flex;align-items:center;color:#000;"><span style="color:#71717a;">Color Coding:</span> <span style="display:inline-block;width:16px;height:16px;border-radius:5px;background-color:#F5BEBE;margin:0 7px;color:#000"></span>Critical shortage <span style="display:inline-block;width:16px;height:16px;border-radius:5px;background-color:#FFCFB3;margin:0 7px;color:#000"></span>Warning level <span style="display:inline-block;width:16px;height:16px;border-radius:5px;background-color:#FFEEB5;margin:0 7px;color:#000"></span>Below recommended levels <span style="display:inline-block;width:16px;height:16px;border-radius:5px;background-color:#B7EAD9;margin:0 7px;color:#000"></span>Adequate stock</div></div>',
            titleIcon: {
              name: "package",
              color: "#6B7280",
              size: 20,
            },
            weekOffset: -5,
            filterPastWeeks: true,
            mainColumnsCollapsible: true,
            queries: {
              mainDataQuery: {
                id: "forecasting-main-data",
                description: "Main forecasting data for left columns",
                source: "cube",
                cubeQuery: {
                  measures: [],
                  dimensions: [
                    "ITEM_VENDOR_SUMMARY.customer_item_number",
                    "ITEM_VENDOR_SUMMARY.sku",
                    "ITEM_VENDOR_SUMMARY.item_name",
                    "ITEM_VENDOR_SUMMARY.item_type",
                    "ITEM_VENDOR_SUMMARY.vendor",
                    "ITEM_VENDOR_SUMMARY.vendor_id",
                    "ITEM_VENDOR_SUMMARY.moq",
                  ],
                  filters: [],
                  timeDimensions: [],
                  order: {},
                },
                context: {
                  vendor_id: "1410873000000201701",
                },
                cache: {
                  enabled: true,
                  ttl: 300,
                },
              },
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
                },
                cache: {
                  enabled: true,
                  ttl: 600,
                },
              },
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
                    "WEEKWISE_CAL.on_hold_quantity",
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
                      values: ["{{itemNumber}}"],
                    },
                  ],

                  timeDimensions: [],
                  order: {},
                },
                context: {
                  vendor_id: "1410873000000201701",
                },
                cache: {
                  enabled: true,
                  ttl: 300,
                },
              },
              globalFilters: [
                {
                  member: "status",
                  operator: "equals",
                  values: ["active"],
                },
              ],
              executionStrategy: "parallel",
              autoRefresh: true,
              refreshInterval: 300000,
            },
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
                key: "sku",
                title: "SKU",
                type: "text",
                sortable: true,
                filterable: true,
                width: "100px",
                align: "left",
              },
              {
                key: "item_name",
                title: "Item Name",
                type: "text",
                sortable: true,
                filterable: true,
                expandable: true,
                width: "280px",
                align: "left",
              },
              {
                key: "item_type",
                title: "Type",
                type: "text",
                sortable: true,
                filterable: true,
                expandable: true,
                width: "120px",
                align: "left",
              },
              {
                key: "moq",
                title: "MOQ",
                type: "number",
                sortable: true,
                filterable: true,
                width: "100px",
                align: "right",
              },
            ],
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
            sidePanel: {
              enabled: true,

              title: "Item Details",
              panelDataQuery: {
                id: "forecasting-panel-data",
                description: "Detailed panel data for selected item",
                source: "cube",
                cubeQuery: {
                  measures: [],
                  dimensions: [
                    "CURRENT_WEEKWISE_CAL_W0_FILTER.wm_item_nbr",
                    "CURRENT_WEEKWISE_CAL_W0_FILTER.wm_yr_wk_nbr",
                    "CURRENT_WEEKWISE_CAL_W0_FILTER.fcst_wm_yr_wk_nbr",
                    "CURRENT_WEEKWISE_CAL_W0_FILTER.forecast",
                    "CURRENT_WEEKWISE_CAL_W0_FILTER.sku",
                    "CURRENT_WEEKWISE_CAL_W0_FILTER.item_name",
                    "CURRENT_WEEKWISE_CAL_W0_FILTER.customer_name",
                    "CURRENT_WEEKWISE_CAL_W0_FILTER.item_type",
                    "CURRENT_WEEKWISE_CAL_W0_FILTER.moq",
                    "CURRENT_WEEKWISE_CAL_W0_FILTER.wos_status",
                    "CURRENT_WEEKWISE_CAL_W0_FILTER.on_water_receipts",
                    "CURRENT_WEEKWISE_CAL_W0_FILTER.weekly_receipts",
                    "CURRENT_WEEKWISE_CAL_W0_FILTER.open_order_quantity",
                    "CURRENT_WEEKWISE_CAL_W0_FILTER.net_quantity",
                    "CURRENT_WEEKWISE_CAL_W0_FILTER.total_container_on_water_receipts",
                    "CURRENT_WEEKWISE_CAL_W0_FILTER.total_container_weekly_receipts",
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
              exportQuery: {
                source: "cube",
                cubeQuery: {
                  measures: [],
                  dimensions: [
                    "WEEKWISE_CAL.wm_item_nbr",
                    "WEEKWISE_CAL.wm_yr_wk_nbr",
                    "WEEKWISE_CAL.item_type",
                    "WEEKWISE_CAL.moq",
                    "WEEKWISE_CAL.forecast",
                    "WEEKWISE_CAL.open_order_quantity",
                    "WEEKWISE_CAL.whi_quantity",
                    "WEEKWISE_CAL.weekly_receipts",
                    "WEEKWISE_CAL.on_water_receipts",
                    "WEEKWISE_CAL.on_hold_quantity",
                    "WEEKWISE_CAL.total_container_on_water_receipts",
                    "WEEKWISE_CAL.total_container_weekly_receipts",
                    "WEEKWISE_CAL.incoming_recommendation",
                    "WEEKWISE_CAL.total_container_incoming_recommendation",
                    "WEEKWISE_CAL.net_quantity",
                    "WEEKWISE_CAL.wos",
                    "WEEKWISE_CAL.wos_status",
                  ],
                  segments: [],
                  filters: [],
                  timeDimensions: [],
                  order: {
                    "WEEKWISE_CAL.sku": "asc",
                    "WEEKWISE_CAL.wm_item_nbr": "asc",
                    "WEEKWISE_CAL.wm_yr_wk_nbr": "asc",
                    "WEEKWISE_CAL.item_type": "asc",
                  },
                },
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
        position: {
          x: 0,
          y: 1.2,
          width: 12,
          height: 5,
        },
        isResizable: true,
        isDraggable: true,
        isEditable: true,
        filterable: true,
      },
      {
        id: "chart-weekly-shipment-matrix",
        infoTag: "weekly-shipment-matrix",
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
            weekOffset: -5,
            data: [],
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
            expandable: false,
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
                  filters: [],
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
              exportQuery: {
                source: "cube",
                cubeQuery: {
                  measures: [
                    "WEEKWISE_CAL_W0_FILTER.total_container_weekly_receipts_measure",
                  ],
                  dimensions: [
                    "WEEKWISE_CAL_W0_FILTER.item_type",
                    "WEEKWISE_CAL_W0_FILTER.wm_item_nbr",
                    "WEEKWISE_CAL_W0_FILTER.sku",
                    "WEEKWISE_CAL_W0_FILTER.item_name",
                    "WEEKWISE_CAL_W0_FILTER.customer_name",
                    "WEEKWISE_CAL_W0_FILTER.wm_yr_wk_nbr",
                    "WEEKWISE_CAL_W0_FILTER.moq",
                    "WEEKWISE_CAL_W0_FILTER.weekly_receipts",
                  ],
                  segments: [],
                  filters: [
                    {
                      member:
                        "WEEKWISE_CAL_W0_FILTER.total_container_weekly_receipts_measure",
                      operator: "gt",
                      values: ["0"],
                    },
                  ],
                  order: {},
                },
              },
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
            drilldownConfig: {
              enabled: true,
              title: "Weekly Shipment Details",
              description: "Detailed breakdown of weekly shipments",
              chartType: "data-table",
              config: {
                dataTableConfig: {
                  title: "Weekly Shipment Details",
                  subtitle: "Filtered by item type and week",
                  columns: [
                    {
                      key: "item_type",
                      title: "Item Type",
                      type: "text",
                      sortable: true,
                      filterable: true,
                      filterQuery: {
                        source: "cube",
                        cubeQuery: {
                          measures: [
                            "WEEKWISE_CAL_W0_FILTER.total_container_weekly_receipts_measure",
                          ],
                          dimensions: ["WEEKWISE_CAL_W0_FILTER.item_type"],
                          filters: [],
                          timeDimensions: [],
                          order: {
                            "UNSHIPPED.item_type": "asc",
                          },
                          limit: 1000,
                        },
                      },
                      width: "200px",
                      expandable: true,
                      maxLength: 25,
                      expandButtonSize: "sm",
                    },
                    {
                      key: "wm_item_nbr",
                      title: "Item Number",
                      type: "text",
                      sortable: true,
                      filterable: true,
                      filterQuery: {
                        source: "cube",
                        cubeQuery: {
                          measures: [
                            "WEEKWISE_CAL_W0_FILTER.total_container_weekly_receipts_measure",
                          ],
                          dimensions: ["WEEKWISE_CAL_W0_FILTER.wm_item_nbr"],
                          filters: [],
                          timeDimensions: [],
                          order: {
                            "UNSHIPPED.wm_item_nbr": "asc",
                          },
                          limit: 1000,
                        },
                      },
                      width: "200px",
                      expandable: true,
                      maxLength: 25,
                      expandButtonSize: "sm",
                    },
                    {
                      key: "sku",
                      title: "AZ SKU",
                      type: "text",
                      sortable: true,
                      filterable: true,
                      filterQuery: {
                        source: "cube",
                        cubeQuery: {
                          measures: [
                            "WEEKWISE_CAL_W0_FILTER.total_container_weekly_receipts_measure",
                          ],
                          dimensions: ["WEEKWISE_CAL_W0_FILTER.sku"],
                          filters: [],
                          timeDimensions: [],
                          order: {
                            "UNSHIPPED.sku": "asc",
                          },
                          limit: 1000,
                        },
                      },
                      width: "200px",
                      expandable: true,
                      maxLength: 25,
                      expandButtonSize: "sm",
                    },
                    {
                      key: "item_name",
                      title: "Item Name",
                      type: "text",
                      sortable: true,
                      filterable: true,
                      filterQuery: {
                        source: "cube",
                        cubeQuery: {
                          measures: [
                            "WEEKWISE_CAL_W0_FILTER.total_container_weekly_receipts_measure",
                          ],
                          dimensions: ["WEEKWISE_CAL_W0_FILTER.item_name"],
                          filters: [],
                          timeDimensions: [],
                          order: {
                            "UNSHIPPED.item_name": "asc",
                          },
                          limit: 1000,
                        },
                      },
                      width: "300px",
                      expandable: true,
                      maxLength: 35,
                      expandButtonSize: "sm",
                    },
                    {
                      key: "customer_name",
                      title: "Customer Name",
                      type: "text",
                      sortable: true,
                      filterable: true,
                      filterQuery: {
                        source: "cube",
                        cubeQuery: {
                          measures: [
                            "WEEKWISE_CAL_W0_FILTER.total_container_weekly_receipts_measure",
                          ],
                          dimensions: ["WEEKWISE_CAL_W0_FILTER.customer_name"],
                          filters: [],
                          timeDimensions: [],
                          order: {
                            "UNSHIPPED.customer_name": "asc",
                          },
                          limit: 1000,
                        },
                      },
                      width: "200px",
                      expandable: true,
                      maxLength: 25,
                      expandButtonSize: "sm",
                    },
                    {
                      key: "wm_yr_wk_nbr",
                      title: "Week",
                      type: "text",
                      sortable: true,
                      filterable: true,
                      filterQuery: {
                        source: "cube",
                        cubeQuery: {
                          measures: [
                            "WEEKWISE_CAL_W0_FILTER.total_container_weekly_receipts_measure",
                          ],
                          dimensions: ["WEEKWISE_CAL_W0_FILTER.wm_yr_wk_nbr"],
                          filters: [],
                          timeDimensions: [],
                          order: {
                            "UNSHIPPED.wm_yr_wk_nbr": "asc",
                          },
                          limit: 1000,
                        },
                      },
                      width: "150px",
                      expandable: true,
                      maxLength: 15,
                      expandButtonSize: "sm",
                    },
                    {
                      key: "weekly_receipts",
                      title: "Weekly Receipts",
                      type: "number",
                      sortable: true,
                      filterable: true,
                      filterQuery: {
                        source: "cube",
                        cubeQuery: {
                          measures: [
                            "WEEKWISE_CAL_W0_FILTER.total_container_weekly_receipts_measure",
                          ],
                          dimensions: [
                            "WEEKWISE_CAL_W0_FILTER.weekly_receipts",
                          ],
                          filters: [],
                          timeDimensions: [],
                          order: {
                            "UNSHIPPED.weekly_receipts": "asc",
                          },
                          limit: 1000,
                        },
                      },
                      width: "170px",
                    },
                    {
                      key: "moq",
                      title: "MOQ",
                      type: "number",
                      sortable: true,
                      filterable: true,
                      filterQuery: {
                        source: "cube",
                        cubeQuery: {
                          measures: [
                            "WEEKWISE_CAL_W0_FILTER.total_container_weekly_receipts_measure",
                          ],
                          dimensions: ["WEEKWISE_CAL_W0_FILTER.moq"],
                          filters: [],
                          timeDimensions: [],
                          order: {
                            "UNSHIPPED.moq": "asc",
                          },
                          limit: 1000,
                        },
                      },
                      width: "150px",
                    },
                    {
                      key: "total_container_weekly_receipts_measure",
                      title: "Total Containers",
                      type: "number",
                      sortable: true,
                      filterable: true,
                      filterQuery: {
                        source: "cube",
                        cubeQuery: {
                          measures: [
                            "WEEKWISE_CAL_W0_FILTER.total_container_weekly_receipts_measure",
                          ],
                          dimensions: ["WEEKWISE_CAL_W0_FILTER.moq"],
                          filters: [],
                          timeDimensions: [],
                          order: {
                            "UNSHIPPED.moq": "asc",
                          },
                          limit: 1000,
                        },
                      },
                      width: "180px",
                      align: "right",
                    },
                  ],
                  sortable: true,
                  filterable: true,
                  pagination: {
                    enabled: true,
                    pageSize: 10,
                    pageSizeOptions: [5, 10, 25, 50],
                  },
                },
              },
              query: {
                source: "cube",
                cubeQuery: {
                  dimensions: [
                    "WEEKWISE_CAL_W0_FILTER.item_type",
                    "WEEKWISE_CAL_W0_FILTER.wm_item_nbr",
                    "WEEKWISE_CAL_W0_FILTER.sku",
                    "WEEKWISE_CAL_W0_FILTER.item_name",
                    "WEEKWISE_CAL_W0_FILTER.customer_name",
                    "WEEKWISE_CAL_W0_FILTER.wm_yr_wk_nbr",
                    "WEEKWISE_CAL_W0_FILTER.moq",
                    "WEEKWISE_CAL_W0_FILTER.weekly_receipts",
                  ],
                  measures: [
                    "WEEKWISE_CAL_W0_FILTER.total_container_weekly_receipts_measure",
                  ],
                  filters: [],
                },
              },
            },
          },
        },
        position: {
          x: 0,
          y: 10.7,
          width: 12,

          height: 3,
        },
        isResizable: true,
        isDraggable: true,
        isEditable: true,
        filterable: true,
      },
      {
        id: "chart-on-water-matrix",
        infoTag: "on-water-container-matrix",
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
            weekOffset: -5,
            data: [],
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
            expandable: false,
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
                  filters: [],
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
              exportQuery: {
                source: "cube",
                cubeQuery: {
                  measures: [
                    "WEEKWISE_CAL_W0_FILTER.total_container_on_water_receipts_measure",
                  ],
                  dimensions: [
                    "WEEKWISE_CAL_W0_FILTER.item_type",
                    "WEEKWISE_CAL_W0_FILTER.wm_item_nbr",
                    "WEEKWISE_CAL_W0_FILTER.sku",
                    "WEEKWISE_CAL_W0_FILTER.item_name",
                    "WEEKWISE_CAL_W0_FILTER.customer_name",
                    "WEEKWISE_CAL_W0_FILTER.wm_yr_wk_nbr",
                    "WEEKWISE_CAL_W0_FILTER.moq",
                    "WEEKWISE_CAL_W0_FILTER.on_water_receipts",
                  ],
                  segments: [],
                  filters: [
                    {
                      member:
                        "WEEKWISE_CAL_W0_FILTER.total_container_on_water_receipts_measure",
                      operator: "gt",
                      values: ["0"],
                    },
                  ],
                  order: {},
                },
              },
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
            drilldownConfig: {
              enabled: true,
              title: "On Water Container Details",
              description: "Detailed breakdown of on water containers",
              chartType: "data-table",
              config: {
                dataTableConfig: {
                  title: "On Water Container Details",
                  subtitle: "Filtered by item type and week",
                  columns: [
                    {
                      key: "item_type",
                      title: "Item Type",
                      type: "text",
                      sortable: true,
                      filterable: true,
                      filterQuery: {
                        source: "cube",
                        cubeQuery: {
                          measures: [
                            "WEEKWISE_CAL_W0_FILTER.total_container_on_water_receipts_measure",
                          ],
                          dimensions: ["WEEKWISE_CAL_W0_FILTER.item_type"],
                          filters: [
                            {
                              member:
                                "WEEKWISE_CAL_W0_FILTER.total_container_on_water_receipts_measure",
                              operator: "gt",
                              values: ["0"],
                            },
                          ],
                          timeDimensions: [],
                          order: {
                            "WEEKWISE_CAL_W0_FILTER.item_type": "asc",
                          },
                          limit: 1000,
                        },
                      },
                      width: "200px",
                      expandable: true,
                      maxLength: 25,
                      expandButtonSize: "sm",
                    },
                    {
                      key: "wm_item_nbr",
                      title: "Item Number",
                      type: "text",
                      sortable: true,
                      filterable: true,
                      filterQuery: {
                        source: "cube",
                        cubeQuery: {
                          measures: [
                            "WEEKWISE_CAL_W0_FILTER.total_container_on_water_receipts_measure",
                          ],
                          dimensions: ["WEEKWISE_CAL_W0_FILTER.wm_item_nbr"],
                          filters: [
                            {
                              member:
                                "WEEKWISE_CAL_W0_FILTER.total_container_on_water_receipts_measure",
                              operator: "gt",
                              values: ["0"],
                            },
                          ],
                          timeDimensions: [],
                          order: {
                            "WEEKWISE_CAL_W0_FILTER.wm_item_nbr": "asc",
                          },
                          limit: 1000,
                        },
                      },
                      width: "200px",
                      expandable: true,
                      maxLength: 25,
                      expandButtonSize: "sm",
                    },
                    {
                      key: "sku",
                      title: "AZ SKU",
                      type: "text",
                      sortable: true,
                      filterable: true,
                      filterQuery: {
                        source: "cube",
                        cubeQuery: {
                          measures: [
                            "WEEKWISE_CAL_W0_FILTER.total_container_on_water_receipts_measure",
                          ],
                          dimensions: ["WEEKWISE_CAL_W0_FILTER.sku"],
                          filters: [
                            {
                              member:
                                "WEEKWISE_CAL_W0_FILTER.total_container_on_water_receipts_measure",
                              operator: "gt",
                              values: ["0"],
                            },
                          ],
                          timeDimensions: [],
                          order: {
                            "WEEKWISE_CAL_W0_FILTER.sku": "asc",
                          },
                          limit: 1000,
                        },
                      },
                      width: "200px",
                      expandable: true,
                      maxLength: 25,
                      expandButtonSize: "sm",
                    },
                    {
                      key: "item_name",
                      title: "Item Name",
                      type: "text",
                      sortable: true,
                      filterable: true,
                      filterQuery: {
                        source: "cube",
                        cubeQuery: {
                          measures: [
                            "WEEKWISE_CAL_W0_FILTER.total_container_on_water_receipts_measure",
                          ],
                          dimensions: ["WEEKWISE_CAL_W0_FILTER.item_name"],
                          filters: [
                            {
                              member:
                                "WEEKWISE_CAL_W0_FILTER.total_container_on_water_receipts_measure",
                              operator: "gt",
                              values: ["0"],
                            },
                          ],
                          timeDimensions: [],
                          order: {
                            "WEEKWISE_CAL_W0_FILTER.item_type": "asc",
                          },
                          limit: 1000,
                        },
                      },
                      width: "300px",
                      expandable: true,
                      maxLength: 35,
                      expandButtonSize: "sm",
                    },
                    {
                      key: "customer_name",
                      title: "Customer Name",
                      type: "text",
                      sortable: true,
                      filterable: true,
                      filterQuery: {
                        source: "cube",
                        cubeQuery: {
                          measures: [
                            "WEEKWISE_CAL_W0_FILTER.total_container_on_water_receipts_measure",
                          ],
                          dimensions: ["WEEKWISE_CAL_W0_FILTER.customer_name"],
                          filters: [
                            {
                              member:
                                "WEEKWISE_CAL_W0_FILTER.total_container_on_water_receipts_measure",
                              operator: "gt",
                              values: ["0"],
                            },
                          ],
                          timeDimensions: [],
                          order: {
                            "WEEKWISE_CAL_W0_FILTER.customer_name": "asc",
                          },
                          limit: 1000,
                        },
                      },
                      width: "200px",
                      expandable: true,
                      maxLength: 25,
                      expandButtonSize: "sm",
                    },
                    {
                      key: "wm_yr_wk_nbr",
                      title: "Week",
                      type: "text",
                      sortable: true,
                      filterable: true,
                      filterQuery: {
                        source: "cube",
                        cubeQuery: {
                          measures: [
                            "WEEKWISE_CAL_W0_FILTER.total_container_on_water_receipts_measure",
                          ],
                          dimensions: ["WEEKWISE_CAL_W0_FILTER.wm_yr_wk_nbr"],
                          filters: [
                            {
                              member:
                                "WEEKWISE_CAL_W0_FILTER.total_container_on_water_receipts_measure",
                              operator: "gt",
                              values: ["0"],
                            },
                          ],
                          timeDimensions: [],
                          order: {
                            "WEEKWISE_CAL_W0_FILTER.wm_yr_wk_nbr": "asc",
                          },
                          limit: 1000,
                        },
                      },
                      width: "150px",
                      expandable: true,
                      maxLength: 15,
                      expandButtonSize: "sm",
                    },
                    {
                      key: "on_water_receipts",
                      title: "On Water Receipts",
                      type: "number",
                      sortable: true,
                      filterable: true,
                      filterQuery: {
                        source: "cube",
                        cubeQuery: {
                          measures: [
                            "WEEKWISE_CAL_W0_FILTER.total_container_on_water_receipts_measure",
                          ],
                          dimensions: [
                            "WEEKWISE_CAL_W0_FILTER.on_water_receipts",
                          ],
                          filters: [
                            {
                              member:
                                "WEEKWISE_CAL_W0_FILTER.total_container_on_water_receipts_measure",
                              operator: "gt",
                              values: ["0"],
                            },
                          ],
                          timeDimensions: [],
                          order: {
                            "WEEKWISE_CAL_W0_FILTER.on_water_receipts": "asc",
                          },
                          limit: 1000,
                        },
                      },
                      width: "170px",
                    },
                    {
                      key: "moq",
                      title: "MOQ",
                      type: "number",
                      sortable: true,
                      filterable: true,
                      filterQuery: {
                        source: "cube",
                        cubeQuery: {
                          measures: [
                            "WEEKWISE_CAL_W0_FILTER.total_container_on_water_receipts_measure",
                          ],
                          dimensions: ["WEEKWISE_CAL_W0_FILTER.moq"],
                          filters: [
                            {
                              member:
                                "WEEKWISE_CAL_W0_FILTER.total_container_on_water_receipts_measure",
                              operator: "gt",
                              values: ["0"],
                            },
                          ],
                          timeDimensions: [],
                          order: {
                            "WEEKWISE_CAL_W0_FILTER.moq": "asc",
                          },
                          limit: 1000,
                        },
                      },
                      width: "150px",
                    },
                    {
                      key: "total_container_on_water_receipts_measure",
                      title: "Total Containers",
                      type: "number",
                      sortable: true,
                      filterable: true,
                      filterQuery: {
                        source: "cube",
                        cubeQuery: {
                          measures: [
                            "WEEKWISE_CAL_W0_FILTER.total_container_on_water_receipts_measure",
                          ],
                          dimensions: [
                            "WEEKWISE_CAL_W0_FILTER.total_container_on_water_receipts_measure",
                          ],
                          filters: [
                            {
                              member:
                                "WEEKWISE_CAL_W0_FILTER.total_container_on_water_receipts_measure",
                              operator: "gt",
                              values: ["0"],
                            },
                          ],
                          timeDimensions: [],
                          order: {
                            "WEEKWISE_CAL_W0_FILTER.total_container_on_water_receipts_measure":
                              "asc",
                          },
                          limit: 1000,
                        },
                      },
                      width: "180px",
                      align: "right",
                    },
                  ],
                  sortable: true,
                  filterable: true,
                  pagination: {
                    enabled: true,
                    pageSize: 10,
                    pageSizeOptions: [5, 10, 25, 50],
                  },
                },
              },
              query: {
                source: "cube",
                cubeQuery: {
                  dimensions: [
                    "WEEKWISE_CAL_W0_FILTER.item_type",
                    "WEEKWISE_CAL_W0_FILTER.wm_item_nbr",
                    "WEEKWISE_CAL_W0_FILTER.sku",
                    "WEEKWISE_CAL_W0_FILTER.item_name",
                    "WEEKWISE_CAL_W0_FILTER.customer_name",
                    "WEEKWISE_CAL_W0_FILTER.wm_yr_wk_nbr",
                    "WEEKWISE_CAL_W0_FILTER.moq",
                    "WEEKWISE_CAL_W0_FILTER.on_water_receipts",
                  ],
                  measures: [
                    "WEEKWISE_CAL_W0_FILTER.total_container_on_water_receipts_measure",
                  ],
                  filters: [],
                },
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
                filters: [],
                timeDimensions: [],
                order: {
                  "WEEKWISE_CAL.item_type": "asc",
                  "WEEKWISE_CAL.wm_yr_wk_nbr": "asc",
                },
              },
            },
          ],
        },
        position: {
          x: 0,
          y: 4.7,
          width: 12,
          height: 3,
        },
        isResizable: true,
        isDraggable: true,
        isEditable: true,
        filterable: true,
      },
      {
        id: "chart-on-water-matrix-2",
        infoTag: "total-container-recommended",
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
            weekOffset: -5,
            data: [],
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
            expandable: false,
            queries: {
              mainDataQuery: {
                id: "on-water-matrix-main-2",
                description:
                  "Weekly incoming recommendations data by item type",
                source: "cube",
                cubeQuery: {
                  dimensions: [
                    "WEEKWISE_CAL.item_type",
                    "WEEKWISE_CAL.wm_yr_wk_nbr",
                  ],
                  measures: [
                    "WEEKWISE_CAL.total_container_incoming_recommendation_measure",
                  ],
                  filters: [],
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
              filename: "container-recommendations-matrix",
              fileFormat: "csv",
              exportQuery: {
                source: "cube",
                cubeQuery: {
                  measures: [
                    "WEEKWISE_CAL_W0_FILTER.total_container_incoming_recommendation_measure",
                  ],
                  dimensions: [
                    "WEEKWISE_CAL_W0_FILTER.item_type",
                    "WEEKWISE_CAL_W0_FILTER.wm_item_nbr",
                    "WEEKWISE_CAL_W0_FILTER.sku",
                    "WEEKWISE_CAL_W0_FILTER.item_name",
                    "WEEKWISE_CAL_W0_FILTER.customer_name",
                    "WEEKWISE_CAL_W0_FILTER.wm_yr_wk_nbr",
                    "WEEKWISE_CAL_W0_FILTER.moq",
                    "WEEKWISE_CAL_W0_FILTER.incoming_recommendation",
                  ],
                  segments: [],
                  filters: [
                    {
                      member:
                        "WEEKWISE_CAL_W0_FILTER.total_container_incoming_recommendation_measure",
                      operator: "gt",
                      values: ["0"],
                    },
                  ],
                  order: {},
                },
              },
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
            drilldownConfig: {
              enabled: true,
              title: "Container Recommendations Details",
              description: "Detailed breakdown of container recommendations",
              chartType: "data-table",
              config: {
                dataTableConfig: {
                  title: "Container Recommendations Details",
                  subtitle: "Filtered by item type and week",
                  columns: [
                    {
                      key: "item_type",
                      title: "Item Type",
                      type: "text",
                      sortable: true,
                      filterable: true,
                      filterQuery: {
                        source: "cube",
                        cubeQuery: {
                          measures: [
                            "WEEKWISE_CAL_W0_FILTER.total_container_incoming_recommendation_measure",
                          ],
                          dimensions: ["WEEKWISE_CAL_W0_FILTER.item_type"],
                          filters: [
                            {
                              member:
                                "WEEKWISE_CAL_W0_FILTER.total_container_incoming_recommendation_measure",
                              operator: "gt",
                              values: ["0"],
                            },
                          ],
                          timeDimensions: [],
                          order: {
                            "WEEKWISE_CAL_W0_FILTER.item_type": "asc",
                          },
                          limit: 1000,
                        },
                      },
                      width: "200px",
                      expandable: true,
                      maxLength: 25,
                      expandButtonSize: "sm",
                    },
                    {
                      key: "wm_item_nbr",
                      title: "Item Number",
                      type: "text",
                      sortable: true,
                      filterable: true,
                      filterQuery: {
                        source: "cube",
                        cubeQuery: {
                          measures: [
                            "WEEKWISE_CAL_W0_FILTER.total_container_incoming_recommendation_measure",
                          ],
                          dimensions: ["WEEKWISE_CAL_W0_FILTER.wm_item_nbr"],
                          filters: [
                            {
                              member:
                                "WEEKWISE_CAL_W0_FILTER.total_container_incoming_recommendation_measure",
                              operator: "gt",
                              values: ["0"],
                            },
                          ],
                          timeDimensions: [],
                          order: {
                            "WEEKWISE_CAL_W0_FILTER.wm_item_nbr": "asc",
                          },
                          limit: 1000,
                        },
                      },
                      width: "200px",
                      expandable: true,
                      maxLength: 25,
                      expandButtonSize: "sm",
                    },
                    {
                      key: "sku",
                      title: "AZ SKU",
                      type: "text",
                      sortable: true,
                      filterable: true,
                      filterQuery: {
                        source: "cube",
                        cubeQuery: {
                          measures: [
                            "WEEKWISE_CAL_W0_FILTER.total_container_incoming_recommendation_measure",
                          ],
                          dimensions: ["WEEKWISE_CAL_W0_FILTER.sku"],
                          filters: [
                            {
                              member:
                                "WEEKWISE_CAL_W0_FILTER.total_container_incoming_recommendation_measure",
                              operator: "gt",
                              values: ["0"],
                            },
                          ],
                          timeDimensions: [],
                          order: {
                            "WEEKWISE_CAL_W0_FILTER.sku": "asc",
                          },
                          limit: 1000,
                        },
                      },
                      width: "200px",
                      expandable: true,
                      maxLength: 25,
                      expandButtonSize: "sm",
                    },
                    {
                      key: "item_name",
                      title: "Item Name",
                      type: "text",
                      sortable: true,
                      filterable: true,
                      filterQuery: {
                        source: "cube",
                        cubeQuery: {
                          measures: [
                            "WEEKWISE_CAL_W0_FILTER.total_container_incoming_recommendation_measure",
                          ],
                          dimensions: ["WEEKWISE_CAL_W0_FILTER.item_name"],
                          filters: [
                            {
                              member:
                                "WEEKWISE_CAL_W0_FILTER.total_container_incoming_recommendation_measure",
                              operator: "gt",
                              values: ["0"],
                            },
                          ],
                          timeDimensions: [],
                          order: {
                            "WEEKWISE_CAL_W0_FILTER.item_name": "asc",
                          },
                          limit: 1000,
                        },
                      },
                      width: "300px",
                      expandable: true,
                      maxLength: 35,
                      expandButtonSize: "sm",
                    },
                    {
                      key: "customer_name",
                      title: "Customer Name",
                      type: "text",
                      sortable: true,
                      filterable: true,
                      filterQuery: {
                        source: "cube",
                        cubeQuery: {
                          measures: [
                            "WEEKWISE_CAL_W0_FILTER.total_container_incoming_recommendation_measure",
                          ],
                          dimensions: ["WEEKWISE_CAL_W0_FILTER.customer_name"],
                          filters: [
                            {
                              member:
                                "WEEKWISE_CAL_W0_FILTER.total_container_incoming_recommendation_measure",
                              operator: "gt",
                              values: ["0"],
                            },
                          ],
                          timeDimensions: [],
                          order: {
                            "WEEKWISE_CAL_W0_FILTER.customer_name": "asc",
                          },
                          limit: 1000,
                        },
                      },
                      width: "200px",
                      expandable: true,
                      maxLength: 25,
                      expandButtonSize: "sm",
                    },
                    {
                      key: "wm_yr_wk_nbr",
                      title: "Week",
                      type: "text",
                      sortable: true,
                      filterable: true,
                      filterQuery: {
                        source: "cube",
                        cubeQuery: {
                          measures: [
                            "WEEKWISE_CAL_W0_FILTER.total_container_incoming_recommendation_measure",
                          ],
                          dimensions: ["WEEKWISE_CAL_W0_FILTER.wm_yr_wk_nbr"],
                          filters: [
                            {
                              member:
                                "WEEKWISE_CAL_W0_FILTER.total_container_incoming_recommendation_measure",
                              operator: "gt",
                              values: ["0"],
                            },
                          ],
                          timeDimensions: [],
                          order: {
                            "WEEKWISE_CAL_W0_FILTER.wm_yr_wk_nbr": "asc",
                          },
                          limit: 1000,
                        },
                      },
                      width: "150px",
                      expandable: true,
                      maxLength: 15,
                      expandButtonSize: "sm",
                    },
                    {
                      key: "incoming_recommendation",
                      title: "Incoming Rec.",
                      type: "number",
                      sortable: true,
                      filterable: true,
                      filterQuery: {
                        source: "cube",
                        cubeQuery: {
                          measures: [
                            "WEEKWISE_CAL_W0_FILTER.total_container_incoming_recommendation_measure",
                          ],
                          dimensions: [
                            "WEEKWISE_CAL_W0_FILTER.incoming_recommendation",
                          ],
                          filters: [
                            {
                              member:
                                "WEEKWISE_CAL_W0_FILTER.total_container_incoming_recommendation_measure",
                              operator: "gt",
                              values: ["0"],
                            },
                          ],
                          timeDimensions: [],
                          order: {
                            "WEEKWISE_CAL_W0_FILTER.incoming_recommendation":
                              "asc",
                          },
                          limit: 1000,
                        },
                      },
                      width: "170px",
                    },
                    {
                      key: "moq",
                      title: "MOQ",
                      type: "number",
                      sortable: true,
                      filterable: true,
                      filterQuery: {
                        source: "cube",
                        cubeQuery: {
                          measures: [
                            "WEEKWISE_CAL_W0_FILTER.total_container_incoming_recommendation_measure",
                          ],
                          dimensions: ["WEEKWISE_CAL_W0_FILTER.moq"],
                          filters: [
                            {
                              member:
                                "WEEKWISE_CAL_W0_FILTER.total_container_incoming_recommendation_measure",
                              operator: "gt",
                              values: ["0"],
                            },
                          ],
                          timeDimensions: [],
                          order: {
                            "WEEKWISE_CAL_W0_FILTER.moq": "asc",
                          },
                          limit: 1000,
                        },
                      },
                      width: "150px",
                    },
                    {
                      key: "total_container_incoming_recommendation_measure",
                      title: "Total Containers",
                      type: "number",
                      sortable: true,
                      filterable: true,
                      filterQuery: {
                        source: "cube",
                        cubeQuery: {
                          measures: [
                            "WEEKWISE_CAL_W0_FILTER.total_container_incoming_recommendation_measure",
                          ],
                          dimensions: [
                            "WEEKWISE_CAL_W0_FILTER.total_container_incoming_recommendation_measure",
                          ],
                          filters: [
                            {
                              member:
                                "WEEKWISE_CAL_W0_FILTER.total_container_incoming_recommendation_measure",
                              operator: "gt",
                              values: ["0"],
                            },
                          ],
                          timeDimensions: [],
                          order: {
                            "WEEKWISE_CAL_W0_FILTER.total_container_incoming_recommendation_measure":
                              "asc",
                          },
                          limit: 1000,
                        },
                      },
                      width: "180px",
                      align: "right",
                    },
                  ],
                  sortable: true,
                  filterable: true,
                  pagination: {
                    enabled: true,
                    pageSize: 10,
                    pageSizeOptions: [5, 10, 25, 50],
                  },
                },
              },
              query: {
                source: "cube",
                cubeQuery: {
                  dimensions: [
                    "WEEKWISE_CAL_W0_FILTER.item_type",
                    "WEEKWISE_CAL_W0_FILTER.wm_item_nbr",
                    "WEEKWISE_CAL_W0_FILTER.sku",
                    "WEEKWISE_CAL_W0_FILTER.item_name",
                    "WEEKWISE_CAL_W0_FILTER.customer_name",
                    "WEEKWISE_CAL_W0_FILTER.wm_yr_wk_nbr",
                    "WEEKWISE_CAL_W0_FILTER.moq",
                    "WEEKWISE_CAL_W0_FILTER.incoming_recommendation",
                  ],
                  measures: [
                    "WEEKWISE_CAL_W0_FILTER.total_container_incoming_recommendation_measure",
                  ],
                  filters: [],
                },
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
                filters: [],
                timeDimensions: [],
                order: {
                  "WEEKWISE_CAL.item_type": "asc",
                  "WEEKWISE_CAL.wm_yr_wk_nbr": "asc",
                },
              },
            },
          ],
        },
        position: {
          x: 0,
          y: 7.7,
          width: 12,
          height: 3,
        },
        isResizable: true,
        isDraggable: true,
        isEditable: true,
        filterable: true,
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
