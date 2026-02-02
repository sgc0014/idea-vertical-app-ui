import { Button } from "@workspace/ui/components/button";
import {
  executeCubeQuery,
  type CubeQuery,
} from "@workspace/ui/lib/api/cubeApi";
import {
  convertToCSV,
  copyToClipboard,
  downloadFile,
} from "@workspace/ui/lib/csv-utils";
import * as XLSX from "xlsx";
import { getIconComponent } from "@workspace/ui/lib/icon-mapper";
import { isNumber } from "@workspace/ui/lib/string";
import { cn, formatDateTime, roundToTwo } from "@workspace/ui/lib/utils";
import "@workspace/ui/styles/scrollbar.module.css";
import {
  Check,
  Copy,
  Download,
  Loader2,
  ChevronDown,
  FileText,
  FileSpreadsheet,
} from "lucide-react";
import React, { useMemo, useState } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu";
import { ColumnFilter } from "./column-filter";
import ExpandableCell from "./expandable-cell";
import SuggestPODialog from "./suggest-po-dialog";
import { InfoIcon } from "@workspace/ui/components/dashboard/info-icon";
import { useTranslation } from "react-i18next";

// Types for nested table support
export interface NestedTableData {
  // Primary row data (spans across all sub-rows)
  primaryData: Record<string, any>;
  // Subtable data (array of rows for nested content)
  subtableData: Array<Record<string, any>>;
  // Configuration for the subtable
  subtableConfig?: {
    columns: DataTableColumn[];
    title?: string;
    showHeader?: boolean;
    expandable?: boolean;
    defaultExpanded?: boolean;
  };
}

