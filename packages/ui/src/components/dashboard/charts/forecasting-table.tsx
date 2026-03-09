import React, { useState, useMemo, useEffect, useCallback } from "react";
import { cn, formatNumber } from "@workspace/ui/lib/utils";
import { isNumber } from "@workspace/ui/lib/string";
import { getIconComponent } from "@workspace/ui/lib/icon-mapper";
import {
  convertToCSV,
  downloadFile,
  copyToClipboard,
} from "@workspace/ui/lib/csv-utils";
import {
  Download,
  Copy,
  Check,
  Loader2,
  ChevronDown,
  ChevronRight,
  Edit,
  PanelLeft,
  PanelLeftClose,
} from "lucide-react";
import { executeCubeQuery } from "@workspace/ui/lib/api/cubeApi";
import { InfoIcon } from "@workspace/ui/components/dashboard/info-icon";

// Cell Tooltip component for drilldown cells (similar to number card tooltip)
const CellTooltip: React.FC<{
  children: React.ReactNode;
  message?: string;
  show?: boolean;
}> = ({ children, message, show = false }) => {
  const [isHovered, setIsHovered] = useState(false);
  const shouldShow = show && message && isHovered;

  return (
    <div className="relative inline-block">
      <div
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        className="inline-block"
      >
        {children}
      </div>
      {shouldShow && (
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 z-50 pointer-events-none">
          <div className="bg-gray-300 text-black text-xs px-3 py-2 rounded-md shadow-lg whitespace-nowrap">
            {message}
          </div>
        </div>
      )}
    </div>
  );
};

// Supplier Dropdown Component
interface SupplierDropdownProps {
  suppliers: Array<{ name: string; vendor_id: string; moq?: number }>;
  currentSupplier: string;
  onSupplierChange?: (supplier: {
    name: string;
    vendor_id: string;
    moq?: number;
  }) => void;
}

const SupplierDropdown: React.FC<SupplierDropdownProps> = ({
  suppliers,
  currentSupplier,
  onSupplierChange,
}) => {
  const [selectedSupplier, setSelectedSupplier] = useState(currentSupplier);

  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newSupplierName = e.target.value;
    setSelectedSupplier(newSupplierName);

    const supplier = suppliers.find((s) => s.name === newSupplierName);
    if (supplier && onSupplierChange) {
      onSupplierChange(supplier);
    }
  };

  // If no suppliers available, show dash
  if (suppliers.length === 0) {
    return <span className="text-sm">-</span>;
  }

  // Always show dropdown for consistency, even with one supplier
  return (
    <select
      value={selectedSupplier}
      onChange={handleChange}
      onClick={(e) => e.stopPropagation()}
      className="text-sm bg-background border border-border rounded px-2 py-1 focus:outline-none focus:ring-2 focus:ring-ring max-w-full"
    >
      {suppliers.map((supplier, index) => (
        <option key={index} value={supplier.name}>
          {supplier.name}
        </option>
      ))}
    </select>
  );
};

// Editable Weekly Receipts Cell Component
interface EditableWeeklyReceiptsCellProps {
  value: number;
  weekData?: Record<string, any>;
  weekNumber: string;
  weekIndex: number;
  allWeekNumbers: string[];
  weekDataMap: Map<string, any>;
  row: ExpandableForecastingData;
  rowIndex: number;
  onValueChange: (newValue: number) => void;
}

const EditableWeeklyReceiptsCell: React.FC<EditableWeeklyReceiptsCellProps> = ({
  value,
 
  onValueChange,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [inputValue, setInputValue] = useState<string>(String(value || 0));

  const handleBlur = () => {
    setIsEditing(false);
    const numValue = parseFloat(inputValue);
    // Check if the value actually changed (handle NaN and empty strings)
    if (!isNaN(numValue) && numValue !== Number(value)) {
      onValueChange(numValue);
    } else {
      // Reset to original value if invalid
      setInputValue(String(value || 0));
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      handleBlur();
    } else if (e.key === "Escape") {
      setIsEditing(false);
      setInputValue(String(value || 0));
    }
  };

  useEffect(() => {
    setInputValue(String(value || 0));
  }, [value]);

  if (isEditing) {
    return (
      <input
        type="number"
        value={inputValue}
        onChange={(e) => setInputValue(e.target.value)}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        onClick={(e) => e.stopPropagation()}
        className="w-full px-2 py-1 text-xs text-center border border-blue-500 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
        autoFocus
      />
    );
  }

  return (
    <span
      className="text-gray-700 font-medium cursor-pointer hover:bg-blue-50 px-2 py-1 rounded transition-colors"
      onClick={(e) => {
        e.stopPropagation();
        setIsEditing(true);
      }}
    >
      {formatNumber(value, 2)}
    </span>
  );
};

// Week Data Cell Component for displaying week-wise data
interface WeekDataCellProps {
  column: ForecastingTableColumn;
  weekData?: Record<string, any>;
  weekNumber: string;
  fallbackData: Record<string, any>;
  index: number;
}

const WeekDataCell: React.FC<WeekDataCellProps> = ({
  column,
  weekData,
  weekNumber,
  fallbackData,
  index,
}) => {
  // Map the column key to the actual data field
  const getValue = () => {
    if (!weekData) {
      return fallbackData?.[column.key] || null;
    }

    // Check if this is expanded row data (has WEEKWISE_CAL prefix)
    if (weekData[`WEEKWISE_CAL.${column.key}`] !== undefined) {
      return weekData[`WEEKWISE_CAL.${column.key}`];
    }

    // For week columns, the column.key is the week number (e.g., "202533")
    // Look for week-specific data in the weekData object
    if (weekData[column.key]) {
      // Return forecast as the main value for week columns
      return (
        weekData[column.key].forecast ||
        weekData[column.key].whi_quantity ||
        null
      );
    }

    // Map column keys to week data fields for processed data
    const fieldMap: Record<string, string> = {
      forecast: "forecast",
      open_order_quantity: "open_order_quantity",
      whi_quantity: "whi_quantity",
      weekly_receipts: "weekly_receipts",
      on_water_receipts: "on_water_receipts",
      on_hold_quantity: "on_hold_quantity",
      net_quantity: "net_quantity",
      wos: "wos",
      wos_status: "wos_status",
      total_container_on_water_receipts: "total_container_on_water_receipts",
      total_container_weekly_receipts: "total_container_weekly_receipts",
      incoming_recommendation: "incoming_recommendation",
      total_container_incoming_recommendation:
        "total_container_incoming_recommendation",
    };

    const fieldKey = fieldMap[column.key] || column.key;
    return weekData[fieldKey] || null;
  };

  const value = getValue();

  // Format the value based on column type
  const formatValue = (val: any) => {
    if (val === null || val === undefined) return "0";

    if (column.type === "number" || column.type === "percentage") {
      return typeof val === "number" ? val.toLocaleString() : val;
    }

    if (column.type === "status") {
      if (val === "RED") {
        return (
          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200">
            {val}
          </span>
        );
      } else if (val === "ORANGE") {
        return (
          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200">
            {val}
          </span>
        );
      } else if (val === "BELOW CUSTOMER RECOMMENDATION") {
        return (
          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200">
            {val}
          </span>
        );
      } else if (val === "OKAY") {
        return (
          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
            {val}
          </span>
        );
      }
    }

    return val;
  };

  return <div className="text-sm">{formatValue(value)}</div>;
};

// Skeleton loader component for expanded rows
const ExpandedRowSkeleton: React.FC<{
  mainColumnsCount: number;
}> = ({ mainColumnsCount }) => (
  <>
    {/* Main columns skeleton */}
    <tr className="bg-muted/20">
      {Array.from({ length: mainColumnsCount }).map((_, index) => (
        <td
          key={`skeleton-main-${index}`}
          className="p-3 align-middle bg-muted/20 [&:has([role=checkbox])]:pr-0 max-w-0"
        >
          <div className="flex items-center gap-2">
            {index === 0 && (
              <div className="flex items-center gap-2 pl-6 min-w-0">
                <div className="h-4 bg-muted rounded animate-pulse w-16"></div>
              </div>
            )}
            {index > 0 && (
              <div className="h-4 bg-muted rounded animate-pulse w-20"></div>
            )}
          </div>
        </td>
      ))}
    </tr>
  </>
);

// Sortable header component
const SortableHeader: React.FC<{
  column: ForecastingTableColumn;
  currentSort?: { column: string; direction: "asc" | "desc" };
  onSort?: (column: string, direction: "asc" | "desc") => void;
}> = ({ column, currentSort, onSort }) => {
  const isSorted = currentSort?.column === column.key;
  const sortDirection = isSorted ? currentSort.direction : null;

  const handleSort = () => {
    if (!column.sortable || !onSort) return;

    const newDirection = isSorted && sortDirection === "asc" ? "desc" : "asc";
    onSort(column.key, newDirection);
  };

  return (
    <button
      onClick={handleSort}
      disabled={!column.sortable}
      className={cn(
        "flex items-start gap-1 text-xs font-medium text-text uppercase tracking-wider w-full text-left",
        column.align === "center" && "justify-center text-center",
        column.align === "right" && "justify-end text-right",
        column.align === "left" && "justify-start text-left",
        !column.align && "justify-start text-left",
        column.sortable && "hover:text-text cursor-pointer",
        !column.sortable && "cursor-default",
      )}
    >
      {column.title}
      {column.sortable && (
        <div className="flex flex-col">
          <svg
            className={cn(
              "w-3 h-3",
              sortDirection === "asc" ? "text-blue-600" : "text-text",
            )}
            fill="currentColor"
            viewBox="0 0 20 20"
          >
            <path
              fillRule="evenodd"
              d="M14.707 12.707a1 1 0 01-1.414 0L10 9.414l-3.293 3.293a1 1 0 01-1.414-1.414l4-4a1 1 0 011.414 0l4 4a1 1 0 010 1.414z"
              clipRule="evenodd"
            />
          </svg>
          <svg
            className={cn(
              "w-3 h-3 -mt-1",
              sortDirection === "desc" ? "text-blue-600" : "text-text",
            )}
            fill="currentColor"
            viewBox="0 0 20 20"
          >
            <path
              fillRule="evenodd"
              d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z"
              clipRule="evenodd"
            />
          </svg>
        </div>
      )}
    </button>
  );
};
import "@workspace/ui/styles/scrollbar.module.css";

// Types for expandable forecasting table
export interface ExpandableForecastingData {
  // Main row data (sticky left columns)
  mainData: Record<string, any>;
  // Month columns data (horizontally scrollable right columns)
  monthData: Record<string, any>;
  // Week data for dynamic week columns
  weekData?: Record<string, any>;
  // Week numbers for this row
  weekNumbers?: string[];
  // Whether this row is expanded
  isExpanded?: boolean;
  // Expanded data (loaded when row is expanded)
  expandedData?: Array<Record<string, any>>;
  // Loading state for expanded data
  isLoadingExpanded?: boolean;
  // Row identifier for querying
  rowId?: string;
  // Row metadata
  metadata?: Record<string, any>;
}

// Types for data table columns
export interface ForecastingTableColumn {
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
  render?: (value: any, row: any, index: number) => React.ReactNode;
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
  // New property to identify dimension columns (non-measure columns)
  isDimension?: boolean;
  // Properties for hierarchical week columns
  isMonthHeader?: boolean;
  isWeekColumn?: boolean;
  weekSpan?: number;
  monthName?: string;
}

export interface ForecastingTableConfig {
  title?: string;
  subtitle?: string;
  infoTag?: string; // ID to scroll to in documentation panel
  titleIcon?: {
    name: string;
    color?: string;
    size?: number;
  };
  // Week offset for auto-scroll (e.g., -5 to show 5 weeks before current)
  weekOffset?: number;
  // Filter past weeks - if true, only show 2 weeks before target week
  filterPastWeeks?: boolean;
  /** When true, the main (sticky left) columns section can be collapsed/expanded via a sidebar-style toggle. Default true. */
  mainColumnsCollapsible?: boolean;
  // Main columns (sticky left side)
  mainColumns: ForecastingTableColumn[];
  // Week columns (horizontally scrollable right side)
  weekColumns?: ForecastingTableColumn[];
  // Data for the table
  data: ExpandableForecastingData[];
  // Expanded data for row expansion
  expandedData?: any[];
  // Whether rows are expandable
  expandable?: boolean;
  // Callback when supplier is changed
  onSupplierChange?: (
    row: ExpandableForecastingData,
    index: number,
    supplier: { name: string; vendor_id: string; moq?: number },
  ) => void;
  // Query configuration for dynamic data fetching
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
      staticData?: any;
      parentRowKey?: string;
      context?: Record<string, any>;
      cache?: {
        enabled: boolean;
        ttl: number;
      };
    };
    // Expanded data query (for row expansion)
    expandedDataQuery?: {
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
      staticData?: any;
      parentRowKey?: string;
      context?: Record<string, any>;
      cache?: {
        enabled: boolean;
        ttl: number;
      };
    };
  };
  // Callback when row is expanded
  onRowExpand?: (
    row: ExpandableForecastingData,
    index: number,
  ) => Promise<void>;
  // Callback when visible rows change (pagination, initial load)
  onVisibleRowsChange?: (rows: ExpandableForecastingData[]) => Promise<void>;
  // Callback when row is collapsed
  onRowCollapse?: (row: ExpandableForecastingData, index: number) => void;
  // Data fetching callbacks
  onDataFetch?: (queryId: string, data: any) => void;
  onDataError?: (queryId: string, error: Error) => void;
  onDataLoading?: (queryId: string, loading: boolean) => void;
  // Side panel configuration
  sidePanel?: {
    enabled: boolean;
    title: string;
    // Query configuration for panel data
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
        timeDimensions?: Array<{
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
  sortable?: boolean;
  filterable?: boolean;
  loading?: boolean;
  error?: string | null;
  emptyMessage?: string;
  className?: string;
  style?: React.CSSProperties;
  onRowClick?: (row: any, index: number) => void;
  onSort?: (column: string, direction: "asc" | "desc") => void;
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
    // Custom export query (similar to drilldown query format)
    exportQuery?: {
      source: "cube";
      cubeQuery: {
        measures?: string[];
        dimensions?: string[];
        segments?: string[];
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
    };
  };
  copyConfig?: {
    enabled: boolean;
    buttonText?: string;
    buttonIcon?: string;
    includeHeaders?: boolean;
    format?: "csv" | "tsv";
  };
  // Client-side pagination (fetch-all, paginate in UI)
  pagination?: {
    enabled: boolean;
    pageSize: number;
    pageSizeOptions: number[];
  };
  // Filtering capabilities
  onLoadMoreFilterOptions?: (
    columnKey: string,
    page: number,
    limit: number,
    searchTerm?: string,
  ) => Promise<{
    options: Array<{ label: string; value: string | number }>;
    hasMore: boolean;
    total?: number;
  }>;
  columnFilters?: Record<
    string,
    string | number | Array<string | number> | null
  >;
  onColumnFilterChange?: (
    filters: Record<string, string | number | Array<string | number> | null>,
  ) => void;
  onFilterOptionsUpdate?: (
    columnKey: string,
    options: Array<{ label: string; value: string | number }>,
  ) => void;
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
          type?: "text" | "number" | "percentage" | "status" | "badge" | "date";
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
      row: ExpandableForecastingData;
      columnKey?: string;
      weekNumber?: string;
      value?: any;
    }) => Array<{
      member: string;
      operator: string;
      values?: string[];
    }>;
  };
  // Callback when cell is clicked
  onCellClick?: (
    row: ExpandableForecastingData,
    columnKey: string,
    value: any,
    weekNumber?: string,
  ) => void;
}

// Helper function to flatten forecasting table data for CSV export
const flattenForecastingData = (
  data: ExpandableForecastingData[],
  mainColumns: ForecastingTableColumn[],
  weekNumbers: string[],
): any[] => {
  return data.map((row) => {
    const flatRow: any = {};

    // Add main column data
    mainColumns.forEach((col) => {
      flatRow[col.key] = row.mainData[col.key];
    });

    // Add week data
    weekNumbers.forEach((weekNum) => {
      const weekData = row.expandedData?.find(
        (expRow: any) =>
          (expRow["WEEKWISE_CAL.wm_yr_wk_nbr"] || expRow["wm_yr_wk_nbr"]) ===
          weekNum,
      );

      // Check for status or measure value
      const statusValue =
        weekData?.["WEEKWISE_CAL.wos_status"] || weekData?.["wos_status"];
      const measureValue =
        weekData?.["WEEKWISE_CAL.total_container_weekly_receipts_measure"] ||
        weekData?.["total_container_weekly_receipts_measure"] ||
        weekData?.["WEEKWISE_CAL.total_container_on_water_receipts_measure"] ||
        weekData?.["total_container_on_water_receipts_measure"];

      // Use status if available, otherwise use measure
      flatRow[`week_${weekNum}`] =
        statusValue ||
        (measureValue != null ? formatNumber(measureValue, 0) : "");
    });

    return flatRow;
  });
};