// Types for data table
export interface DataTableColumn {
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
    | "nested"; // New type for nested tables
  sortable?: boolean;
  filterable?: boolean;
  multiSelect?: boolean; // Enable multi-select for filters
  width?: string;
  align?: "left" | "center" | "right";
  render?: (value: any, row: any, index: number) => React.ReactNode;
  // Nested table configuration
  nestedConfig?: {
    // Columns for the nested subtable
    subtableColumns: DataTableColumn[];
    // Key to access nested data from row
    dataKey: string;
    // Whether to show nested table header
    showSubtableHeader?: boolean;
    // Whether nested content is expandable
    expandable?: boolean;
    // Default expanded state
    defaultExpanded?: boolean;
    // Custom renderer for nested content
    renderNested?: (data: any, row: any, index: number) => React.ReactNode;
  };
  // Expandable cell configuration
  expandable?: boolean;
  maxLength?: number;
  expandButtonSize?: "sm" | "md" | "lg";
  icon?: {
    name: string; // key from icon-mapper
    color?: string;
    size?: number;
    position?: "left" | "right";
  };
  colorMapping?: {
    [key: string]: string;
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
}

export interface DataTableConfig {
  title?: string;
  subtitle?: string;
  infoTag?: string; // ID to scroll to in documentation panel
  titleIcon?: {
    name: string; // key from icon-mapper
    color?: string;
    size?: number;
  };
  columns: DataTableColumn[];
  data: any[];
  sortable?: boolean;
  filterable?: boolean;
  actions?: {
    enabled: boolean;
    title?: string;
    width?: string;
    buttons: Array<{
      key: string;
      label: string;
      icon?: string; // key from icon-mapper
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
      onClick?: (row: any, index: number) => void; // Made optional since suggestPO type doesn't need it
    }>;
  };
  pagination?: {
    enabled: boolean;
    pageSize: number;
    pageSizeOptions: number[];
  };
  loading?: boolean;
  error?: string | null;
  emptyMessage?: string;
  className?: string;
  style?: React.CSSProperties;
  onRowClick?: (row: any, index: number) => void;
  onSort?: (column: string, direction: "asc" | "desc") => void;
  onFilter?: (filters: any) => void;
  onLoadMoreFilterOptions?: (
    columnKey: string,
    page: number,
    limit: number,
    searchTerm?: string
  ) => Promise<{
    options: Array<{ label: string; value: string | number }>;
    hasMore: boolean;
    total?: number;
  }>;
  columnFilters?: Record<
    string,
    string | number | Array<string | number> | [string, string] | null
  >;
  onColumnFilterChange?: (
    filters: Record<
      string,
      string | number | Array<string | number> | [string, string] | null
    >
  ) => void;
  onQueryFilterChange?: (
    queryFilters: Array<{
      dimension: string;
      operator: string;
      values: string[];
    }>
  ) => void;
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
  // Cube query configurations
  cubeQueryConfigs?: CubeQuery[];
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
  pdfExportConfig?: {
    enabled: boolean;
    buttonText?: string;
  };
  globalTimePeriod?: string;
  lifecycleFilters?: Record<string, string>;
}

// Export Button Component
const ExportButton: React.FC<{
  config: NonNullable<DataTableConfig["exportConfig"]>;
  data: any[];
  columns: DataTableColumn[];
}> = ({ config, data, columns }) => {
  const [isLoading, setIsLoading] = useState(false);

  const handleExport = async () => {
    if (!config.apiEndpoint) {
      // Fallback to client-side export if no API endpoint
      const csvContent = convertToCSV(data, columns, true);
      const filename = `${config.filename || "export"}.${config.fileFormat || "csv"}`;
      const contentType =
        config.fileFormat === "csv" ? "text/csv" : "application/octet-stream";
      downloadFile(csvContent, filename, contentType);
      return;
    }

    setIsLoading(true);
    try {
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
    } catch (error) {
      console.error("Export failed:", error);
      // Fallback to client-side export
      const csvContent = convertToCSV(data, columns, true);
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

// PDF Export Button Component (Internal)
const PDFExportButtonInternal: React.FC<{
  config: NonNullable<DataTableConfig["pdfExportConfig"]>;
  cubeQueryConfigs: CubeQuery[];
  dataTableConfig: DataTableConfig;
  data: any[];
  title?: string;
  globalTimePeriod?: string;
  lifecycleFilters?: Record<string, string>;
  isTableLoading?: boolean;
  dataSources: any[];
}> = ({
  config,
  cubeQueryConfigs,
  dataTableConfig,
  data,
  title,
  globalTimePeriod,
  lifecycleFilters,
  isTableLoading,
  dataSources,
}) => {
  const [isLoading, setIsLoading] = useState(false);

  const handlePDFExport = async () => {
    setIsLoading(true);
    try {
      await exportTableToPDF({
        cubeQueryConfigs,
        dataTableConfig,
        data,
        title,
        globalTimePeriod,
        lifecycleFilters,
        dataSources,
      });
    } catch (error) {
      console.error("PDF export failed:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCSVExport = async () => {
    setIsLoading(true);
    try {
      await exportTableToCSV({
        cubeQueryConfigs,
        dataTableConfig,
        data,
        title,
        globalTimePeriod,
        lifecycleFilters,
        dataSources,
      });
    } catch (error) {
      console.error("CSV export failed:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleXLSExport = async () => {
    setIsLoading(true);
    try {
      await exportTableToXLS({
        cubeQueryConfigs,
        dataTableConfig,
        data,
        title,
        globalTimePeriod,
        lifecycleFilters,
        dataSources,
      });
    } catch (error) {
      console.error("XLS export failed:", error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          disabled={isLoading || isTableLoading}
          variant={"outline"}
          className="gap-2"
        >
          {isLoading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Download className="w-4 h-4" />
          )}
          {config.buttonText || "Export"}
          <ChevronDown className="w-4 h-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem
          onClick={handlePDFExport}
          disabled={isLoading || isTableLoading}
        >
          <FileText className="w-4 h-4 mr-2" />
          Export as PDF
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={handleCSVExport}
          disabled={isLoading || isTableLoading}
        >
          <Download className="w-4 h-4 mr-2" />
          Export as CSV
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={handleXLSExport}
          disabled={isLoading || isTableLoading}
        >
          <FileSpreadsheet className="w-4 h-4 mr-2" />
          Export as XLS
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

// PDF Export Utility Function
export const exportTableToPDF = async (config: {
  cubeQueryConfigs: CubeQuery[];
  dataTableConfig: DataTableConfig;
  dataSources: any[];
  data: any[];
  title?: string;
  globalTimePeriod?: string;
  lifecycleFilters?: Record<string, string>;
}): Promise<void> => {
  try {
    const { cubeQueryConfigs, dataTableConfig, title, dataSources } = config;

    if (!dataTableConfig || !Array.isArray(dataSources)) return;

    // Helper function to format date values
    const formatDateValue = (value: any): string => {
      if (!value) return "";
      // Check if value looks like a date (ISO string or timestamp)
      if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}/.test(value)) {
        try {
          return formatDateTime(value);
        } catch {
          return String(value);
        }
      }
      if (typeof value === "number" && value > 946684800000) {
        // Check if it's a timestamp (after year 2000)
        try {
          return formatDateTime(value);
        } catch {
          return String(value);
        }
      }
      return String(value);
    };

    // Build the cube query and paginate to fetch all rows
    const pageSize = 5000;
    let page = 0;
    let allRows: any[] = [];
    // Protect against exporting without any columns
    if (
      cubeQueryConfigs &&
      cubeQueryConfigs.length > 0 &&
      cubeQueryConfigs[0]?.dimensions.length === 0 &&
      cubeQueryConfigs[0]?.measures.length === 0
    )
      return;

    const finalQuery = cubeQueryConfigs.find(
      (query) => !query.dataElement || query.dataElement === "tableData"
    )
      ? cubeQueryConfigs.find(
          (query) => !query.dataElement || query.dataElement === "tableData"
        )
      : cubeQueryConfigs[0];
    // Fetch in pages
    const maxRows = 200000;
    while (true) {
      const query: CubeQuery = {
        measures: finalQuery?.measures || [],
        dimensions: finalQuery?.dimensions || [],
        segments: [],
        filters: finalQuery?.filters || [],
        timeDimensions: finalQuery?.timeDimensions || [],
        order: finalQuery?.order || {},
        limit: pageSize,
        offset: page * pageSize,
      } as any;

      const response = await executeCubeQuery(query);
      const rows = response?.data || [];
      allRows = allRows.concat(rows);
      if (rows.length < pageSize || allRows.length >= maxRows) break;
      page += 1;
    }

    // Transform rows to table rows using dataTableConfig.columns keys
    const columns: any[] = dataTableConfig.columns || [];
    const tableRows = allRows.map((row: any) => {
      const out: Record<string, any> = {};
      columns.forEach((col: any) => {
        const key: string = col.key;
        const cubeKey = Object.keys(row).find(
          (k) => k.endsWith(`.${key}`) || k === key
        );
        const value = cubeKey ? row[cubeKey] : "";
        out[key] = formatDateValue(value);
      });
      return out;
    });

    // Create printable HTML and invoke print dialog
    const w = window.open("", "_blank");
    if (!w) return;
    const exportTitle = title || "Export";
    const styles = `
      <style>
        body { font-family: Arial, sans-serif; padding: 24px; }
        h1 { font-size: 18px; margin: 0 0 12px; }
        .meta { color: #666; font-size: 12px; margin-bottom: 16px; }
        table { width: 100%; border-collapse: collapse; font-size: 12px; }
        th, td { border: 1px solid #ddd; padding: 6px 8px; text-align: left; }
        th { background: #f5f5f5; }
        @media print { @page { size: landscape; margin: 12mm; } }
      </style>`;

    const headerCells = columns
      .map((c: any) => `<th>${(c.title || c.label || c.key) as string}</th>`)
      .join("");
    const bodyRows = tableRows
      .map(
        (r) =>
          `<tr>${columns
            .map((c: any) => `<td>${(r[c.key] ?? "").toString()}</td>`)
            .join("")}</tr>`
      )
      .join("");

    const now = new Date().toLocaleString();
    const safeTitle = `${exportTitle}`
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
    const printScript = `
      <script>
        (function() {
          function closeWindow() {
            try { window.close(); } catch (e) {}
          }
          function initiatePrint() {
            try { window.print(); } catch (e) {}
          }
          window.addEventListener('afterprint', closeWindow);
          setTimeout(closeWindow, 4000);
          setTimeout(initiatePrint, 300);
        })();
      </script>
    `;
    w.document.write(
      `<!doctype html><html><head><meta charset=\"utf-8\"/><title>${safeTitle}</title>${styles}</head><body>`
    );
    w.document.write(`<h1>${safeTitle}</h1>`);
    w.document.write(`<div class=\"meta\">Exported on ${now}</div>`);
    w.document.write(
      `<table><thead><tr>${headerCells}</tr></thead><tbody>${bodyRows}</tbody></table>`
    );
    w.document.write(printScript);
    w.document.write(`</body></html>`);
    w.document.close();
    w.focus();
  } catch (err) {
    console.error("PDF export failed:", err);
  }
};

// CSV Export Utility Function
export const exportTableToCSV = async (config: {
  cubeQueryConfigs: CubeQuery[];
  dataTableConfig: DataTableConfig;
  dataSources: any[];
  data: any[];
  title?: string;
  globalTimePeriod?: string;
  lifecycleFilters?: Record<string, string>;
}): Promise<void> => {
  try {
    const { cubeQueryConfigs, dataTableConfig, title } = config;

    if (!dataTableConfig) return;

    // Helper function to format date values
    const formatDateValue = (value: any): string => {
      if (!value) return "";
      // Check if value looks like a date (ISO string or timestamp)
      if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}/.test(value)) {
        try {
          return formatDateTime(value);
        } catch {
          return String(value);
        }
      }
      if (typeof value === "number" && value > 946684800000) {
        // Check if it's a timestamp (after year 2000)
        try {
          return formatDateTime(value);
        } catch {
          return String(value);
        }
      }
      return String(value);
    };

    // Build the cube query and paginate to fetch all rows
    const pageSize = 5000;
    let page = 0;
    let allRows: any[] = [];

    // Protect against exporting without any columns
    if (
      cubeQueryConfigs &&
      cubeQueryConfigs.length > 0 &&
      cubeQueryConfigs[0]?.dimensions.length === 0 &&
      cubeQueryConfigs[0]?.measures.length === 0
    )
      return;

    const finalQuery = cubeQueryConfigs.find(
      (query) => !query.dataElement || query.dataElement === "tableData"
    )
      ? cubeQueryConfigs.find(
          (query) => !query.dataElement || query.dataElement === "tableData"
        )
      : cubeQueryConfigs[0];

    // Fetch in pages
    const maxRows = 200000;
    while (true) {
      const query: CubeQuery = {
        measures: finalQuery?.measures || [],
        dimensions: finalQuery?.dimensions || [],
        segments: [],
        filters: finalQuery?.filters || [],
        timeDimensions: finalQuery?.timeDimensions || [],
        order: finalQuery?.order || {},
        limit: pageSize,
        offset: page * pageSize,
      } as any;

      const response = await executeCubeQuery(query);
      const rows = response?.data || [];
      allRows = allRows.concat(rows);
      if (rows.length < pageSize || allRows.length >= maxRows) break;
      page += 1;
    }

    // Transform rows to table rows using dataTableConfig.columns keys
    const columns: any[] = dataTableConfig.columns || [];
    const tableRows = allRows.map((row: any) => {
      const out: Record<string, any> = {};
      columns.forEach((col: any) => {
        const key: string = col.key;
        const cubeKey = Object.keys(row).find(
          (k) => k.endsWith(`.${key}`) || k === key
        );
        const value = cubeKey ? row[cubeKey] : "";
        out[key] = formatDateValue(value);
      });
      return out;
    });

    // Convert to CSV using the existing utility
    const csvContent = convertToCSV(tableRows, columns, true);

    // Generate filename
    const exportTitle = title || "Export";
    const sanitizedTitle = exportTitle
      .replace(/[^a-z0-9]/gi, "_")
      .toLowerCase();
    const filename = `${sanitizedTitle}_${new Date().toISOString().split("T")[0]}.csv`;

    // Download the CSV file
    downloadFile(csvContent, filename, "text/csv");
  } catch (err) {
    console.error("CSV export failed:", err);
    throw err;
  }
};

// XLS Export Utility Function
export const exportTableToXLS = async (config: {
  cubeQueryConfigs: CubeQuery[];
  dataTableConfig: DataTableConfig;
  dataSources: any[];
  data: any[];
  title?: string;
  globalTimePeriod?: string;
  lifecycleFilters?: Record<string, string>;
}): Promise<void> => {
  try {
    const { cubeQueryConfigs, dataTableConfig, title } = config;

    if (!dataTableConfig) return;

    // Helper function to format date values
    const formatDateValue = (value: any): string => {
      if (!value) return "";
      // Check if value looks like a date (ISO string or timestamp)
      if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}/.test(value)) {
        try {
          return formatDateTime(value);
        } catch {
          return String(value);
        }
      }
      if (typeof value === "number" && value > 946684800000) {
        // Check if it's a timestamp (after year 2000)
        try {
          return formatDateTime(value);
        } catch {
          return String(value);
        }
      }
      return String(value);
    };

    // Build the cube query and paginate to fetch all rows
    const pageSize = 5000;
    let page = 0;
    let allRows: any[] = [];

    // Protect against exporting without any columns
    if (
      cubeQueryConfigs &&
      cubeQueryConfigs.length > 0 &&
      cubeQueryConfigs[0]?.dimensions.length === 0 &&
      cubeQueryConfigs[0]?.measures.length === 0
    )
      return;

    const finalQuery = cubeQueryConfigs.find(
      (query) => !query.dataElement || query.dataElement === "tableData"
    )
      ? cubeQueryConfigs.find(
          (query) => !query.dataElement || query.dataElement === "tableData"
        )
      : cubeQueryConfigs[0];

    // Fetch in pages
    const maxRows = 200000;
    while (true) {
      const query: CubeQuery = {
        measures: finalQuery?.measures || [],
        dimensions: finalQuery?.dimensions || [],
        segments: [],
        filters: finalQuery?.filters || [],
        timeDimensions: finalQuery?.timeDimensions || [],
        order: finalQuery?.order || {},
        limit: pageSize,
        offset: page * pageSize,
      } as any;

      const response = await executeCubeQuery(query);
      const rows = response?.data || [];
      allRows = allRows.concat(rows);
      if (rows.length < pageSize || allRows.length >= maxRows) break;
      page += 1;
    }

    // Transform rows to table rows using dataTableConfig.columns keys
    const columns: any[] = dataTableConfig.columns || [];
    const tableRows = allRows.map((row: any) => {
      const out: Record<string, any> = {};
      columns.forEach((col: any) => {
        const key: string = col.key;
        const cubeKey = Object.keys(row).find(
          (k) => k.endsWith(`.${key}`) || k === key
        );
        const value = cubeKey ? row[cubeKey] : "";
        out[key] = formatDateValue(value);
      });
      return out;
    });

    // Create worksheet data with headers
    const worksheetData = [
      // Header row
      columns.map((col) => col.title || col.key),
      // Data rows
      ...tableRows.map((row) =>
        columns.map((col) => {
          const value = row[col.key];
          // Try to convert numbers
          if (
            typeof value === "string" &&
            !isNaN(Number(value)) &&
            value.trim() !== ""
          ) {
            const numValue = Number(value);
            if (!isNaN(numValue)) {
              return numValue;
            }
          }
          return value || "";
        })
      ),
    ];

    // Create workbook and worksheet
    const worksheet = XLSX.utils.aoa_to_sheet(worksheetData);

    // Set column widths
    const columnWidths = columns.map((col) => ({
      wch: Math.max(col.title?.length || col.key.length || 10, 15),
    }));
    worksheet["!cols"] = columnWidths;

    // Create workbook
    const workbook = XLSX.utils.book_new();
    const sheetName = title || "Export";
    XLSX.utils.book_append_sheet(
      workbook,
      worksheet,
      sheetName.substring(0, 31)
    ); // Excel sheet names max 31 chars

    // Generate filename
    const exportTitle = title || "Export";
    const sanitizedTitle = exportTitle
      .replace(/[^a-z0-9]/gi, "_")
      .toLowerCase();
    const filename = `${sanitizedTitle}_${new Date().toISOString().split("T")[0]}.xls`;

    // Write file
    XLSX.writeFile(workbook, filename);
  } catch (err) {
    console.error("XLS export failed:", err);
    throw err;
  }
};

// Copy Button Component
const CopyButton: React.FC<{
  config: NonNullable<DataTableConfig["copyConfig"]>;
  data: any[];
  columns: DataTableColumn[];
}> = ({ config, data, columns }) => {
  const [isCopied, setIsCopied] = useState(false);

  const handleCopy = async () => {
    const csvContent = convertToCSV(
      data,
      columns,
      config.includeHeaders !== false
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

export interface DataTableProps {
  config: DataTableConfig;
  cubeQueryConfigs: CubeQuery[];
  className?: string;
  style?: React.CSSProperties;
  dataSources: any[];
  // Server-side pagination support
  serverSidePaginationEnabled?: boolean;
  totalCount?: number;
  currentPage?: number;
  pageSize?: number;
  onPageChange?: (page: number) => void;
}

// Status badge component
const StatusBadge: React.FC<{
  value: string | number;
  config?: DataTableColumn["badgeConfig"];
  colorMapping?: DataTableColumn["colorMapping"];
}> = ({ value, config, colorMapping }) => {
  const getBadgeColor = () => {
    // Match forecasting-table status colors for specific status values
    if (!isNumber(value)) {
      const statusValue = String(value).toUpperCase();
      if (statusValue === "RED") {
        return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200";
      } else if (statusValue === "ORANGE") {
        return "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200";
      } else if (statusValue === "BELOW CUSTOMER RECOMMENDATION") {
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200";
      } else if (statusValue === "OKAY") {
        return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200";
      }
    }

    if (colorMapping && !isNumber(value)) {
      return colorMapping[value] || "bg-gray-100 text-text";
    }

    if (config && isNumber(value)) {
      const {
        positiveColor,
        negativeColor,
        neutralColor,
        threshold = 15,
      } = config;

      // For yield deviation: red for high values (>15), orange for medium (10-15) and neutral for low values (<10)
      if (Number(value) > threshold) return positiveColor;
      if (Number(value) >= 10) return negativeColor;
      return neutralColor;
    }

    return "bg-gray-100 text-text";
  };

  const getBadgeStyle = () => {
    const style = config?.badgeStyle || "pill";
    switch (style) {
      case "pill":
        return "rounded-full";
      case "rounded":
        return "rounded-md";
      case "square":
        return "rounded-none";
      default:
        return "rounded-full";
    }
  };

  const formatValue = () => {
    if (isNumber(value)) {
      const numberValue = Number(value);
      const prefix = numberValue > 0 ? "+" : "";
      const shouldShowPercentage = !!config?.showPercentage;
      const suffix = shouldShowPercentage ? "%" : "";

      // Use comma formatting for large numbers
      const formattedValue = numberValue.toLocaleString();
      return `${prefix}${formattedValue}${suffix}`;
    }
    return value;
  };

  // Always use Tailwind classes for consistent styling
  const badgeClassName = cn(
    "inline-flex items-center px-2 py-1 text-xs font-medium",
    getBadgeStyle(),
    getBadgeColor()
  );

  return <span className={badgeClassName}>{formatValue()}</span>;
};

const SortableContent: React.FC<{
  column: DataTableColumn;
  currentSort?: { column: string; direction: "asc" | "desc" };
  onSort?: (column: string, direction: "asc" | "desc") => void;
}> = ({ column, currentSort, onSort }) => {
  const { t } = useTranslation();
  const isSorted = currentSort?.column === column.key;
  const sortDirection = isSorted ? currentSort.direction : null;

  const handleSort = () => {
    if (!column.sortable || !onSort) return;

    const newDirection = isSorted && sortDirection === "asc" ? "desc" : "asc";
    onSort(column.key, newDirection);
  };
  return column.sortable ? (
    <button
      onClick={handleSort}
      disabled={!column.sortable}
      className={cn(
        "flex items-center gap-1 text-xs font-medium text-text uppercase tracking-wider",
        column.sortable && "hover:text-text cursor-pointer",
        !column.sortable && "cursor-default"
      )}
    >
      <div className="flex flex-col">
        <svg
          className={cn(
            "w-3 h-3",
            sortDirection === "asc" ? "text-blue-600" : "text-text"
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
            sortDirection === "desc" ? "text-blue-600" : "text-text"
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
      {t("Sort")}
    </button>
  ) : null;
};

// Sortable header component
const SortableHeader: React.FC<{
  column: DataTableColumn;
  currentSort?: { column: string; direction: "asc" | "desc" };
  onSort?: (column: string, direction: "asc" | "desc") => void;
}> = ({ column, currentSort, onSort }) => {
  const { t } = useTranslation();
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
        "flex items-center gap-1 text-xs font-medium text-text uppercase tracking-wider",
        column.sortable && "hover:text-text cursor-pointer",
        !column.sortable && "cursor-default"
      )}
    >
      {t(column.title)}
      {column.sortable && (
        <div className="flex flex-col">
          <svg
            className={cn(
              "w-3 h-3",
              sortDirection === "asc" ? "text-blue-600" : "text-text"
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
              sortDirection === "desc" ? "text-blue-600" : "text-text"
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

// Mobile header component
const MobileHeader: React.FC<{
  column: DataTableColumn;
  currentSort?: { column: string; direction: "asc" | "desc" };
  onSort?: (column: string, direction: "asc" | "desc") => void;
}> = ({ column }) => {
  const { t } = useTranslation();
  return (
    <button
      className={cn(
        "flex items-center gap-1 text-xs font-medium text-text uppercase tracking-wider"
      )}
    >
      {t(column.title)}
    </button>
  );
};

// Actions cell component
const ActionsCell: React.FC<{
  actions: DataTableConfig["actions"];
  row: any;
  index: number;
}> = ({ actions, row, index }) => {
  const [suggestPODialogOpen, setSuggestPODialogOpen] = useState(false);

  if (!actions?.enabled || !actions.buttons) return null;

  const evaluateCondition = (condition: any, row: any) => {
    if (!condition) return true;

    // Handle single condition (backward compatibility)
    if (condition.field && condition.operator) {
      return evaluateSingleCondition(condition, row);
    }

    // Handle multiple conditions with logical operators
    if (condition.conditions && Array.isArray(condition.conditions)) {
      const logicalOperator = condition.logicalOperator || "AND";

      if (logicalOperator === "OR") {
        return condition.conditions.some((singleCondition: any) =>
          evaluateSingleCondition(singleCondition, row)
        );
      } else {
        // Default to AND
        return condition.conditions.every((singleCondition: any) =>
          evaluateSingleCondition(singleCondition, row)
        );
      }
    }

    return true;
  };

  const evaluateSingleCondition = (singleCondition: any, row: any) => {
    const fieldValue = row[singleCondition.field];

    switch (singleCondition.operator) {
      case "equals":
        return fieldValue === singleCondition.value;
      case "notEquals":
        return fieldValue !== singleCondition.value;
      case "greaterThan":
        return fieldValue > singleCondition.value;
      case "lessThan":
        return fieldValue < singleCondition.value;
      case "contains":
        return (
          typeof fieldValue === "string" &&
          fieldValue.includes(singleCondition.value)
        );
      case "isNull":
        return (
          fieldValue === null || fieldValue === undefined || fieldValue === ""
        );
      case "isNotNull":
        return (
          fieldValue !== null && fieldValue !== undefined && fieldValue !== ""
        );
      default:
        return true;
    }
  };

  const getButtonVariantClasses = (variant: string = "default") => {
    switch (variant) {
      case "destructive":
        return "bg-red-600 text-white hover:bg-red-700";
      case "outline":
        return "border border-border bg-background hover:bg-muted";
      case "secondary":
        return "bg-muted text-muted-foreground hover:bg-muted/80";
      case "ghost":
        return "hover:bg-muted";
      case "link":
        return "text-blue-600 hover:text-blue-700 underline";
      default:
        return "bg-blue-600 text-white hover:bg-blue-700";
    }
  };

  const getButtonSizeClasses = (size: string = "default") => {
    switch (size) {
      case "sm":
        return "h-7 px-2 text-xs";
      case "lg":
        return "h-10 px-4 text-sm";
      case "icon":
        return "h-8 w-8 p-0";
      default:
        return "h-8 px-3 text-xs";
    }
  };

  const handleButtonClick = (button: any) => {
    if (button.type === "suggestPO") {
      setSuggestPODialogOpen(true);
    } else if (button.onClick) {
      button.onClick(row, index);
    }
  };

  const visibleButtons = actions.buttons.filter((button) =>
    evaluateCondition(button.condition, row)
  );

  // Always render the cell, even if no buttons are visible
  return (
    <>
      <td
        className="p-4 sticky right-0 z-40 align-middle bg-background-second [&:has([role=checkbox])]:pr-0"
        style={{
          width: actions.width || "120px",
          textAlign: "center",
        }}
      >
        <div className="flex items-center justify-center gap-1">
          {visibleButtons.map((button) => {
            const IconComponent = button.icon
              ? getIconComponent(button.icon)
              : null;

            return (
              <button
                key={button.key}
                onClick={() => handleButtonClick(button)}
                className={cn(
                  "inline-flex items-center justify-center rounded-md font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50",
                  getButtonVariantClasses(button.variant),
                  getButtonSizeClasses(button.size)
                )}
                title={button.label}
              >
                {IconComponent && <IconComponent className="w-3 h-3" />}
                {button.size !== "icon" && (
                  <span className={cn(IconComponent && "ml-1")}>
                    {button.label}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </td>

      {/* SuggestPO Dialog */}
      <SuggestPODialog
        isOpen={suggestPODialogOpen}
        onClose={() => setSuggestPODialogOpen(false)}
        rowData={row}
        onSuccess={(result) => {
          console.log("PO recommendation successful:", result);
          // You can add additional success handling here
        }}
      />
    </>
  );
};

// Cell renderer component
// Nested Table Row Component
const NestedTableRow: React.FC<{
  row: NestedTableData;
  columns: DataTableColumn[];
  index: number;
  onRowClick?: (row: any, index: number) => void;
  tableStyle?: DataTableConfig["tableStyle"];
}> = ({ row, columns, index, onRowClick, tableStyle }) => {
  const { t } = useTranslation();
  const renderNestedTable = () => {
    if (!row.subtableData.length) return null;

    return (
      <div className="bg-background">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            {row.subtableConfig?.showHeader !== false && (
              <thead>
                <tr className="bg-muted/30">
                  {row.subtableConfig?.columns.map((col) => (
                    <th
                      key={col.key}
                      className={cn(
                        "h-12 px-4 pt-3 pb-2 bg-muted/30 align-top font-medium text-muted-foreground [&:has([role=checkbox])]:pr-0",
                        col.width && `w-[${col.width}]`,
                        col.align === "center" && "text-center",
                        col.align === "right" && "text-right",
                        col.align === "left" && "text-left"
                      )}
                      style={{
                        textAlign: col.align || "left",
                        width: col.width || "auto",
                      }}
                    >
                      <div className="text-xs font-medium text-muted-foreground uppercase tracking-wider w-full">
                        {t(col.title)}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
            )}
            <tbody>
              {row.subtableData.map((subRow, subIndex) => (
                <tr
                  key={subIndex}
                  className="bg-background-second transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted"
                >
                  {row.subtableConfig?.columns.map((col) => (
                    <td
                      key={col.key}
                      className={cn(
                        "p-4 align-middle bg-background-second [&:has([role=checkbox])]:pr-0",
                        col.align === "center" && "text-center",
                        col.align === "right" && "text-right",
                        col.align === "left" && "text-left"
                      )}
                      style={{
                        textAlign: col.align || "left",
                        width: col.width || "auto",
                      }}
                    >
                      <div className="flex items-center gap-2 w-full">
                        <span className="text-sm">{t(subRow[col.key])}</span>
                      </div>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Primary row */}
      <tr
        className={cn(
          "bg-background-second transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted",
          onRowClick && "cursor-pointer"
        )}
        onClick={() => onRowClick?.(row.primaryData, index)}
      >
        {columns.map((column, colIndex) => {
          const value = row.primaryData[column.key];
          const isNestedColumn = column.type === "nested";

          return (
            <td
              key={column.key}
              className={cn(
                "p-4 align-top bg-background-second [&:has([role=checkbox])]:pr-0",
                column.align === "center" && "text-center",
                column.align === "right" && "text-right",
                column.align === "left" && "text-left"
              )}
              style={{
                textAlign: column.align || "left",
                width: column.width || "auto",
              }}
            >
              {isNestedColumn ? (
                <div className="w-full">
                  {row.subtableConfig?.title && (
                    <div className="text-sm font-semibold text-foreground mb-2">
                      {t(row.subtableConfig.title)}
                    </div>
                  )}
                  {renderNestedTable()}
                </div>
              ) : (
                <TableCell
                  column={column}
                  value={value}
                  row={row.primaryData}
                  index={index}
                />
              )}
            </td>
          );
        })}
      </tr>
    </>
  );
};

const TableCell: React.FC<{
  column: DataTableColumn;
  value: any;
  row: any;
  index: number;
}> = ({ column, value, row, index }) => {
  const { t } = useTranslation();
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
          matches = isNumberValue && value > condition.value;
          break;
        case "lessThan":
          matches = isNumberValue && value < condition.value;
          break;
        case "contains":
          matches =
            typeof value === "string" && value.includes(condition.value);
          break;
        case "startsWith":
          matches =
            typeof value === "string" && value.startsWith(condition.value);
          break;
        case "endsWith":
          matches =
            typeof value === "string" && value.endsWith(condition.value);
          break;
      }

      if (matches) {
        return condition.style;
      }
    }

    return {};
  };

  const renderRankBadge = (rankValue: number) => {
    const colorMap: Record<number, { color: string }> = {
      1: { color: "#FFD700" }, // Gold
      2: { color: "#C0C0C0" }, // Silver
      3: { color: "#CD7F32" }, // Bronze
    };

    const colors = colorMap[rankValue];

    if (!colors) {
      return (
        <span className="text-sm font-semibold text-text">{rankValue}</span>
      );
    }

    const CrownIcon = getIconComponent("crown");

    return (
      <div className="relative inline-flex items-center justify-center">
        {CrownIcon && (
          <CrownIcon size={32} color={colors.color} fill={colors.color} />
        )}
        <span
          className="absolute inset-0 flex items-center justify-center text-white text-[12px] font-bold leading-none"
          style={{ paddingTop: "2px" }}
        >
          {rankValue}
        </span>
      </div>
    );
  };

  const cellContent = () => {
    // Custom render function
    if (column.render) {
      return column.render(value, row, index);
    }

    // Auto-format week numbers (e.g., "202541" -> "Wk 41")
    if (column.key.includes("wm_yr_wk_nbr") && value) {
      const weekStr = String(value);
      // Check if it's a 6-digit week format (YYYYWW)
      if (/^\d{6}$/.test(weekStr)) {
        const weekNum = weekStr.slice(-2);
        return <span className="text-sm text-text">{weekNum}</span>;
      }
    }

    // Type-based rendering
    switch (column.type) {
      case "percentage":
        return (
          <span
            className={cn(
              "font-medium",
              isNumberValue && value < -0.5
                ? "text-red-600"
                : isNumberValue && value > 20
                  ? "text-green-600"
                  : "text-text"
            )}
          >
            {isNumber(value)
              ? `${value > 0 ? "+" : ""}${roundToTwo(Number(value))}%`
              : value}
          </span>
        );

      case "badge":
        return (
          <StatusBadge
            value={value}
            config={column.badgeConfig}
            colorMapping={column.colorMapping}
          />
        );

      case "status":
        // Match forecasting-table status styling
        if (value === "RED") {
          return (
            <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200">
              {value}
            </span>
          );
        } else if (value === "ORANGE") {
          return (
            <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200">
              {value}
            </span>
          );
        } else if (value === "BELOW CUSTOMER RECOMMENDATION") {
          return (
            <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200">
              {value}
            </span>
          );
        } else if (value === "OKAY") {
          return (
            <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
              {value}
            </span>
          );
        }
        // Fallback to colorMapping for other values
        return (
          <span
            className={cn(
              "inline-flex items-center px-2 py-1 rounded-full text-xs font-medium",
              column.colorMapping?.[value] || "bg-gray-100 text-gray-800"
            )}
          >
            {value}
          </span>
        );

      case "number":
        return (
          <span
            className="text-sm text-text truncate block"
            title={String(value || "")}
          >
            {isNumberValue ? roundToTwo(Number(value)).toLocaleString() : value}
          </span>
        );

      case "rank": {
        const rankNum = isNumberValue ? Number(value) : Number(value);
        return <>{renderRankBadge(rankNum)}</>;
      }

      case "date":
        return (
          <span className="text-sm text-muted-foreground">
            {value
              ? new Date(value).toLocaleString("en-US", {
                  year: "numeric",
                  month: "short",
                  day: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                  hour12: true,
                })
              : "-"}
          </span>
        );

      default:
        // Use ExpandableCell for text columns if expandable is enabled
        if (column.expandable) {
          return (
            <ExpandableCell
              value={value || "-"}
              maxLength={column.maxLength}
              expandButtonSize={column.expandButtonSize}
              className="w-full"
            />
          );
        }
        return (
          <span
            className="text-sm text-text truncate block"
            title={String(t(value || ""))}
          >
            {t(value || "-")}
          </span>
        );
    }
  };

  // Get dynamic styles
  const dynamicStyle = {
    ...column.style,
    ...getConditionalStyle(value, column.conditionalStyle),
  };

  // Convert style properties to CSS
  const cellStyle = {
    width: column.width,
    color: dynamicStyle.textColor,
    padding: dynamicStyle.padding,
    borderRadius: dynamicStyle.borderRadius,
    borderColor: dynamicStyle.borderColor,
    borderWidth: dynamicStyle.borderWidth,
  };

  return (
    <td
      className={cn(
        "p-4 align-middle bg-background-second [&:has([role=checkbox])]:pr-0",
        column.align === "center" && "text-center",
        column.align === "right" && "text-right",
        column.align === "left" && "text-left"
      )}
      style={{
        ...cellStyle,
        textAlign: column.align || "left",
        width: column.width || "auto",
        maxWidth: column.width || "auto",
        overflow: "hidden",
      }}
    >
      <div
        className={cn(
          "flex items-center gap-2 w-full min-w-0",
          column.align === "right" && "justify-end",
          column.align === "center" && "justify-center",
          column.align === "left" && "justify-start",
          !column.align && "justify-start"
        )}
      >
        {/* Optional left icon */}
        {column.icon &&
          (column.icon.position === "left" || !column.icon.position) &&
          (() => {
            const IconComp = column.icon?.name
              ? getIconComponent(column.icon.name)
              : null;
            return IconComp ? (
              <IconComp
                className="shrink-0"
                size={column.icon.size || 22}
                color={column.icon.color || "currentColor"}
              />
            ) : null;
          })()}

        <div className="min-w-0 flex-1">{cellContent()}</div>

        {/* Optional right icon */}
        {column.icon &&
          column.icon.position === "right" &&
          (() => {
            const IconComp = column.icon?.name
              ? getIconComponent(column.icon.name)
              : null;
            return IconComp ? (
              <IconComp
                className="shrink-0"
                size={column.icon.size || 22}
                color={column.icon.color || "currentColor"}
              />
            ) : null;
          })()}
      </div>
    </td>
  );
};

export const DataTable: React.FC<DataTableProps> = ({
  config,
  cubeQueryConfigs,
  dataSources,
  className,
  style,
  serverSidePaginationEnabled = false,
  totalCount,
  currentPage: externalCurrentPage,
  pageSize: externalPageSize,
  onPageChange,
}) => {
  const { t } = useTranslation();
  // Use passed columnFilters if available, otherwise use local state
  const [localColumnFilters, setLocalColumnFilters] = useState<
    Record<
      string,
      string | number | Array<string | number> | [string, string] | null
    >
  >({});

  const columnFilters = config.columnFilters || localColumnFilters;

  const [sortConfig, setSortConfig] = useState<{
    column: string;
    direction: "asc" | "desc";
  } | null>(null);
  const [internalCurrentPage, setInternalCurrentPage] = useState(1);
  const [internalPageSize, setInternalPageSize] = useState(10); // Always use 10 as default

  // Use external pagination state if server-side pagination is enabled
  const currentPage = serverSidePaginationEnabled
    ? externalCurrentPage || 1
    : internalCurrentPage;
  const pageSize = serverSidePaginationEnabled
    ? externalPageSize || 10
    : internalPageSize;

  // Filter state
  const [filterOptions, setFilterOptions] = useState<
    Record<string, Array<{ label: string; value: string | number }>>
  >({});

  // Filter handlers
  const handleColumnFilterChange = (
    columnKey: string,
    value: string | number | Array<string | number> | [string, string] | null
  ) => {
    const newFilters = { ...columnFilters, [columnKey]: value };
    setLocalColumnFilters(newFilters);
    config.onColumnFilterChange?.(newFilters);

    // Also provide the converted query format for date range filters
    const queryFilters = convertFiltersToQuery(newFilters);
    config.onQueryFilterChange?.(queryFilters);
  };

  const handleLoadMoreFilterOptions = async (
    columnKey: string,
    page: number,
    limit: number,
    searchTerm?: string
  ): Promise<{
    options: Array<{ label: string; value: string | number }>;
    hasMore: boolean;
    total?: number;
  }> => {
    // Use the callback from config if available, otherwise return empty result
    if (config.onLoadMoreFilterOptions) {
      return await config.onLoadMoreFilterOptions(
        columnKey,
        page,
        limit,
        searchTerm
      );
    }
    return {
      options: [],
      hasMore: false,
      total: 0,
    };
  };

  const handleFilterOptionsUpdate = (
    columnKey: string,
    options: Array<{ label: string; value: string | number }>
  ) => {
    setFilterOptions((prev) => ({
      ...prev,
      [columnKey]: options,
    }));
  };

  // Helper function to convert filters to query format
  const convertFiltersToQuery = (
    filters: Record<
      string,
      string | number | Array<string | number> | [string, string] | null
    >
  ) => {
    const queryFilters: Array<{
      dimension: string;
      operator: string;
      values: string[];
    }> = [];

    Object.entries(filters).forEach(([columnKey, value]) => {
      if (value === null || value === undefined) return;

      // Check if this is a date range filter
      if (
        Array.isArray(value) &&
        value.length === 2 &&
        typeof value[0] === "string" &&
        typeof value[1] === "string"
      ) {
        // This is a date range filter
        queryFilters.push({
          dimension: columnKey,
          operator: "inDateRange",
          values: value as string[],
        });
      } else if (Array.isArray(value)) {
        // This is a multi-select filter
        queryFilters.push({
          dimension: columnKey,
          operator: "equals",
          values: value.map((v) => String(v)),
        });
      } else {
        // This is a single value filter
        queryFilters.push({
          dimension: columnKey,
          operator: "equals",
          values: [String(value)],
        });
      }
    });
    return queryFilters;
  };

  // Filter and sort data
  const filteredAndSortedData = useMemo(() => {
    const filteredData = config.data;

    // Server-side filtering and sorting is now handled in DynamicChartRenderer
    // Skip client-side sorting when server-side pagination is enabled
    if (serverSidePaginationEnabled) {
      return filteredData;
    }

    // Apply client-side sorting only when server-side pagination is disabled
    if (!sortConfig) return filteredData;

    return [...config.data].sort((a, b) => {
      const aValue = a[sortConfig.column];
      const bValue = b[sortConfig.column];

      if (aValue === bValue) return 0;

      const comparison = aValue < bValue ? -1 : 1;
      return sortConfig.direction === "asc" ? comparison : -comparison;
    });
  }, [config.data, sortConfig, serverSidePaginationEnabled]);

  // Paginate data - skip client-side pagination if server-side is enabled
  const paginatedData = useMemo(() => {
    if (serverSidePaginationEnabled) {
      // Data is already paginated on the server, use it directly
      return filteredAndSortedData;
    }
    // Client-side pagination
    const startIndex = (currentPage - 1) * pageSize;
    const endIndex = startIndex + pageSize;
    return filteredAndSortedData.slice(startIndex, endIndex);
  }, [
    filteredAndSortedData,
    currentPage,
    pageSize,
    serverSidePaginationEnabled,
  ]);

  const totalPages =
    serverSidePaginationEnabled && totalCount !== undefined
      ? Math.ceil(totalCount / pageSize)
      : Math.ceil(filteredAndSortedData.length / pageSize);

  const handleSort = (column: string, direction: "asc" | "desc") => {
    // Update local sort config for UI state (sort indicators)
    setSortConfig({ column, direction });
    // Call the callback to trigger server-side sorting
    config.onSort?.(column, direction);
  };

  const handleRowClick = (row: any, index: number) => {
    config.onRowClick?.(row, index);
  };

  if (config.error) {
    return (
      <div
        className={cn(
          "rounded-2xl overflow-hidden border border-border p-4",
          className
        )}
        style={style}
      >
        <div className="text-center text-red-600">
          <svg
            className="w-8 h-8 mx-auto mb-2"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z"
            />
          </svg>
          <p className="text-sm">{config.error}</p>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "rounded-2xl border border-border shadow-sm h-full flex flex-col bg-background-second", // Fill parent and use flex layout
        className
      )}
      style={{
        ...style,
      }}
    >
      {/* Header */}
      {(config.title || config.subtitle) && (
        <div className="flex items-center justify-between flex-wrap">
          <div className="px-4 py-3 rounded-t-2xl bg-background-second">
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
                  <span>{t(config.title)}</span>
                  <InfoIcon infoTag={t(config.infoTag || "")} />
                </h3>
              )}
            </div>
            {config.subtitle && (
              <p className="text-sm text-muted-foreground mt-1">
                <span
                  dangerouslySetInnerHTML={{ __html: t(config.subtitle) }}
                />
              </p>
            )}
          </div>
        </div>
      )}
      {config.pdfExportConfig?.enabled && dataSources && (
        <div className="flex justify-end gap-2 my-2 mx-2">
          <PDFExportButtonInternal
            cubeQueryConfigs={cubeQueryConfigs}
            config={config.pdfExportConfig}
            dataTableConfig={config}
            data={paginatedData}
            title={config.title}
            globalTimePeriod={config.globalTimePeriod}
            lifecycleFilters={config.lifecycleFilters}
            isTableLoading={config.loading}
            dataSources={dataSources}
          />
        </div>
      )}

      {/* Export and Copy Buttons */}
      {(config.exportConfig?.enabled || config.copyConfig?.enabled) && (
        <div className="flex justify-end gap-2 my-2 mx-2">
          {config.exportConfig?.enabled && (
            <ExportButton
              config={config.exportConfig}
              data={paginatedData}
              columns={config.columns}
            />
          )}
          {config.copyConfig?.enabled && (
            <CopyButton
              config={config.copyConfig}
              data={paginatedData}
              columns={config.columns}
            />
          )}
        </div>
      )}

      {/* Table */}
      <div className="mt-0 flex flex-col flex-1 min-h-0 p-3 pt-0">
        <div className="bg-background-second flex flex-col flex-1 min-h-[450px]">
          {/* Single Horizontal Scroll Container for Header and Body */}
          <div className={cn("flex-1 min-h-0 overflow-auto scrollbarStyle")}>
            <div className="min-w-full">
              <table className="w-full bg-background ">
                <thead className="bg-muted/30 sticky top-0 z-10">
                  {/* Column Title Row */}
                  <tr className="bg-gray-200">
                    {config.columns.map((column, index) => (
                      <th
                        key={column.key}
                        className={cn(
                          "h-12 px-3 pt-3 pb-2 bg-background-second align-top font-medium text-muted-foreground bg-muted/30 [&:has([role=checkbox])]:pr-0",
                          column.align === "center" && "text-center",
                          column.align === "right" && "text-right",
                          column.align === "left" && "text-left",
                          !column.align && "text-left",
                          index === 0 && "rounded-tl-md",
                          index === config.columns.length - 1 &&
                            !config.actions?.enabled &&
                            "rounded-tr-md"
                        )}
                        style={{
                          color: config.tableStyle?.headerStyle?.textColor,
                          fontSize: config.tableStyle?.headerStyle?.fontSize,
                          fontWeight:
                            config.tableStyle?.headerStyle?.fontWeight,
                          textAlign: column.align || "left",
                          width: column.width || "auto",
                          minWidth: column.width || "auto",
                        }}
                      >
                        {column.sortable ? (
                          <div
                            className={cn(
                              "flex items-start gap-2 w-full",
                              column.align === "center" && "justify-center",
                              column.align === "right" && "justify-end",
                              column.align === "left" && "justify-start",
                              !column.align && "justify-start"
                            )}
                          >
                            {column.filterable ? (
                              <ColumnFilter
                                column={{
                                  key: column.key,
                                  title: column.title,
                                  type: column.type,
                                  filterable: column.filterable,
                                  multiSelect: column.multiSelect,
                                  filterOptions: filterOptions[column.key],
                                  filterQuery: column.filterQuery,
                                }}
                                currentValue={
                                  columnFilters[column.key] || undefined
                                }
                                onFilterChange={handleColumnFilterChange}
                                onLoadMoreFilterOptions={
                                  handleLoadMoreFilterOptions
                                }
                                onFilterOptionsUpdate={
                                  handleFilterOptionsUpdate
                                }
                                loading={config.loading}
                                globalTimePeriod={config.globalTimePeriod}
                                SortableContent={
                                  <SortableContent
                                    column={column}
                                    currentSort={sortConfig || undefined}
                                    onSort={handleSort}
                                  />
                                }
                              />
                            ) : (
                              <div className="block md:hidden">
                                <MobileHeader column={column} />
                              </div>
                            )}
                            <div className="hidden md:block">
                              <SortableHeader
                                column={column}
                                currentSort={sortConfig || undefined}
                                onSort={handleSort}
                              />
                            </div>
                          </div>
                        ) : (
                          <div
                            className={cn(
                              "flex items-start gap-2 w-full",
                              column.align === "center" && "justify-center",
                              column.align === "right" && "justify-end",
                              column.align === "left" && "justify-start",
                              !column.align && "justify-start"
                            )}
                          >
                            {column.filterable && (
                              <ColumnFilter
                                column={{
                                  key: column.key,
                                  title: column.title,
                                  type: column.type,
                                  filterable: column.filterable,
                                  multiSelect: column.multiSelect,
                                  filterOptions: filterOptions[column.key],
                                  filterQuery: column.filterQuery,
                                }}
                                currentValue={
                                  columnFilters[column.key] || undefined
                                }
                                onFilterChange={handleColumnFilterChange}
                                onLoadMoreFilterOptions={
                                  handleLoadMoreFilterOptions
                                }
                                onFilterOptionsUpdate={
                                  handleFilterOptionsUpdate
                                }
                                loading={config.loading}
                                globalTimePeriod={config.globalTimePeriod}
                              />
                            )}
                            <div
                              className={cn(
                                "text-xs font-medium text-text uppercase tracking-wider"
                              )}
                            >
                              {t(column.title)}
                            </div>
                          </div>
                        )}
                      </th>
                    ))}
                    {/* Actions Column Header */}
                    {config.actions?.enabled && (
                      <th
                        className={cn(
                          "h-12 px-4 pt-3 sticky right-0 z-40 pb-2  align-top font-medium text-muted-foreground bg-graySecondary [&:has([role=checkbox])]:pr-0 text-center rounded-tr-md"
                        )}
                        style={{
                          color: config.tableStyle?.headerStyle?.textColor,
                          fontSize: config.tableStyle?.headerStyle?.fontSize,
                          fontWeight:
                            config.tableStyle?.headerStyle?.fontWeight,
                          textAlign: "center",
                          width: config.actions.width || "120px",
                        }}
                      >
                        <div className="text-xs font-medium text-muted-foreground uppercase tracking-wider w-full text-center">
                          {t(config.actions.title || "Actions")}
                        </div>
                      </th>
                    )}
                  </tr>

                  {/* Filter Row */}
                </thead>
                <tbody className="bg-background divide-y divide-border/60">
                  {config.loading ? (
                    // Show loading skeleton rows only for table body
                    [...Array(5)].map((_, rowIndex) => (
                      <tr
                        key={`loading-${rowIndex}`}
                        className="bg-background-second"
                      >
                        {config.columns.map((column, colIndex) => (
                          <td
                            key={`loading-${rowIndex}-${colIndex}`}
                            className="p-4 align-middle bg-background-second [&:has([role=checkbox])]:pr-0"
                          >
                            <div className="h-4 bg-muted rounded w-full animate-pulse" />
                          </td>
                        ))}
                        {/* Actions Column Loading Skeleton */}
                        {config.actions?.enabled && (
                          <td
                            key={`loading-${rowIndex}-actions`}
                            className="p-4 align-middle bg-background-second [&:has([role=checkbox])]:pr-0"
                            style={{
                              width: config.actions.width || "120px",
                              textAlign: "center",
                            }}
                          >
                            <div className="h-4 bg-muted rounded w-16 animate-pulse mx-auto" />
                          </td>
                        )}
                      </tr>
                    ))
                  ) : paginatedData.length === 0 ? (
                    <tr className="bg-background-second transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted">
                      <td
                        colSpan={
                          config.columns.length +
                          (config.actions?.enabled ? 1 : 0)
                        }
                        className="h-24 px-4 text-center text-muted-foreground bg-background-second"
                      >
                        {t(config.emptyMessage || "No data available")}
                      </td>
                    </tr>
                  ) : (
                    paginatedData.map((row, index) => {
                      // Check if this is nested table data
                      const isNestedData =
                        row &&
                        typeof row === "object" &&
                        "primaryData" in row &&
                        "subtableData" in row;

                      if (isNestedData) {
                        return (
                          <NestedTableRow
                            key={index}
                            row={row as NestedTableData}
                            columns={config.columns}
                            index={index}
                            onRowClick={config.onRowClick}
                            tableStyle={config.tableStyle}
                          />
                        );
                      }

                      // Regular row rendering
                      return (
                        <tr
                          key={index}
                          className={cn(
                            "bg-background-second transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted",
                            config.onRowClick && "cursor-pointer"
                          )}
                          onClick={() => handleRowClick(row, index)}
                        >
                          {config.columns.map((column) => (
                            <TableCell
                              key={column.key}
                              column={column}
                              value={row[column.key]}
                              row={row}
                              index={index}
                            />
                          ))}
                          {/* Actions Column */}
                          {config.actions?.enabled && (
                            <ActionsCell
                              key={`actions-${index}`}
                              actions={config.actions}
                              row={row}
                              index={index}
                            />
                          )}
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Pagination - Inside Table Container */}
          <div className="flex items-center justify-end space-x-2 py-4 bg-background-second text-text border-t border-border flex-shrink-0 pr-4 rounded-b-lg">
            <div className="flex items-center space-x-2 text-sm text-text">
              <span>
                {serverSidePaginationEnabled && totalCount !== undefined
                  ? totalPages > 1
                    ? `${t("Showing")} ${(currentPage - 1) * pageSize + 1} ${t("to")} ${Math.min(currentPage * pageSize, totalCount)} ${t("of")} ${totalCount} ${t("results")}`
                    : `${t("Showing")} ${totalCount} ${t("results")}`
                  : totalPages > 1
                    ? `${t("Showing")} ${(currentPage - 1) * pageSize + 1} ${t("to")} ${Math.min(currentPage * pageSize, filteredAndSortedData.length)} ${t("of")} ${filteredAndSortedData.length} ${t("results")}`
                    : `${t("Showing")} ${filteredAndSortedData.length} ${t("results")}`}
              </span>
              {config.pagination?.pageSizeOptions &&
                !serverSidePaginationEnabled && (
                  <select
                    value={pageSize}
                    onChange={(e) => {
                      setInternalPageSize(Number(e.target.value));
                      setInternalCurrentPage(1);
                    }}
                    className="h-8 w-[70px] border border-border bg-background px-3 py-1 text-sm"
                  >
                    {config.pagination.pageSizeOptions.map((size) => (
                      <option key={size} value={size}>
                        {size}
                      </option>
                    ))}
                  </select>
                )}
            </div>

            {totalPages > 1 && (
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => {
                    const newPage = Math.max(1, currentPage - 1);
                    if (serverSidePaginationEnabled && onPageChange) {
                      onPageChange(newPage);
                    } else {
                      setInternalCurrentPage(newPage);
                    }
                  }}
                  disabled={currentPage === 1}
                  className="flex h-8 w-8 items-center justify-center rounded-md border border-border bg-background text-sm font-medium text-text hover:bg-muted disabled:pointer-events-none disabled:opacity-50"
                >
                  ‹
                </button>

                <div className="border border-border bg-background py-1 px-3 rounded text-sm text-text">
                  {currentPage}
                </div>

                <button
                  onClick={() => {
                    const newPage = Math.min(totalPages, currentPage + 1);
                    if (serverSidePaginationEnabled && onPageChange) {
                      onPageChange(newPage);
                    } else {
                      setInternalCurrentPage(newPage);
                    }
                  }}
                  disabled={currentPage === totalPages}
                  className="flex h-8 w-8 items-center justify-center rounded-md border border-border bg-background text-sm font-medium text-text hover:bg-muted disabled:pointer-events-none disabled:opacity-50"
                >
                  ›
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default DataTable;