// Export Button Component
const ExportButton: React.FC<{
  config: NonNullable<ForecastingTableConfig["exportConfig"]>;
  data: any[];
  columns: ForecastingTableColumn[];
  weekNumbers: string[];
}> = ({ config, data, columns, weekNumbers }) => {
  const [isLoading, setIsLoading] = useState(false);

  const handleExport = async () => {
    setIsLoading(true);

    try {
      // Check if exportQuery is provided
      if (
        config.exportQuery?.source === "cube" &&
        config.exportQuery.cubeQuery
      ) {
        // Execute the export query to get fresh data
        const queryWithDefaults = {
          ...config.exportQuery.cubeQuery,
          timeDimensions: config.exportQuery.cubeQuery.timeDimensions || [],
        };
        const response = await executeCubeQuery(queryWithDefaults as any);

        // Extract data array from response
        const exportData = response?.data || [];

        if (exportData && exportData.length > 0) {
          // Determine all unique column keys from the export data
          const allKeys = new Set<string>();
          exportData.forEach((row: any) => {
            Object.keys(row).forEach((key) => allKeys.add(key));
          });

          // Get dimensions and measures from export query for ordering
          const dimensions = config.exportQuery.cubeQuery.dimensions || [];
          const measures = config.exportQuery.cubeQuery.measures || [];
          const timeDimensions =
            config.exportQuery.cubeQuery.timeDimensions || [];

          // Create ordered column keys: dimensions first, then measures, then timeDimensions
          const orderedKeys: string[] = [];

          // Add dimensions in order
          dimensions.forEach((dim: string) => {
            // Try exact match first, then try to find matching key
            if (allKeys.has(dim)) {
              orderedKeys.push(dim);
            } else {
              // Try to find key that ends with the dimension field name
              const dimField = dim.split(".").pop();
              const matchingKey = Array.from(allKeys).find(
                (key) =>
                  key === dim ||
                  key.endsWith(`.${dimField}`) ||
                  key === dimField,
              );
              if (matchingKey && !orderedKeys.includes(matchingKey)) {
                orderedKeys.push(matchingKey);
              }
            }
          });

          // Add measures in order
          measures.forEach((measure: string) => {
            if (allKeys.has(measure) && !orderedKeys.includes(measure)) {
              orderedKeys.push(measure);
            } else {
              // Try to find matching key
              const measureField = measure.split(".").pop();
              const matchingKey = Array.from(allKeys).find(
                (key) =>
                  (key === measure ||
                    key.endsWith(`.${measureField}`) ||
                    key === measureField) &&
                  !orderedKeys.includes(key),
              );
              if (matchingKey) {
                orderedKeys.push(matchingKey);
              }
            }
          });

          // Add timeDimensions in order
          timeDimensions.forEach((timeDim: any) => {
            const dim = timeDim.dimension;
            if (allKeys.has(dim) && !orderedKeys.includes(dim)) {
              orderedKeys.push(dim);
            } else {
              const dimField = dim.split(".").pop();
              const matchingKey = Array.from(allKeys).find(
                (key) =>
                  (key === dim ||
                    key.endsWith(`.${dimField}`) ||
                    key === dimField) &&
                  !orderedKeys.includes(key),
              );
              if (matchingKey) {
                orderedKeys.push(matchingKey);
              }
            }
          });

          // Create column definitions in the order specified by dimensions/measures
          const exportColumns = orderedKeys.map((key) => {
            // Try to find matching column from props for title/type
            const matchingCol = columns.find((col) => col.key === key);
            return {
              key,
              title:
                matchingCol?.title ||
                key
                  .split(".")
                  .pop()
                  ?.replace(/_/g, " ")
                  .replace(/\b\w/g, (l) => l.toUpperCase()) ||
                key,
              type: (matchingCol?.type || "text") as
                | "text"
                | "number"
                | "percentage"
                | "status"
                | "badge"
                | "date"
                | "rank"
                | "nested",
            };
          });

          // Add any remaining columns that weren't in dimensions/measures
          const remainingKeys = Array.from(allKeys).filter(
            (key) => !orderedKeys.includes(key),
          );
          const additionalColumns = remainingKeys.map((key) => {
            const matchingCol = columns.find((col) => col.key === key);
            return {
              key,
              title:
                matchingCol?.title ||
                key
                  .split(".")
                  .pop()
                  ?.replace(/_/g, " ")
                  .replace(/\b\w/g, (l) => l.toUpperCase()) ||
                key,
              type: (matchingCol?.type || "text") as
                | "text"
                | "number"
                | "percentage"
                | "status"
                | "badge"
                | "date"
                | "rank"
                | "nested",
            };
          });

          // Combine ordered columns with additional columns
          const finalExportColumns = [...exportColumns, ...additionalColumns];

          const csvContent = convertToCSV(
            exportData,
            finalExportColumns as any[],
            true,
          );
          const filename = `${config.filename || "export"}.${config.fileFormat || "csv"}`;
          const contentType =
            config.fileFormat === "csv"
              ? "text/csv"
              : "application/octet-stream";
          downloadFile(csvContent, filename, contentType);
          return;
        }
      }

      // Check if API endpoint is provided
      if (config.apiEndpoint) {
        const requestOptions: RequestInit = {
          method: config.method || "POST",
          headers: {
            "Content-Type": "application/json",
            ...config.headers,
          },
        };

        if (config.method === "POST" && config.requestBody) {
          requestOptions.body = JSON.stringify(config.requestBody);
        }

        const response = await fetch(config.apiEndpoint, requestOptions);

        if (!response.ok) {
          throw new Error(`Export failed: ${response.statusText}`);
        }

        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `${config.filename || "export"}.${config.fileFormat || "csv"}`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
        return;
      }

      // Fallback to client-side export using current table data
      const flatData = flattenForecastingData(data, columns, weekNumbers);

      // Create columns array including week columns
      const allColumns = [
        ...columns,
        ...weekNumbers.map((weekNum) => ({
          key: `week_${weekNum}`,
          title: `Wk ${weekNum.slice(-2)}`,
          type: "text" as const,
        })),
      ];
      console.log("before final", allColumns, columns, weekNumbers);

      const csvContent = convertToCSV(flatData, allColumns as any[], true);
      const filename = `${config.filename || "export"}.${config.fileFormat || "csv"}`;
      const contentType =
        config.fileFormat === "csv" ? "text/csv" : "application/octet-stream";
      downloadFile(csvContent, filename, contentType);
    } catch (error) {
      console.error("Export failed:", error);
      // Fallback to client-side export
      const flatData = flattenForecastingData(data, columns, weekNumbers);
      const allColumns = [
        ...columns,
        ...weekNumbers.map((weekNum) => ({
          key: `week_${weekNum}`,
          title: `Wk ${weekNum.slice(-2)}`,
          type: "text" as const,
        })),
      ];
      console.log("before final", allColumns, columns, weekNumbers);
      const csvContent = convertToCSV(flatData, allColumns as any[], true);
      const filename = `${config.filename || "export"}.${config.fileFormat || "csv"}`;
      const contentType =
        config.fileFormat === "csv" ? "text/csv" : "application/octet-stream";
      downloadFile(csvContent, filename, contentType);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <button
      onClick={handleExport}
      disabled={isLoading}
      className="inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-muted-foreground bg-background border border-border rounded-md hover:bg-muted hover:text-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
    >
      {isLoading ? (
        <Loader2 className="w-4 h-4 animate-spin" />
      ) : (
        <Download className="w-4 h-4" />
      )}
      {config.buttonText || "Export"}
    </button>
  );
};

// Copy Button Component
const CopyButton: React.FC<{
  config: NonNullable<ForecastingTableConfig["copyConfig"]>;
  data: any[];
  columns: ForecastingTableColumn[];
  weekNumbers: string[];
}> = ({ config, data, columns, weekNumbers }) => {
  const [isCopied, setIsCopied] = useState(false);

  const handleCopy = async () => {
    // Flatten data and include week columns
    const flatData = flattenForecastingData(data, columns, weekNumbers);

    // Create columns array including week columns
    const allColumns = [
      ...columns,
      ...weekNumbers.map((weekNum) => ({
        key: `week_${weekNum}`,
        title: `Wk ${weekNum.slice(-2)}`,
        type: "text" as const,
      })),
    ];

    const csvContent = convertToCSV(
      flatData,
      allColumns as any[],
      config.includeHeaders !== false,
    );
    const success = await copyToClipboard(csvContent);

    if (success) {
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    }
  };

  return (
    <button
      onClick={handleCopy}
      className="inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-muted-foreground bg-background border border-border rounded-md hover:bg-muted hover:text-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 transition-colors"
    >
      {isCopied ? (
        <Check className="w-4 h-4 text-green-600" />
      ) : (
        <Copy className="w-4 h-4" />
      )}
      {isCopied ? "Copied!" : config.buttonText || "Copy"}
    </button>
  );
};

// Table Cell Component
const TableCell: React.FC<{
  column: ForecastingTableColumn;
  value: any;
  row: any;
  index: number;
  onSupplierChange?: (
    row: any,
    index: number,
    supplier: { name: string; vendor_id: string; moq?: number },
  ) => void;
}> = ({ column, value, row, index, onSupplierChange }) => {
  const isNumberValue = isNumber(value);

  // Helper function to evaluate conditional styles
  const getConditionalStyle = (value: any, conditionalStyle?: any) => {
    if (!conditionalStyle?.conditions) return {};

    for (const condition of conditionalStyle.conditions) {
      let matches = false;

      switch (condition.operator) {
        case "equals":
          matches = value === condition.value;
          break;
        case "notEquals":
          matches = value !== condition.value;
          break;
        case "greaterThan":
          matches = Number(value) > Number(condition.value);
          break;
        case "lessThan":
          matches = Number(value) < Number(condition.value);
          break;
        case "contains":
          matches = String(value)
            .toLowerCase()
            .includes(String(condition.value).toLowerCase());
          break;
        case "startsWith":
          matches = String(value)
            .toLowerCase()
            .startsWith(String(condition.value).toLowerCase());
          break;
        case "endsWith":
          matches = String(value)
            .toLowerCase()
            .endsWith(String(condition.value).toLowerCase());
          break;
      }

      if (matches) {
        return condition.style;
      }
    }
    return {};
  };

  const conditionalStyle = getConditionalStyle(value, column.conditionalStyle);

  const cellContent = () => {
    if (column.render) {
      return column.render(value, row, index);
    }

    // Special handling for vendor/supplier column with dropdown
    if (column.key === "vendor" && row.vendors && Array.isArray(row.vendors)) {
      return (
        <SupplierDropdown
          suppliers={row.vendors}
          currentSupplier={value}
          onSupplierChange={(supplier) => {
            if (onSupplierChange) {
              onSupplierChange(row, index, supplier);
            }
          }}
        />
      );
    }

    switch (column.type) {
      case "number":
        return (
          <span className="text-sm font-medium" style={conditionalStyle}>
            {isNumberValue ? value.toLocaleString() : value}
          </span>
        );
      case "percentage":
        return (
          <span className="text-sm font-medium" style={conditionalStyle}>
            {isNumberValue ? `${(value * 100).toFixed(1)}%` : value}
          </span>
        );
      case "badge":
        const badgeConfig = column.badgeConfig;
        const badgeColor = badgeConfig?.positiveColor || "#10b981";
        const badgeStyle = badgeConfig?.badgeStyle || "pill";

        return (
          <span
            className={cn(
              "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium",
              badgeStyle === "pill" && "rounded-full",
              badgeStyle === "rounded" && "rounded-md",
              badgeStyle === "square" && "rounded-none",
            )}
            style={{
              backgroundColor: badgeColor,
              color: badgeConfig?.textColor || "white",
            }}
          >
            {value}
          </span>
        );
      case "date":
        return (
          <span className="text-sm text-muted-foreground">
            {value
              ? new Date(value).toLocaleString("en-US", {
                  year: "numeric",
                  month: "short",
                  day: "numeric",
                })
              : ""}
          </span>
        );
      default:
        return (
          <span className="text-sm" style={conditionalStyle}>
            {value || ""}
          </span>
        );
    }
  };

  return (
    <div className="flex items-center gap-2 w-full min-w-0">
      <div className="truncate flex-1" title={String(value || "")}>
        {cellContent()}
      </div>
    </div>
  );
};

// Expandable Row Component

export interface ForecastingTableProps {
  config: ForecastingTableConfig;
  className?: string;
  style?: React.CSSProperties;
  onDrilldown?: (drilldownConfig: any) => void;
}

export const ForecastingTable = ({
  config,
  className,
  style,
  onDrilldown,
}: ForecastingTableProps) => {
  const [sortConfig, setSortConfig] = useState<{
    column: string;
    direction: "asc" | "desc";
  } | null>(null);

  // Row expansion state (managed locally since queries are handled by dynamic-chart-renderer)
  // Use string identifiers (cache keys) instead of indices to avoid issues with pagination
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());
  // Loading state for expanded data
  const [loadingExpandedRows, setLoadingExpandedRows] = useState<Set<string>>(
    new Set(),
  );
  // Ref for scroll container to auto-scroll to current week
  const scrollContainerRef = React.useRef<HTMLDivElement>(null);
  // State to track when expanded data is loaded (triggers re-render)
  const [expandedDataLoaded, setExpandedDataLoaded] = useState<number>(0);
  // State to force re-render when data changes (e.g., supplier/MOQ change)
  const [dataUpdateTrigger, setDataUpdateTrigger] = useState<number>(0);
  // Ref to track which pages have been loaded to prevent unnecessary re-fetches
  const loadedPagesRef = React.useRef<Set<string>>(new Set());
  // Ref to store the callback to prevent unnecessary effect triggers
  const onVisibleRowsChangeRef = React.useRef(config.onVisibleRowsChange);
  // Cache to preserve expanded data across re-renders (keyed by row identifier)
  const expandedDataCacheRef = React.useRef<Map<string, any[]>>(new Map());
  // Track pages currently being fetched to prevent race conditions
  const fetchingPagesRef = React.useRef<Set<string>>(new Set());
  // State to trigger re-render when fetching starts/stops
  const [fetchingState, setFetchingState] = useState<number>(0);
  // Main columns section collapsed (sidebar-style) - when true, only toggle strip is visible
  const [mainColumnsCollapsed, setMainColumnsCollapsed] = useState<boolean>(false);

  // Helper function to generate a unique key for each row
  // Must be defined before handleRowExpand and handleRowCollapse
  const getRowCacheKey = useCallback(
    (row: ExpandableForecastingData, index: number) => {
      // Use rowId if available, otherwise create a key from main data
      if (row.rowId) {
        return row.rowId;
      }
      // Create a unique key from vendor_id or item_type or other identifying fields
      const vendorId = row.mainData?.vendor_id || row.mainData?.vendor;
      const itemType = row.mainData?.item_type;
      if (vendorId) {
        return `${itemType || "item"}-${vendorId}`;
      }
      // Fallback to index-based key (less reliable but better than nothing)
      return `row-${index}`;
    },
    [],
  );

  // Handle row expansion
  const handleRowExpand = useCallback(
    async (row: any, index: number) => {
      // Use unique row identifier instead of index to avoid pagination issues
      const rowKey = getRowCacheKey(row, index);
      // Set loading state
      setLoadingExpandedRows((prev) => new Set([...prev, rowKey]));
      setExpandedRows((prev) => new Set([...prev, rowKey]));

      try {
        // Call the onRowExpand callback which should handle query execution
        // The dynamic-chart-renderer will handle the actual data fetching
        if (config.onRowExpand) {
          await config.onRowExpand(row, index);
        }
      } catch (error) {
        console.error("ForecastingTable: Error expanding row:", error);
      } finally {
        // Remove loading state
        setLoadingExpandedRows((prev) => {
          const newSet = new Set(prev);
          newSet.delete(rowKey);
          return newSet;
        });
      }
    },
    [config, getRowCacheKey],
  );

  // Handle row click for side panel
  const handleRowClick = useCallback(
    (row: any, index: number) => {
      if (!config.sidePanel?.enabled) {
        return;
      }
      if (config.onRowClick) {
        config.onRowClick(row, index);
      }
    },
    [config],
  );

  // Helper function to safely convert value to number
  const toNumber = (value: any): number => {
    if (value === null || value === undefined || value === "") return 0;
    const num = typeof value === "number" ? value : parseFloat(String(value));
    return isNaN(num) ? 0 : num;
  };

  // Calculate WOS status based on WOS value
  const calculateWosStatus = (wos: number): string => {
    if (wos <= 3) return "RED";
    if (wos <= 7) return "ORANGE";
    if (wos <= 12) return "BELOW CUSTOMER RECOMMENDATION";
    return "OKAY";
  };

  // Handle weekly receipts change and recalculate dependent fields
  const handleWeeklyReceiptsChange = useCallback(
    (
      row: any,
      rowIndex: number,
      weekNumber: string,
      weekIndex: number,
      newWeeklyReceipts: number,
      allWeekNumbers: string[],
      weekDataMap: Map<string, any>,
    ) => {
      // Get current week data
      const currentWeekData = weekDataMap.get(weekNumber);
      if (!currentWeekData) return;

      // Get values from current week and convert to numbers
      const whiQuantity = toNumber(
        currentWeekData["WEEKWISE_CAL.whi_quantity"] ||
          currentWeekData["whi_quantity"] ||
          0,
      );
      const openOrderQuantity = toNumber(
        currentWeekData["WEEKWISE_CAL.open_order_quantity"] ||
          currentWeekData["open_order_quantity"] ||
          0,
      );
      const forecast = toNumber(
        currentWeekData["WEEKWISE_CAL.forecast"] ||
          currentWeekData["forecast"] ||
          0,
      );

      // Ensure newWeeklyReceipts is a number
      const weeklyReceiptsNum = toNumber(newWeeklyReceipts);

      // Calculate net_quantity = WHI Quantity + Weekly Receipts - (Open Orders or Forecast)
      const netQuantity =
        whiQuantity + weeklyReceiptsNum - (openOrderQuantity || forecast);

      // Calculate WOS = Net Quantity / Forecast
      const wos = forecast > 0 ? netQuantity / forecast : 0;

      // Calculate WOS status
      const wosStatus = calculateWosStatus(wos);

      // Update current week data
      const updatedCurrentWeekData = {
        ...currentWeekData,
        "WEEKWISE_CAL.weekly_receipts": weeklyReceiptsNum,
        weekly_receipts: weeklyReceiptsNum,
        "WEEKWISE_CAL.net_quantity": netQuantity,
        net_quantity: netQuantity,
        "WEEKWISE_CAL.wos": wos,
        wos: wos,
        "WEEKWISE_CAL.wos_status": wosStatus,
        wos_status: wosStatus,
      };

      // Update weekDataMap
      weekDataMap.set(weekNumber, updatedCurrentWeekData);

      // Update the expandedData array
      if (row.expandedData) {
        const expandedDataIndex = row.expandedData.findIndex(
          (expRow: any) =>
            (expRow["WEEKWISE_CAL.wm_yr_wk_nbr"] || expRow["wm_yr_wk_nbr"]) ===
            weekNumber,
        );
        if (expandedDataIndex !== -1) {
          row.expandedData[expandedDataIndex] = updatedCurrentWeekData;
        }
      }

      // Cascade to next week: Update next week's WHI Quantity = current week's Net Quantity
      if (weekIndex < allWeekNumbers.length - 1) {
        const nextWeekNumber = allWeekNumbers[weekIndex + 1];
        const nextWeekData = weekDataMap.get(nextWeekNumber);
        if (nextWeekData) {
          const nextWeekForecast = toNumber(
            nextWeekData["WEEKWISE_CAL.forecast"] ||
              nextWeekData["forecast"] ||
              0,
          );
          const nextWeekOpenOrderQuantity = toNumber(
            nextWeekData["WEEKWISE_CAL.open_order_quantity"] ||
              nextWeekData["open_order_quantity"] ||
              0,
          );
          const nextWeekWeeklyReceipts = toNumber(
            nextWeekData["WEEKWISE_CAL.weekly_receipts"] ||
              nextWeekData["weekly_receipts"] ||
              0,
          );

          // Next week's WHI Quantity = current week's Net Quantity
          const nextWeekWhiQuantity = netQuantity;

          // Recalculate next week's net_quantity
          const nextWeekNetQuantity =
            nextWeekWhiQuantity +
            nextWeekWeeklyReceipts -
            (nextWeekOpenOrderQuantity || nextWeekForecast);

          // Recalculate next week's WOS
          const nextWeekWos =
            nextWeekForecast > 0 ? nextWeekNetQuantity / nextWeekForecast : 0;

          // Recalculate next week's WOS status
          const nextWeekWosStatus = calculateWosStatus(nextWeekWos);

          // Update next week data
          const updatedNextWeekData = {
            ...nextWeekData,
            "WEEKWISE_CAL.whi_quantity": nextWeekWhiQuantity,
            whi_quantity: nextWeekWhiQuantity,
            "WEEKWISE_CAL.net_quantity": nextWeekNetQuantity,
            net_quantity: nextWeekNetQuantity,
            "WEEKWISE_CAL.wos": nextWeekWos,
            wos: nextWeekWos,
            "WEEKWISE_CAL.wos_status": nextWeekWosStatus,
            wos_status: nextWeekWosStatus,
          };

          weekDataMap.set(nextWeekNumber, updatedNextWeekData);

          // Update the expandedData array for next week
          if (row.expandedData) {
            const nextExpandedDataIndex = row.expandedData.findIndex(
              (expRow: any) =>
                (expRow["WEEKWISE_CAL.wm_yr_wk_nbr"] ||
                  expRow["wm_yr_wk_nbr"]) === nextWeekNumber,
            );
            if (nextExpandedDataIndex !== -1) {
              row.expandedData[nextExpandedDataIndex] = updatedNextWeekData;
            }
          }

          // Recursively cascade to subsequent weeks
          for (let i = weekIndex + 2; i < allWeekNumbers.length; i++) {
            const subsequentWeekNumber = allWeekNumbers[i];
            const subsequentWeekData = weekDataMap.get(subsequentWeekNumber);
            if (subsequentWeekData) {
              const prevWeekNumber = allWeekNumbers[i - 1];
              const prevWeekData = weekDataMap.get(prevWeekNumber);
              const prevNetQuantity = toNumber(
                prevWeekData?.["WEEKWISE_CAL.net_quantity"] ||
                  prevWeekData?.["net_quantity"] ||
                  0,
              );

              const subsequentWeekForecast = toNumber(
                subsequentWeekData["WEEKWISE_CAL.forecast"] ||
                  subsequentWeekData["forecast"] ||
                  0,
              );
              const subsequentWeekOpenOrderQuantity = toNumber(
                subsequentWeekData["WEEKWISE_CAL.open_order_quantity"] ||
                  subsequentWeekData["open_order_quantity"] ||
                  0,
              );
              const subsequentWeekWeeklyReceipts = toNumber(
                subsequentWeekData["WEEKWISE_CAL.weekly_receipts"] ||
                  subsequentWeekData["weekly_receipts"] ||
                  0,
              );

              // Update WHI Quantity from previous week's net quantity
              const subsequentWeekWhiQuantity = prevNetQuantity;

              // Recalculate net_quantity
              const subsequentWeekNetQuantity =
                subsequentWeekWhiQuantity +
                subsequentWeekWeeklyReceipts -
                (subsequentWeekOpenOrderQuantity || subsequentWeekForecast);

              // Recalculate WOS
              const subsequentWeekWos =
                subsequentWeekForecast > 0
                  ? subsequentWeekNetQuantity / subsequentWeekForecast
                  : 0;

              // Recalculate WOS status
              const subsequentWeekWosStatus =
                calculateWosStatus(subsequentWeekWos);

              // Update subsequent week data
              const updatedSubsequentWeekData = {
                ...subsequentWeekData,
                "WEEKWISE_CAL.whi_quantity": subsequentWeekWhiQuantity,
                whi_quantity: subsequentWeekWhiQuantity,
                "WEEKWISE_CAL.net_quantity": subsequentWeekNetQuantity,
                net_quantity: subsequentWeekNetQuantity,
                "WEEKWISE_CAL.wos": subsequentWeekWos,
                wos: subsequentWeekWos,
                "WEEKWISE_CAL.wos_status": subsequentWeekWosStatus,
                wos_status: subsequentWeekWosStatus,
              };

              weekDataMap.set(subsequentWeekNumber, updatedSubsequentWeekData);

              // Update the expandedData array
              if (row.expandedData) {
                const subsequentExpandedDataIndex = row.expandedData.findIndex(
                  (expRow: any) =>
                    (expRow["WEEKWISE_CAL.wm_yr_wk_nbr"] ||
                      expRow["wm_yr_wk_nbr"]) === subsequentWeekNumber,
                );
                if (subsequentExpandedDataIndex !== -1) {
                  row.expandedData[subsequentExpandedDataIndex] =
                    updatedSubsequentWeekData;
                }
              }
            }
          }
        }
      }

      // Trigger re-render
      setDataUpdateTrigger((prev) => prev + 1);
    },
    [],
  );

  const handleRowCollapse = useCallback(
    (row: any, index: number) => {
      // Use unique row identifier instead of index to avoid pagination issues
      const rowKey = getRowCacheKey(row, index);
      setExpandedRows((prev) => {
        const newSet = new Set(prev);
        newSet.delete(rowKey);
        return newSet;
      });
      setLoadingExpandedRows((prev) => {
        const newSet = new Set(prev);
        newSet.delete(rowKey);
        return newSet;
      });
      config.onRowCollapse?.(row, index);
    },
    [config, getRowCacheKey],
  );

  // Handle cell click for drilldown
  const handleCellClick = useCallback(
    (
      row: ExpandableForecastingData,
      columnKey: string,
      value: any,
      weekNumber?: string,
    ) => {
      // Call the config's onCellClick if provided
      if (config.onCellClick) {
        config.onCellClick(row, columnKey, value, weekNumber);
      }

      // If drilldown is enabled, trigger it
      if (config.drilldownConfig?.enabled && onDrilldown) {
        const drilldownConfig = config.drilldownConfig;

        // Build filters based on the clicked cell context
        let filters = [...(drilldownConfig.query?.cubeQuery?.filters || [])];

        // If onBuildFilters callback exists (from TypeScript config), use it
        if (drilldownConfig.onBuildFilters) {
          filters = drilldownConfig.onBuildFilters({
            row,
            columnKey,
            weekNumber,
            value,
          });
        } else if (drilldownConfig.query?.cubeQuery) {
          // Generic filter building based on query dimensions
          const query = drilldownConfig.query.cubeQuery;
          const dimensions = query.dimensions || [];
          const measures = query.measures || [];

          // Build filters from dimensions by matching with row data
          dimensions.forEach((dimension: string) => {
            // Extract field name from dimension (e.g., "item_type" from "WEEKWISE_CAL_W0_FILTER.item_type")
            const fieldName = dimension.split(".").pop();

            if (!fieldName) return;

            let filterValue: any = null;

            // Special handling for week number dimension
            if (fieldName.includes("wm_yr_wk_nbr") && weekNumber) {
              filterValue = weekNumber;
            } else {
              // Try to get value from row data
              const rowAsAny = row as any;
              filterValue =
                row.mainData?.[fieldName] ||
                row.mainData?.[dimension] ||
                rowAsAny[fieldName] ||
                rowAsAny[dimension];
            }

            // Add filter if value exists
            if (
              filterValue !== null &&
              filterValue !== undefined &&
              filterValue !== ""
            ) {
              // Check if filter doesn't already exist
              const existingFilter = filters.find(
                (f) => f.member === dimension,
              );
              if (!existingFilter) {
                filters.push({
                  member: dimension,
                  operator: "equals",
                  values: [String(filterValue)],
                });
              }
            }
          });

          // Add measure filter (> 0) for each measure in the query
          measures.forEach((measure: string) => {
            const existingFilter = filters.find((f) => f.member === measure);
            if (!existingFilter) {
              filters.push({
                member: measure,
                operator: "gt",
                values: ["0"],
              });
            }
          });
        }

        // Create the drilldown configuration
        const drilldown = {
          enabled: true,
          title: drilldownConfig.title || "Cell Details",
          description: drilldownConfig.description,
          chartType: "data-table",
          config: drilldownConfig.config,
          data: drilldownConfig.query
            ? [
                {
                  source: drilldownConfig.query.source,
                  cubeQuery: {
                    ...drilldownConfig.query.cubeQuery,
                    filters,
                  },
                },
              ]
            : [],
        };

        onDrilldown(drilldown);
      }
    },
    [config, onDrilldown],
  );

  // Filter and sort data with cache restoration
  const filteredAndSortedData = useMemo(() => {
    const filteredData = config.data || [];

    // Restore expandedData from cache for each row
    const dataWithCache = filteredData.map((row, index) => {
      const cacheKey = getRowCacheKey(row, index);
      const cachedExpandedData = expandedDataCacheRef.current.get(cacheKey);

      // If we have cached data and the row doesn't have expandedData, restore it
      if (
        cachedExpandedData &&
        (!row.expandedData || row.expandedData.length === 0)
      ) {
        return { ...row, expandedData: cachedExpandedData };
      }

      // If the row has expandedData, update the cache
      if (row.expandedData && row.expandedData.length > 0) {
        expandedDataCacheRef.current.set(cacheKey, row.expandedData);
      }

      return row;
    });

    // Apply sorting
    if (!sortConfig) return dataWithCache;

    return [...dataWithCache].sort((a, b) => {
      const aValue =
        a.mainData[sortConfig.column] || a.monthData[sortConfig.column];
      const bValue =
        b.mainData[sortConfig.column] || b.monthData[sortConfig.column];

      if (aValue === bValue) return 0;

      const comparison = aValue < bValue ? -1 : 1;
      return sortConfig.direction === "asc" ? comparison : -comparison;
    });
  }, [
    config.data,
    sortConfig,
    dataUpdateTrigger,
    getRowCacheKey,
    expandedDataLoaded,
    fetchingState,
  ]);

  // Pagination (client-side)
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(
    Math.max(1, config.pagination?.pageSize || 10),
  );

  useEffect(() => {
    // Sync with config changes and reset to first page
    if (config.pagination?.enabled) {
      setPageSize(Math.max(1, config.pagination.pageSize || 10));
      setCurrentPage(1);
    }
  }, [config.pagination?.enabled, config.pagination?.pageSize]);

  const totalItems = filteredAndSortedData.length;
  const totalPages = config.pagination?.enabled
    ? Math.max(1, Math.ceil(totalItems / pageSize))
    : 1;

  const paginatedData = useMemo(() => {
    if (!config.pagination?.enabled) return filteredAndSortedData;
    const start = (currentPage - 1) * pageSize;
    return filteredAndSortedData.slice(start, start + pageSize);
  }, [
    filteredAndSortedData,
    config.pagination?.enabled,
    currentPage,
    pageSize,
  ]);

  // Generate all weeks from data (supports multiple years)
  // Use filteredAndSortedData which includes cache-restored data
  const allWeekNumbers = useMemo(() => {
    // Extract all unique week numbers from the data
    const weekSet = new Set<string>();

    // Helper to add week number if valid
    const addWeekIfValid = (weekKey: any) => {
      if (weekKey && typeof weekKey === "string" && weekKey.length === 6) {
        // Check if it's a valid week format (YYYYWW where YYYY is year and WW is week 01-52)
        const year = parseInt(weekKey.slice(0, 4));
        const week = parseInt(weekKey.slice(4, 6));
        if (!isNaN(year) && !isNaN(week) && week >= 1 && week <= 52) {
          weekSet.add(weekKey);
        }
      }
    };

    // Collect weeks from all rows (use filteredAndSortedData which includes cached data)
    filteredAndSortedData?.forEach((row) => {
      // 1. Check expandedData (for expandable tables)
      if (row.expandedData && Array.isArray(row.expandedData)) {
        row.expandedData.forEach((expandedRow: any) => {
          const weekKey =
            expandedRow["WEEKWISE_CAL.wm_yr_wk_nbr"] ||
            expandedRow["wm_yr_wk_nbr"];
          addWeekIfValid(weekKey);
        });
      }

      // 2. Check weekNumbers array (if provided)
      if (row.weekNumbers && Array.isArray(row.weekNumbers)) {
        row.weekNumbers.forEach((weekNum: any) => {
          addWeekIfValid(weekNum);
        });
      }

      // 3. Check weekData object keys (week numbers might be keys)
      if (row.weekData && typeof row.weekData === "object") {
        Object.keys(row.weekData).forEach((key) => {
          addWeekIfValid(key);
        });
      }

      // 4. Check mainData and monthData for week number keys (e.g., "202501", "202502")
      const checkDataObject = (dataObj: Record<string, any>) => {
        if (!dataObj || typeof dataObj !== "object") return;
        Object.keys(dataObj).forEach((key) => {
          // Check if key is a week number format (6 digits)
          addWeekIfValid(key);
          // Also check if the value itself is a week number
          const value = dataObj[key];
          if (value && typeof value === "object") {
            const weekKey =
              value["WEEKWISE_CAL.wm_yr_wk_nbr"] || value["wm_yr_wk_nbr"];
            addWeekIfValid(weekKey);
          }
        });
      };

      if (row.mainData) {
        checkDataObject(row.mainData);
      }
      if (row.monthData) {
        checkDataObject(row.monthData);
      }
    });

    // 5. Also check cached expanded data
    expandedDataCacheRef.current.forEach((cachedData) => {
      if (Array.isArray(cachedData)) {
        cachedData.forEach((cachedRow: any) => {
          const weekKey =
            cachedRow["WEEKWISE_CAL.wm_yr_wk_nbr"] || cachedRow["wm_yr_wk_nbr"];
          addWeekIfValid(weekKey);
        });
      }
    });

    // If we found weeks in the data, use them (sorted)
    if (weekSet.size > 0) {
      const weeks = Array.from(weekSet).sort();

      // Apply filtering if enabled
      if (!config.filterPastWeeks) {
        return weeks;
      }

      // Calculate current week of the year
      const now = new Date();
      const currentYear = now.getFullYear();
      const startOfYear = new Date(currentYear, 0, 1);
      const daysSinceStartOfYear = Math.floor(
        (now.getTime() - startOfYear.getTime()) / (1000 * 60 * 60 * 24),
      );
      const currentWeekNumber = Math.ceil(
        (daysSinceStartOfYear + startOfYear.getDay() + 1) / 7,
      );

      // Apply week offset (e.g., -5 to show 5 weeks before current)
      const weekOffset = config.weekOffset || 0;
      const targetWeekNumber = Math.max(
        1,
        Math.min(52, currentWeekNumber + weekOffset),
      );
      const targetWeekString = `${currentYear}${targetWeekNumber.toString().padStart(2, "0")}`;

      // Find the target week in our sorted list
      const targetIndex = weeks.findIndex((w) => w >= targetWeekString);

      if (targetIndex === -1) {
        // Target week is beyond our data, return all weeks
        return weeks;
      }

      // Filter to show 2 weeks before target and 12 weeks from target onward
      const startIndex = Math.max(0, targetIndex - 2);
      const endIndex = Math.min(weeks.length, targetIndex + 12);
      return weeks.slice(startIndex, endIndex);
    }

    // Fallback: Generate weeks for current year if no data available
    const currentYear = new Date().getFullYear();
    const weeks = [];
    for (let week = 1; week <= 52; week++) {
      weeks.push(`${currentYear}${week.toString().padStart(2, "0")}`);
    }

    // Only filter past weeks if filterPastWeeks flag is enabled
    if (!config.filterPastWeeks) {
      return weeks;
    }

    // Calculate current week of the year
    const now = new Date();
    const startOfYear = new Date(now.getFullYear(), 0, 1);
    const daysSinceStartOfYear = Math.floor(
      (now.getTime() - startOfYear.getTime()) / (1000 * 60 * 60 * 24),
    );
    const currentWeekNumber = Math.ceil(
      (daysSinceStartOfYear + startOfYear.getDay() + 1) / 7,
    );

    // Apply week offset (e.g., -5 to show 5 weeks before current)
    const weekOffset = config.weekOffset || 0;
    const targetWeekNumber = Math.max(
      1,
      Math.min(52, currentWeekNumber + weekOffset),
    );

    // Filter to show only 2 weeks before target week and 12 weeks from target onward
    // targetWeekNumber is 1-based, so we need to adjust for 0-based array indexing
    const startWeekNumber = Math.max(1, targetWeekNumber - 2); // 2 weeks before target
    const endWeekNumber = Math.min(52, targetWeekNumber + 11); // 12 weeks total from target (target + 11)
    const startWeekIndex = startWeekNumber - 1; // Convert to 0-based index
    const endWeekIndex = endWeekNumber; // End is exclusive in slice
    return weeks.slice(startWeekIndex, endWeekIndex);
  }, [config.weekOffset, config.filterPastWeeks, filteredAndSortedData]);
  // Update the ref when callback changes without triggering re-fetch
  useEffect(() => {
    onVisibleRowsChangeRef.current = config.onVisibleRowsChange;
  }, [config.onVisibleRowsChange]);

  // Clear caches when data is intentionally updated (e.g., supplier change)
  useEffect(() => {
    if (dataUpdateTrigger > 0) {
      // Clear all caches when data is explicitly updated
      loadedPagesRef.current.clear();
      expandedDataCacheRef.current.clear();
      fetchingPagesRef.current.clear();
    }
  }, [dataUpdateTrigger]);

  // Generate a stable fingerprint for the current data set so we detect when
  // config.data changes (e.g. after global filters are applied) and re-fetch
  // expanded data for the new rows instead of reusing stale page guards.
  const dataFingerprint = useMemo(() => {
    if (!paginatedData || paginatedData.length === 0) return "";
    return paginatedData
      .map(
        (row) =>
          row.rowId ||
          row.mainData?.customer_item_number ||
          row.mainData?.vendor_id ||
          "",
      )
      .join("|");
  }, [paginatedData]);

  // Clear page-tracking refs when the underlying data identity changes
  const prevDataFingerprintRef = React.useRef(dataFingerprint);
  useEffect(() => {
    if (
      prevDataFingerprintRef.current !== dataFingerprint &&
      dataFingerprint !== ""
    ) {
      prevDataFingerprintRef.current = dataFingerprint;
      loadedPagesRef.current.clear();
      fetchingPagesRef.current.clear();
    }
  }, [dataFingerprint]);

  // Pre-fetch expanded data for visible rows when pagination changes
  useEffect(() => {
    if (
      !onVisibleRowsChangeRef.current ||
      !paginatedData ||
      paginatedData.length === 0
    ) {
      return;
    }

    // Create a unique key for this page state (includes data identity)
    const pageKey = `${currentPage}-${pageSize}-${dataUpdateTrigger}-${dataFingerprint}`;

    // Check if this page is currently being fetched
    if (fetchingPagesRef.current.has(pageKey)) {
      return;
    }

    // Check if this page was already loaded successfully
    if (loadedPagesRef.current.has(pageKey)) {
      return;
    }

    // Check if this is a forced update (supplier change, etc.)
    const isForcedUpdate = dataUpdateTrigger > 0;

    // Only fetch if rows need data (don't have expandedData or it's empty)
    // OR if this is a forced update (supplier change)
    const needsData = paginatedData.some(
      (row) => !row.expandedData || row.expandedData.length === 0,
    );

    if (!needsData && !isForcedUpdate) {
      // Data already exists (from cache or previous fetch) and this is not a forced update
      // Mark as loaded so skeleton loaders don't show
      loadedPagesRef.current.add(pageKey);
      setFetchingState((prev) => prev + 1); // Trigger re-render to hide skeletons
      return;
    }

    // Mark this page as being fetched to prevent duplicate calls
    fetchingPagesRef.current.add(pageKey);
    // Trigger re-render to show skeleton loaders
    setFetchingState((prev) => prev + 1);

    // Create a copy of paginatedData without cached expandedData for fetching
    // This ensures the parent sees rows that need fetching
    const dataForFetch = paginatedData.map((row) => ({
      ...row,
      expandedData: undefined, // Clear any cached data
      isLoadingExpanded: undefined,
    }));

    // Fetch the data - parent will mutate the rows in dataForFetch
    onVisibleRowsChangeRef
      .current(dataForFetch)
      .then(() => {
        // After fetch, dataForFetch rows now have expandedData from parent
        // Update our paginatedData rows with the fetched data
        paginatedData.forEach((row, index) => {
          const fetchedRow = dataForFetch[index];
          if (fetchedRow && fetchedRow.expandedData) {
            // Update the row with fetched data
            row.expandedData = fetchedRow.expandedData;
            row.isLoadingExpanded = false;

            // Cache it
            const cacheKey = getRowCacheKey(row, index);
            expandedDataCacheRef.current.set(cacheKey, fetchedRow.expandedData);
          }
        });

        // Mark page as loaded successfully
        loadedPagesRef.current.add(pageKey);
        // Remove from fetching set
        fetchingPagesRef.current.delete(pageKey);

        // Trigger re-render after expanded data is loaded
        setFetchingState((prev) => prev + 1);
      })
      .catch((error) => {
        console.error("Error fetching expanded data:", error);
        // Remove from fetching set on error so it can be retried
        fetchingPagesRef.current.delete(pageKey);
        // Trigger re-render to hide skeleton loaders
        setFetchingState((prev) => prev + 1);
      });
  }, [
    paginatedData,
    currentPage,
    pageSize,
    dataUpdateTrigger,
    dataFingerprint,
    getRowCacheKey,
    config.pagination?.enabled,
  ]);

  // Auto-scroll to current week (with offset) on initial render
  useEffect(() => {
    if (!scrollContainerRef.current || allWeekNumbers.length === 0) return;

    // Calculate current week of the year
    const now = new Date();
    const startOfYear = new Date(now.getFullYear(), 0, 1);
    const daysSinceStartOfYear = Math.floor(
      (now.getTime() - startOfYear.getTime()) / (1000 * 60 * 60 * 24),
    );
    const currentWeekNumber = Math.ceil(
      (daysSinceStartOfYear + startOfYear.getDay() + 1) / 7,
    );

    // Apply week offset (e.g., -5 to show 5 weeks before current)
    const weekOffset = config.weekOffset || 0;
    const targetWeekNumber = Math.max(
      1,
      Math.min(52, currentWeekNumber + weekOffset),
    );
    const currentYear = new Date().getFullYear();
    const targetWeekString = `${currentYear}${targetWeekNumber.toString().padStart(2, "0")}`;

    // Find the index of the target week
    const targetWeekIndex = allWeekNumbers.indexOf(targetWeekString);

    if (targetWeekIndex !== -1) {
      // Calculate scroll position
      // Each week column is ~80px (minWidth from header style)
      const weekColumnWidth = 80;
      const scrollPosition = targetWeekIndex * weekColumnWidth;

      // Scroll to the target week with smooth behavior
      setTimeout(() => {
        scrollContainerRef.current?.scrollTo({
          left: scrollPosition,
          behavior: "smooth",
        });
      }, 100); // Small delay to ensure table is fully rendered
    }
  }, [allWeekNumbers, config.weekOffset]);

  // Month-to-week mapping for grouping headers (supports multiple years)
  const monthWeekMapping = useMemo(() => {
    if (allWeekNumbers.length === 0) return [];

    // Helper to parse week number
    const parseWeek = (
      weekNum: string,
    ): { year: number; week: number } | null => {
      if (weekNum.length !== 6) return null;
      const year = parseInt(weekNum.slice(0, 4));
      const week = parseInt(weekNum.slice(4, 6));
      if (isNaN(year) || isNaN(week)) return null;
      return { year, week };
    };

    // Extract unique years from week numbers
    const yearsSet = new Set<number>();
    allWeekNumbers.forEach((weekNum) => {
      const parsed = parseWeek(weekNum);
      if (parsed) {
        yearsSet.add(parsed.year);
      }
    });

    const years = Array.from(yearsSet).sort();
    const monthGroups: Array<{
      month: string;
      startWeek: number;
      endWeek: number;
      weekCount: number;
    }> = [];

    // Month ranges within a year (week numbers 1-52)
    const monthRanges = [
      { name: "Jan", startWeek: 1, endWeek: 4 },
      { name: "Feb", startWeek: 5, endWeek: 8 },
      { name: "Mar", startWeek: 9, endWeek: 13 },
      { name: "Apr", startWeek: 14, endWeek: 17 },
      { name: "May", startWeek: 18, endWeek: 22 },
      { name: "Jun", startWeek: 23, endWeek: 26 },
      { name: "Jul", startWeek: 27, endWeek: 30 },
      { name: "Aug", startWeek: 31, endWeek: 35 },
      { name: "Sep", startWeek: 36, endWeek: 39 },
      { name: "Oct", startWeek: 40, endWeek: 43 },
      { name: "Nov", startWeek: 44, endWeek: 48 },
      { name: "Dec", startWeek: 49, endWeek: 52 },
    ];

    // Create month groups for each year and calculate actual week counts
    years.forEach((year) => {
      monthRanges.forEach((monthRange) => {
        // Count how many weeks from allWeekNumbers fall within this month's range
        const weeksInMonth = allWeekNumbers.filter((weekNum) => {
          const parsed = parseWeek(weekNum);
          if (!parsed) return false;
          return (
            parsed.year === year &&
            parsed.week >= monthRange.startWeek &&
            parsed.week <= monthRange.endWeek
          );
        });

        // Only add month if it has weeks in our data
        if (weeksInMonth.length > 0) {
          // Get the actual week numbers within this month (for start/end tracking)
          const weekNumbers = weeksInMonth
            .map(parseWeek)
            .filter(Boolean) as Array<{ year: number; week: number }>;
          const minWeek = Math.min(...weekNumbers.map((w) => w.week));
          const maxWeek = Math.max(...weekNumbers.map((w) => w.week));

          monthGroups.push({
            month: `${monthRange.name} ${year}`,
            startWeek: minWeek,
            endWeek: maxWeek,
            weekCount: weeksInMonth.length, // Actual count of weeks in allWeekNumbers
          });
        }
      });
    });

    return monthGroups;
  }, [allWeekNumbers]);

  const handleSort = (column: string, direction: "asc" | "desc") => {
    setSortConfig({ column, direction });
    config.onSort?.(column, direction);
  };

  // Scroll synchronization removed - no right side to sync with

  // Get all columns for export/copy - only main columns (week columns removed)
  const allColumns = config.mainColumns;
  const mainColumnsCollapsibleEnabled = config.mainColumnsCollapsible;
  const MAIN_COLUMNS_TOGGLE_WIDTH = 40;
  const mainColumnsTotalWidth = useMemo(
    () =>
      config.mainColumns.reduce(
        (acc, col) =>
          acc + parseInt(col.width?.replace("px", "") || "150", 10),
        0,
      ),
    [config.mainColumns],
  );
  // Width of the sku column (stays visible when collapsed)
  const skuColumnWidth = useMemo(() => {
    const skuCol = config.mainColumns.find((col) => col.key === "sku");
    return skuCol ? parseInt(skuCol.width?.replace("px", "") || "0", 10) : 0;
  }, [config.mainColumns]);
  const mainColumnsToggleLeft = mainColumnsCollapsed ? skuColumnWidth : mainColumnsTotalWidth;
  const toggleColumnCount = mainColumnsCollapsibleEnabled ? 1 : 0;

  return (
    <div
      className={cn(
        "rounded-lg border border-border shadow-sm h-full flex flex-col p-1 bg-background-second",
        className,
      )}
      style={style}
    >
      <div className="flex items-center justify-between ">
      {/* Header */}
      {(config.title || config.subtitle) && (
        <div className="px-4 py-3   ">
          <div className="flex items-center gap-2">
            {config.titleIcon ? (
              (() => {
                const IconComponent = getIconComponent(config.titleIcon.name);
                return IconComponent ? (
                  <IconComponent
                    size={config.titleIcon.size || 20}
                    color={config.titleIcon.color || "currentColor"}
                    className="text-muted-foreground"
                  />
                ) : (
                  <svg
                    className="w-5 h-5 text-muted-foreground"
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
                );
              })()
            ) : (
              <svg
                className="w-5 h-5 text-muted-foreground"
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
            )}
            {config.title && (
              <h3 className="text-lg font-semibold text-text flex items-center gap-2">
                <span>{config.title}</span>
                <InfoIcon infoTag={config.infoTag} />
              </h3>
            )}
          </div>
        
        </div>
      )}

      {/* Export and Copy Buttons */}
      {(config.exportConfig?.enabled || config.copyConfig?.enabled) && (
        <div className="flex justify-end gap-2 my-2 mx-2">
          {config.exportConfig?.enabled && (
            <ExportButton
              config={config.exportConfig}
              data={paginatedData}
              columns={allColumns}
              weekNumbers={allWeekNumbers}
            />
          )}
          {config.copyConfig?.enabled && (
            <CopyButton
              config={config.copyConfig}
              data={paginatedData}
              columns={allColumns}
              weekNumbers={allWeekNumbers}
            />
          )}
        </div>
      )}
      </div>
      {config.subtitle && (
            <div className="flex items-center gap-2 mt-2 text-sm text-muted-foreground">
              <div className="w-full px-4 pb-3" dangerouslySetInnerHTML={{ __html: config.subtitle }} />
            </div>
          )}
      {/* Table Container - Single table with sticky columns */}
      <div
        ref={scrollContainerRef}
        className="bg-background flex-1 overflow-auto"
      >
        <table className="border-collapse w-full">
          {/* Table Header */}
          <thead className="bg-muted/30 sticky top-0 z-10">
           
            {/* Column headers row */}
            <tr className="bg-gray-200 h-12">
              {config.mainColumns.map((column, index) => (
                <th
                  key={column.key}
                  className={cn(
                    "px-3 pt-3 pb-2 bg-gray-200 align-top font-medium text-muted-foreground sticky z-20 transition-[width,min-width,max-width] duration-200",
                    column.align === "center" && "text-center",
                    column.align === "right" && "text-right",
                    column.align === "left" && "text-left",
                    !column.align && "text-left",
                    index === 0 && "rounded-tl-md",
                    mainColumnsCollapsibleEnabled &&
                      mainColumnsCollapsed &&
                      column.key !== "sku" &&
                      "overflow-hidden border-0 p-0",
                  )}
                  style={{
                    color: config.tableStyle?.headerStyle?.textColor,
                    fontSize: config.tableStyle?.headerStyle?.fontSize,
                    fontWeight: config.tableStyle?.headerStyle?.fontWeight,
                    textAlign: column.align || "left",
                    width:
                      mainColumnsCollapsibleEnabled && mainColumnsCollapsed && column.key !== "sku"
                        ? 0
                        : column.width || "auto",
                    minWidth:
                      mainColumnsCollapsibleEnabled && mainColumnsCollapsed && column.key !== "sku"
                        ? 0
                        : column.width || "150px",
                    maxWidth:
                      mainColumnsCollapsibleEnabled && mainColumnsCollapsed && column.key !== "sku"
                        ? 0
                        : undefined,
                    left:
                      mainColumnsCollapsibleEnabled && mainColumnsCollapsed
                        ? column.key === "sku" ? 0 : undefined
                        : config.mainColumns
                            .slice(0, index)
                            .reduce(
                              (acc, col) =>
                                acc +
                                parseInt(col.width?.replace("px", "") || "150"),
                              0,
                            ),
                  }}
                >
                  {column.sortable ? (
                    <SortableHeader
                      column={column}
                      currentSort={sortConfig || undefined}
                      onSort={handleSort}
                    />
                  ) : (
                    <div
                      className={cn(
                        "text-xs font-medium text-text uppercase tracking-wider w-full",
                        column.align === "center" && "text-center",
                        column.align === "right" && "text-right",
                        column.align === "left" && "text-left",
                        !column.align && "text-left",
                      )}
                    >
                      {column.title}
                    </div>
                  )}
                </th>
              ))}
              {mainColumnsCollapsibleEnabled && (
                <>
                  {/* Toggle column - collapse/expand main columns sidebar */}
                  <th
                    className="sticky z-20 bg-gray-200 border-l border-gray-300 align-middle"
                    style={{
                      left: mainColumnsToggleLeft,
                      width: MAIN_COLUMNS_TOGGLE_WIDTH,
                      minWidth: MAIN_COLUMNS_TOGGLE_WIDTH,
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => setMainColumnsCollapsed((c) => !c)}
                      className="flex items-center justify-center w-full h-12 text-muted-foreground hover:text-foreground hover:bg-gray-300 rounded transition-colors"
                      title={mainColumnsCollapsed ? "Expand main columns" : "Collapse main columns"}
                    >
                      {mainColumnsCollapsed ? (
                        <PanelLeft className="w-5 h-5" />
                      ) : (
                        <PanelLeftClose className="w-5 h-5" />
                      )}
                    </button>
                  </th>
                </>
              )}
              {/* Week headers */}
              {allWeekNumbers.map((weekNum) => (
                <th
                  key={`week-${weekNum}`}
                  className="px-2 pt-3 pb-2 bg-gray-200 align-top font-medium text-muted-foreground text-center border-l border-gray-300"
                  style={{
                    color: config.tableStyle?.headerStyle?.textColor,
                    fontSize: config.tableStyle?.headerStyle?.fontSize,
                    fontWeight: config.tableStyle?.headerStyle?.fontWeight,
                    minWidth: "80px",
                  }}
                >
                  <div className="text-xs font-medium text-text uppercase tracking-wider">
                    Wk {weekNum.slice(-2)}
                  </div>
                </th>
              ))}
            </tr>
          </thead>

          {/* Main Columns Body */}
          <tbody>
            {config.loading ? (
              <tr>
                <td
                  colSpan={
                    config.mainColumns.length +
                    toggleColumnCount +
                    allWeekNumbers.length
                  }
                  className="h-32 text-center"
                >
                  <div className="flex items-center justify-center">
                    <Loader2 className="w-6 h-6 animate-spin mr-2" />
                    Loading...
                  </div>
                </td>
              </tr>
            ) : config.error ? (
              <tr>
                <td
                  colSpan={
                    config.mainColumns.length +
                    toggleColumnCount +
                    allWeekNumbers.length
                  }
                  className="h-32 text-center text-destructive"
                >
                  {config.error}
                </td>
              </tr>
            ) : filteredAndSortedData.length === 0 ? (
              <tr>
                <td
                  colSpan={
                    config.mainColumns.length +
                    toggleColumnCount +
                    allWeekNumbers.length
                  }
                  className="h-32 text-center text-muted-foreground"
                >
                  {config.emptyMessage || "No data available"}
                </td>
              </tr>
            ) : (
              paginatedData.map((row: any, index: number) => (
                <React.Fragment
                  key={`${row.rowId || index}-${row.mainData?.vendor_id || ""}-${row.expandedData?.length || 0}`}
                >
                  {/* Main row - Item header with expand button */}
                  <tr
                    className={cn(
                      "bg-background transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted h-12 border-b-[1px] border-gray-300",
                      config.onRowClick && "cursor-pointer",
                    )}
                    onClick={() => handleRowClick(row, index)}
                  >
                    {config.mainColumns.map((column, colIndex) => (
                      <td
                        key={column.key}
                        className={cn(
                          "p-3 align-middle bg-background [&:has([role=checkbox])]:pr-0 max-w-0 h-12 sticky z-10 transition-[width,min-width,max-width] duration-200",
                          column.align === "center" && "text-center",
                          column.align === "right" && "text-right",
                          column.align === "left" && "text-left",
                          mainColumnsCollapsibleEnabled &&
                            mainColumnsCollapsed &&
                            column.key !== "sku" &&
                            "overflow-hidden border-0 p-0",
                        )}
                        style={{
                          textAlign: column.align || "left",
                          width:
                            mainColumnsCollapsibleEnabled && mainColumnsCollapsed && column.key !== "sku"
                              ? 0
                              : column.width || "auto",
                          minWidth:
                            mainColumnsCollapsibleEnabled && mainColumnsCollapsed && column.key !== "sku"
                              ? 0
                              : column.width || "150px",
                          maxWidth:
                            mainColumnsCollapsibleEnabled && mainColumnsCollapsed && column.key !== "sku"
                              ? 0
                              : undefined,
                          left:
                            mainColumnsCollapsibleEnabled && mainColumnsCollapsed
                              ? column.key === "sku" ? 0 : undefined
                              : config.mainColumns
                                  .slice(0, colIndex)
                                  .reduce(
                                    (acc, col) =>
                                      acc +
                                      parseInt(
                                        col.width?.replace("px", "") || "150",
                                      ),
                                    0,
                                  ),
                        }}
                      >
                        <div className="flex items-center gap-2">
                          {column.key === config.mainColumns[0]?.key &&
                            config.expandable &&
                            (() => {
                              const rowKey = getRowCacheKey(row, index);
                              return (
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    if (expandedRows.has(rowKey)) {
                                      handleRowCollapse(row, index);
                                    } else {
                                      handleRowExpand(row, index);
                                    }
                                  }}
                                  className="p-1 hover:bg-muted rounded transition-colors"
                                >
                                  {expandedRows.has(rowKey) ? (
                                    <ChevronDown className="w-4 h-4" />
                                  ) : (
                                    <ChevronRight className="w-4 h-4" />
                                  )}
                                </button>
                              );
                            })()}
                          <TableCell
                            column={column}
                            value={row.mainData[column.key]}
                            row={row.mainData}
                            index={index}
                            onSupplierChange={
                              config.onSupplierChange
                                ? async (rowData, idx, supplier) => {
                                    // Update the row's vendor info including MOQ
                                    row.mainData.vendor = supplier.name;
                                    row.mainData.vendor_id = supplier.vendor_id;
                                    if (supplier.moq !== undefined) {
                                      row.mainData.moq = supplier.moq;
                                    }
                                    // Set loading flag and trigger immediate re-render
                                    row.isLoadingExpanded = true;
                                    setFetchingState((prev) => prev + 1);

                                    // Call the config callback and wait for it to complete
                                    await config.onSupplierChange!(
                                      row,
                                      idx,
                                      supplier,
                                    );

                                    // Reset loading flag after data is fetched
                                    row.isLoadingExpanded = false;
                                    // Trigger re-render AFTER data is fetched
                                    setDataUpdateTrigger((prev) => prev + 1);
                                  }
                                : undefined
                            }
                          />
                        </div>
                      </td>
                    ))}
                    {mainColumnsCollapsibleEnabled && (
                      <td
                        className="sticky z-10 bg-background border-l border-gray-200 align-middle p-0 w-0"
                        style={{
                          left: mainColumnsToggleLeft,
                          width: MAIN_COLUMNS_TOGGLE_WIDTH,
                          minWidth: MAIN_COLUMNS_TOGGLE_WIDTH,
                        }}
                      />
                    )}
                    {/* Week columns - show status badges or measure values */}
                    {allWeekNumbers.map((weekNum) => {
                      // Check if page is currently being fetched or not loaded yet
                      const pageKey = `${currentPage}-${pageSize}-${dataUpdateTrigger}-${dataFingerprint}`;
                      const isPageFetching =
                        fetchingPagesRef.current.has(pageKey);
                      const pageNotLoaded =
                        !loadedPagesRef.current.has(pageKey) &&
                        !isPageFetching;

                      // Show skeleton if:
                      // 1. Row is explicitly loading (supplier change or row expansion)
                      // 2. Page is currently being fetched
                      // 3. Page hasn't been loaded yet (initial load or forced update)
                      const rowKey = getRowCacheKey(row, index);
                      const isLoading =
                        loadingExpandedRows.has(rowKey) ||
                        row.isLoadingExpanded ||
                        isPageFetching ||
                        pageNotLoaded;
                      if (isLoading) {
                        return (
                          <td
                            key={`week-${weekNum}`}
                            className="p-2 align-middle bg-background border-l border-gray-200 text-center"
                          >
                            <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-16 mx-auto"></div>
                          </td>
                        );
                      }

                      // Get data for this week from expanded data
                      const weekData = row.expandedData?.find(
                        (expRow: any) =>
                          (expRow["WEEKWISE_CAL.wm_yr_wk_nbr"] ||
                            expRow["wm_yr_wk_nbr"]) === weekNum,
                      );

                      // Check for status value
                      const statusValue =
                        weekData?.["WEEKWISE_CAL.wos_status"] ||
                        weekData?.["wos_status"];

                      // Check for measure value (for shipment/on-water/recommendation matrix)
                      const measureValue =
                        weekData?.[
                          "WEEKWISE_CAL.total_container_weekly_receipts_measure"
                        ] ||
                        weekData?.["total_container_weekly_receipts_measure"] ||
                        weekData?.[
                          "WEEKWISE_CAL.total_container_weekly_receipts"
                        ] ||
                        weekData?.["total_container_weekly_receipts"] ||
                        weekData?.[
                          "WEEKWISE_CAL.total_container_on_water_receipts_measure"
                        ] ||
                        weekData?.[
                          "total_container_on_water_receipts_measure"
                        ] ||
                        weekData?.[
                          "WEEKWISE_CAL.total_container_on_water_receipts"
                        ] ||
                        weekData?.["total_container_on_water_receipts"] ||
                        weekData?.["WEEKWISE_CAL.on_hold_quantity"] ||
                        weekData?.["on_hold_quantity"] ||
                        weekData?.[
                          "WEEKWISE_CAL.total_container_incoming_recommendation_measure"
                        ] ||
                        weekData?.[
                          "total_container_incoming_recommendation_measure"
                        ] ||
                        weekData?.[
                          "WEEKWISE_CAL.total_container_incoming_recommendation"
                        ] ||
                        weekData?.["total_container_incoming_recommendation"];

                      const cellValue = statusValue || measureValue;
                      const isDrilldownEnabled =
                        config.drilldownConfig?.enabled;
                      // Only make cells with non-zero/non-null values clickable
                      const isClickable =
                        isDrilldownEnabled &&
                        cellValue != null &&
                        cellValue !== 0 &&
                        cellValue !== "0";

                      return (
                        <td
                          key={`week-${weekNum}`}
                          className={cn(
                            "p-2 align-middle border-l border-gray-300  text-center",
                            isClickable &&
                              "cursor-pointer hover:opacity-80 transition-opacity",
                          )}
                          style={{
                            backgroundColor:
                              statusValue === "RED"
                                ? "#F5BEBE"
                                : statusValue === "ORANGE"
                                  ? "#FFCFB3"
                                  : statusValue === "BELOW CUSTOMER RECOMMENDATION"
                                    ? "#FFEEB5"
                                    : statusValue === "OKAY"
                                      ? "#B7EAD9"
                                      : undefined,
                          }}
                          onClick={(e) => {
                            if (isClickable) {
                              e.stopPropagation();
                              handleCellClick(
                                row,
                                `week-${weekNum}`,
                                cellValue,
                                weekNum,
                              );
                            }
                          }}
                        >
                          <CellTooltip
                            message={
                              isClickable
                                ? "Click to view drilldown view"
                                : undefined
                            }
                            show={isClickable}
                          >
                            {statusValue ? null : measureValue != null ? (
                              // Show measure value if no status
                              <span className="text-gray-700 font-medium text-xs">
                                {formatNumber(measureValue, 0)}
                              </span>
                            ) : (
                              <span className="text-gray-400 text-xs">0</span>
                            )}
                          </CellTooltip>
                        </td>
                      );
                    })}
                  </tr>

                  {/* Expanded content rows */}
                  {(() => {
                    const rowKey = getRowCacheKey(row, index);
                    return (
                      expandedRows.has(rowKey) && (
                        <>
                          {loadingExpandedRows.has(rowKey) ||
                          row.isLoadingExpanded ? (
                            // Show skeleton loader while loading - multiple rows for different dimensions
                            <>
                              {[...Array(8)].map((_, skelIndex) => (
                                <tr
                                  key={`skeleton-row-${skelIndex}`}
                                  className={cn(
                                    "h-10",
                                    skelIndex % 2 === 0
                                      ? "bg-gray-50"
                                      : "bg-white",
                                  )}
                                >
                                  {config.mainColumns.map(
                                    (column, colIndex) => (
                                      <td
                                        key={column.key}
                                        className={cn(
                                          "p-2 align-middle sticky z-10 bg-inherit transition-[width,min-width,max-width] duration-200",
                                          column.align === "center" &&
                                            "text-center",
                                          column.align === "right" &&
                                            "text-right",
                                          column.align === "left" &&
                                            "text-left",
                                          mainColumnsCollapsibleEnabled &&
                                            mainColumnsCollapsed &&
                                            column.key !== "sku" &&
                                            "overflow-hidden border-0 p-0",
                                        )}
                                        style={{
                                          textAlign: column.align || "left",
                                          width:
                                            mainColumnsCollapsibleEnabled &&
                                            mainColumnsCollapsed &&
                                            column.key !== "sku"
                                              ? 0
                                              : column.width || "auto",
                                          minWidth:
                                            mainColumnsCollapsibleEnabled &&
                                            mainColumnsCollapsed &&
                                            column.key !== "sku"
                                              ? 0
                                              : column.width || "150px",
                                          maxWidth:
                                            mainColumnsCollapsibleEnabled &&
                                            mainColumnsCollapsed &&
                                            column.key !== "sku"
                                              ? 0
                                              : undefined,
                                          left:
                                            mainColumnsCollapsibleEnabled &&
                                            mainColumnsCollapsed
                                              ? column.key === "sku" ? 0 : undefined
                                              : config.mainColumns
                                                  .slice(0, colIndex)
                                                  .reduce(
                                                    (acc, col) =>
                                                      acc +
                                                      parseInt(
                                                        col.width?.replace(
                                                          "px",
                                                          "",
                                                        ) || "150",
                                                    ),
                                                  0,
                                                  ),
                                        }}
                                      >
                                        <div className="flex items-center gap-2">
                                          {column.key ===
                                          config.mainColumns[0]?.key ? (
                                            <div className="flex items-center gap-2 pl-8 min-w-0">
                                              <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-24"></div>
                                            </div>
                                          ) : (
                                            <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-16"></div>
                                          )}
                                        </div>
                                      </td>
                                    ),
                                  )}
                                  {mainColumnsCollapsibleEnabled && (
                                    <td
                                      className="sticky z-10 bg-inherit border-l border-gray-200 p-0 w-0"
                                      style={{
                                        left: mainColumnsToggleLeft,
                                        width: MAIN_COLUMNS_TOGGLE_WIDTH,
                                        minWidth: MAIN_COLUMNS_TOGGLE_WIDTH,
                                      }}
                                    />
                                  )}
                                  {/* Skeleton for week columns */}
                                  {allWeekNumbers.map((weekNum) => (
                                    <td
                                      key={`skeleton-week-${weekNum}`}
                                      className="p-2 align-middle bg-inherit border-l border-gray-200 text-center"
                                    >
                                      <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-12 mx-auto"></div>
                                    </td>
                                  ))}
                                </tr>
                              ))}
                            </>
                          ) : row.expandedData &&
                            row.expandedData.length > 0 ? (
                            // Show dynamic dimension rows with week columns based on the query data
                            (() => {
                              // Extract unique week numbers from the expanded data
                              const weekNumbers = new Set<string>();
                              row.expandedData.forEach((expandedRow: any) => {
                                const weekKey =
                                  expandedRow["WEEKWISE_CAL.wm_yr_wk_nbr"] ||
                                  expandedRow["wm_yr_wk_nbr"];
                                if (weekKey) {
                                  weekNumbers.add(weekKey);
                                }
                              });

                              // Sort week numbers
                              const sortedWeeks =
                                Array.from(weekNumbers).sort();

                              // Extract unique dimensions from the expanded data
                              const dimensions = new Set<string>();
                              const dimensionMap = new Map<string, string>(); // Map normalized key to actual key

                              row.expandedData.forEach((expandedRow: any) => {
                                Object.keys(expandedRow).forEach((key) => {
                                  // Exclude non-dimension fields and status (moved to parent row)
                                  const isExcluded =
                                    [
                                      "wm_item_nbr",
                                      "wm_yr_wk_nbr",
                                      "vendor_id",
                                      "WEEKWISE_CAL.wm_item_nbr",
                                      "WEEKWISE_CAL.wm_yr_wk_nbr",
                                      "WEEKWISE_CAL.vendor_id",
                                      "WEEKWISE_CAL.wos_status", // Exclude status from detailed view
                                      "wos_status", // Exclude status from detailed view
                                    ].includes(key) ||
                                    key.includes("wm_yr_wk_nbr") ||
                                    key.includes("wos_status") || // Exclude any wos_status variation
                                    /^\d{6}$/.test(key) ||
                                    /^20\d{4}$/.test(key);

                                  if (!isExcluded) {
                                    // Normalize key by removing WEEKWISE_CAL prefix for deduplication
                                    const normalizedKey = key.replace(
                                      "WEEKWISE_CAL.",
                                      "",
                                    );

                                    // Only add if we haven't seen this normalized key before
                                    // Prefer the prefixed version (WEEKWISE_CAL.xxx) for consistency
                                    if (!dimensionMap.has(normalizedKey)) {
                                      dimensionMap.set(
                                        normalizedKey,
                                        key.startsWith("WEEKWISE_CAL.")
                                          ? key
                                          : `WEEKWISE_CAL.${key}`,
                                      );
                                    }
                                  }
                                });
                              });

                              // Use the deduplicated dimensions
                              dimensionMap.forEach((value) =>
                                dimensions.add(value),
                              );

                              // Create dimension configs with label mapping
                              const labelMap: Record<string, string> = {
                                "WEEKWISE_CAL.forecast": "Forecast",
                                "WEEKWISE_CAL.open_order_quantity":
                                  "Open Orders",
                                "WEEKWISE_CAL.whi_quantity": "WHI Quantity",
                                "WEEKWISE_CAL.weekly_receipts":
                                  "Weekly Receipts",
                                "WEEKWISE_CAL.on_water_receipts":
                                  "On Water Receipts",
                                "WEEKWISE_CAL.on_hold_quantity":
                                  "On Hold Quantity",
                                "WEEKWISE_CAL.total_container_on_water_receipts":
                                  "Container On Water",
                                "WEEKWISE_CAL.total_container_weekly_receipts":
                                  "Container Weekly",
                                "WEEKWISE_CAL.incoming_recommendation":
                                  "Incoming Recommendation",
                                "WEEKWISE_CAL.total_container_incoming_recommendation":
                                  "Container Incoming Recommendation",
                                "WEEKWISE_CAL.total_container_weekly_receipts_measure":
                                  "Total Container (Recommendation)",
                                "WEEKWISE_CAL.total_container_on_water_receipts_measure":
                                  "Total Container (On Water)",
                                "WEEKWISE_CAL.net_quantity": "Net Quantity",
                                "WEEKWISE_CAL.wos": "WOS",
                                "WEEKWISE_CAL.wos_status": "Status",
                                forecast: "Forecast",
                                open_order_quantity: "Open Orders",
                                whi_quantity: "WHI Quantity",
                                weekly_receipts: "Weekly Receipts",
                                on_water_receipts: "On Water Receipts",
                                on_hold_quantity: "On Hold Quantity",
                                total_container_on_water_receipts:
                                  "Container On Water",
                                total_container_weekly_receipts:
                                  "Container Weekly",
                                incoming_recommendation:
                                  "Incoming Recommendation",
                                total_container_incoming_recommendation:
                                  "Container Incoming Recommendation",
                                total_container_weekly_receipts_measure:
                                  "Total Container (Recommendation)",
                                total_container_on_water_receipts_measure:
                                  "Total Container (On Water)",
                                net_quantity: "Net Quantity",
                                wos: "WOS",
                                wos_status: "Status",
                              };

                              const dimensionConfigs = Array.from(
                                dimensions,
                              ).map((dimKey) => ({
                                key: dimKey,
                                label:
                                  labelMap[dimKey] ||
                                  dimKey
                                    .replace(/_/g, " ")
                                    .replace(/\b\w/g, (l) => l.toUpperCase()),
                                type: dimKey.includes("wos_status")
                                  ? "status"
                                  : "number",
                              }));

                              // Create a map for quick lookup: weekNumber -> data object
                              const weekDataMap = new Map<string, any>();
                              row.expandedData.forEach((expandedRow: any) => {
                                const weekKey =
                                  expandedRow["WEEKWISE_CAL.wm_yr_wk_nbr"] ||
                                  expandedRow["wm_yr_wk_nbr"];
                                if (weekKey) {
                                  weekDataMap.set(weekKey, expandedRow);
                                }
                              });

                              // Render dimension rows with week data
                              return dimensionConfigs.map(
                                (dimension, dimIndex) => (
                                  <tr
                                    key={`${index}-${dimension.key}`}
                                    className={cn(
                                      "h-10",
                                      dimIndex % 2 === 0
                                        ? "bg-gray-50"
                                        : "bg-white",
                                    )}
                                  >
                                    {/* First column: dimension label with indentation */}
                                    <td
                                      className={cn(
                                        "flex items-center gap-1 p-2 pl-8 align-middle text-xs text-gray-600 font-medium sticky z-10 bg-inherit transition-[width,min-width,max-width] duration-200",
                                        mainColumnsCollapsibleEnabled &&
                                          mainColumnsCollapsed &&
                                          "overflow-hidden border-0 p-0",
                                      )}
                                      style={{
                                        left:
                                          mainColumnsCollapsibleEnabled &&
                                          mainColumnsCollapsed
                                            ? undefined
                                            : 0,
                                        width:
                                          mainColumnsCollapsibleEnabled &&
                                          mainColumnsCollapsed
                                            ? 0
                                            : undefined,
                                        minWidth:
                                          mainColumnsCollapsibleEnabled &&
                                          mainColumnsCollapsed
                                            ? 0
                                            : undefined,
                                        maxWidth:
                                          mainColumnsCollapsibleEnabled &&
                                          mainColumnsCollapsed
                                            ? 0
                                            : undefined,
                                      }}
                                    >
                                      {dimension.label}
                                      {dimension.label.includes("Weekly Receipts") && <Edit className="w-3 h-3" />}
                                    </td>

                                    {/* Empty cells for remaining main columns */}
                                    {config.mainColumns
                                      .slice(1)
                                      .map((column, idx) => (
                                        <td
                                          key={column.key}
                                          className={cn(
                                            "p-2 align-middle sticky z-10 bg-inherit transition-[width,min-width,max-width] duration-200",
                                            mainColumnsCollapsibleEnabled &&
                                              mainColumnsCollapsed &&
                                              column.key !== "sku" &&
                                              "overflow-hidden border-0 p-0",
                                          )}
                                          style={{
                                            left:
                                              mainColumnsCollapsibleEnabled &&
                                              mainColumnsCollapsed
                                                ? column.key === "sku" ? 0 : undefined
                                                : config.mainColumns
                                                    .slice(0, idx + 1)
                                                    .reduce(
                                                      (acc, col) =>
                                                        acc +
                                                        parseInt(
                                                          col.width?.replace(
                                                            "px",
                                                            "",
                                                          ) || "150",
                                                        ),
                                                      0,
                                                    ),
                                            width:
                                              mainColumnsCollapsibleEnabled &&
                                              mainColumnsCollapsed &&
                                              column.key !== "sku"
                                                ? 0
                                                : undefined,
                                            minWidth:
                                              mainColumnsCollapsibleEnabled &&
                                              mainColumnsCollapsed &&
                                              column.key !== "sku"
                                                ? 0
                                                : undefined,
                                            maxWidth:
                                              mainColumnsCollapsibleEnabled &&
                                              mainColumnsCollapsed &&
                                              column.key !== "sku"
                                                ? 0
                                                : undefined,
                                          }}
                                        ></td>
                                      ))}

                                    {mainColumnsCollapsibleEnabled && (
                                      <td
                                        className="sticky z-10 bg-inherit border-l border-gray-200 p-0 w-0"
                                        style={{
                                          left: mainColumnsToggleLeft,
                                          width: MAIN_COLUMNS_TOGGLE_WIDTH,
                                          minWidth: MAIN_COLUMNS_TOGGLE_WIDTH,
                                        }}
                                      />
                                    )}

                                    {/* Week value columns */}
                                    {allWeekNumbers.map(
                                      (weekNum, weekIndex) => {
                                        const weekData =
                                          weekDataMap.get(weekNum);
                                        const value = weekData?.[dimension.key];
                                        const isWeeklyReceipts =
                                          dimension.key ===
                                            "WEEKWISE_CAL.weekly_receipts" ||
                                          dimension.key === "weekly_receipts";

                                        return (
                                          <td
                                            key={weekNum}
                                            className="p-2 align-middle text-center text-xs border-l border-gray-200"
                                            style={{
                                              backgroundColor:
                                                dimension.type === "status"
                                                  ? value === "RED"
                                                    ? "#F5BEBE"
                                                    : value === "ORANGE"
                                                      ? "#FFCFB3"
                                                      : value === "BELOW CUSTOMER RECOMMENDATION"
                                                        ? "#FFEEB5"
                                                        : value === "OKAY"
                                                          ? "#B7EAD9"
                                                          : undefined
                                                  : undefined,
                                            }}
                                          >
                                            {dimension.type === "status" ? null : isWeeklyReceipts ? (
                                              <EditableWeeklyReceiptsCell
                                                value={value || 0}
                                                weekData={weekData}
                                                weekNumber={weekNum}
                                                weekIndex={weekIndex}
                                                allWeekNumbers={allWeekNumbers}
                                                weekDataMap={weekDataMap}
                                                row={row}
                                                rowIndex={index}
                                                onValueChange={(
                                                  newWeeklyReceipts: number,
                                                ) => {
                                                  handleWeeklyReceiptsChange(
                                                    row,
                                                    index,
                                                    weekNum,
                                                    weekIndex,
                                                    newWeeklyReceipts,
                                                    allWeekNumbers,
                                                    weekDataMap,
                                                  );
                                                }}
                                              />
                                            ) : value != null ? (
                                              <span className="text-gray-700 font-medium">
                                                {formatNumber(value, 2)}
                                              </span>
                                            ) : (
                                              <span className="text-gray-400">
                                                0
                                              </span>
                                            )}
                                          </td>
                                        );
                                      },
                                    )}
                                  </tr>
                                ),
                              );
                            })()
                          ) : (
                            // Show "No data available" when no expanded data
                            <tr className="bg-muted/20 h-12">
                              <td
                                colSpan={
                                  config.mainColumns.length +
                                  toggleColumnCount +
                                  allWeekNumbers.length
                                }
                                className="p-3 align-middle bg-muted/20 text-center text-muted-foreground"
                              >
                                <div className="flex items-center justify-center h-full">
                                  <span className="text-sm">
                                    No detailed data available
                                  </span>
                                </div>
                              </td>
                            </tr>
                          )}
                        </>
                      )
                    );
                  })()}
                </React.Fragment>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination footer */}
      {config.pagination?.enabled && totalItems > 0 && (
        <div className="flex items-center justify-between px-4 py-2 border-t border-border bg-background-second">
          <div className="text-sm text-muted-foreground">
            {(() => {
              const start = (currentPage - 1) * pageSize + 1;
              const end = Math.min(currentPage * pageSize, totalItems);
              return `Showing ${start}-${end} of ${totalItems}`;
            })()}
          </div>
          <div className="flex items-center gap-3">
            {Array.isArray(config.pagination.pageSizeOptions) && (
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">
                  Rows per page
                </span>
                <select
                  className="h-8 px-2 border border-border bg-background rounded text-sm"
                  value={pageSize}
                  onChange={(e) => {
                    const newSize = Number(e.target.value) || 10;
                    setPageSize(newSize);
                    setCurrentPage(1);
                  }}
                >
                  {config.pagination.pageSizeOptions.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div className="flex items-center gap-2">
              <button
                className="h-8 px-3 border border-border rounded bg-background text-sm disabled:opacity-50"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage <= 1}
              >
                Prev
              </button>
              <span className="text-sm text-muted-foreground">
                {currentPage} / {totalPages}
              </span>
              <button
                className="h-8 px-3 border border-border rounded bg-background text-sm disabled:opacity-50"
                onClick={() =>
                  setCurrentPage((p) => Math.min(totalPages, p + 1))
                }
                disabled={currentPage >= totalPages}
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ForecastingTable;
