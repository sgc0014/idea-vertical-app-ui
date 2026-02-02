import { AiRecommendationStream } from "@/components/dashboard/charts/ai-recommendation-stream";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AlertStageOptionsType } from "@/contexts/alert-context";
import { Alert } from "@/hooks/use-alert-management";
import { cn } from "@/lib/utils";
import { ColumnFilter } from "@workspace/ui/components/dashboard/charts/column-filter";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table";
import { Tooltip } from "@workspace/ui/components/tooltip";
import { useTranslation } from "@workspace/ui/hooks/use-translation";
import {
  ArrowDown,
  ArrowLeftRight,
  ArrowUp,
  ArrowUpDown,
  Bell,
  ChevronDown,
  ChevronRight,
  Sparkles,
} from "lucide-react";
import { ReactNode, useEffect, useState } from "react";

interface AlertsTableProps {
  alerts: Alert[];
  alertStageOptions: AlertStageOptionsType[];
  actionButtons?: (alert: Alert, isCollapsed?: boolean) => ReactNode;
  className?: string;
  allowAnalysisToExpand?: boolean;
  columnFilters?: Record<
    string,
    string | number | Array<string | number> | null
  >;
  onColumnFilterChange?: (
    filters: Record<string, string | number | Array<string | number> | null>
  ) => void;
  maxHeight?: string;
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
}

type SortField = "severity" | "type" | "stage" | "time" | "title";
type SortDirection = "asc" | "desc";

const TABLET_BREAKPOINT = 1024;

const RenderIcon = ({
  icon: IconComponent,
  className,
}: {
  icon:
    | React.ComponentType<{
        className?: string;
      }>
    | undefined;
  className: string;
}) => {
  return IconComponent ? <IconComponent className={className} /> : null;
};

const SeverityBadge = ({ severity }: { severity: string }) => {
  const { t } = useTranslation();
  const getSeverityDisplay = (severity: string) => {
    if (severity === "critical") return "Critical";
    if (severity.includes("warning")) return "Warning";
    return "Low";
  };

  return (
    <Badge
      className={`text-xs px-1.5 py-0.5 capitalize rounded font-medium ${
        severity === "critical"
          ? "bg-error/10 text-error hover:bg-error/20"
          : severity === "warning"
            ? "bg-warning/10 text-warning hover:bg-warning/20"
            : "bg-success/10 text-success hover:bg-success/20"
      }`}
    >
      {t(getSeverityDisplay(severity))}
    </Badge>
  );
};

const TypeBadge = ({
  type,
  alertStageOptions,
}: {
  type: string;
  alertStageOptions: AlertStageOptionsType[];
}) => {
  const { t } = useTranslation();
  return (
    <Badge
      className={`text-xs capitalize px-1.5 py-0.5 border-none rounded font-medium inline-flex items-center gap-0.5 ${
        type.toLowerCase().includes("yield")
          ? "bg-lightBrandPurple text-brandPurple border-brandPurple hover:bg-lightBrandPurple/90"
          : type.toLowerCase().includes("process")
            ? "bg-lightBrandBlue text-brandBlue border-brandBlue hover:bg-lightBrandBlue/90"
            : "bg-lightBrandGreen text-brandGreen border-brandGreen hover:bg-lightBrandGreen/90"
      }`}
    >
      <RenderIcon
        className="h-2.5 w-2.5"
        icon={
          alertStageOptions &&
          (alertStageOptions.find((option) =>
            option.value.includes(type.toLowerCase())
          )?.icon as React.ComponentType<{
            className?: string;
          }>)
        }
      />
      {t(type).replace("_", " ")}
    </Badge>
  );
};

// Helper function to strip HTML tags for length calculation
const stripHtml = (html: string): string => {
  const tmp = document.createElement("div");
  tmp.innerHTML = html;
  return tmp.textContent || tmp.innerText || "";
};

// Helper function to truncate HTML while preserving tag integrity
const truncateHtml = (html: string, maxLength: number): string => {
  const plainText = stripHtml(html);
  if (plainText.length <= maxLength) {
    return html;
  }

  const tmp = document.createElement("div");
  tmp.innerHTML = html;

  let charCount = 0;
  const truncateNode = (node: Node): boolean => {
    if (charCount >= maxLength) return false;

    if (node.nodeType === Node.TEXT_NODE) {
      const textContent = node.textContent || "";
      if (charCount + textContent.length > maxLength) {
        node.textContent = textContent.substring(0, maxLength - charCount);
        charCount = maxLength;
        return false;
      }
      charCount += textContent.length;
    } else if (node.nodeType === Node.ELEMENT_NODE) {
      const childNodes = Array.from(node.childNodes);
      for (let i = 0; i < childNodes.length; i++) {
        if (!truncateNode(childNodes[i])) {
          // Remove remaining siblings
          for (let j = childNodes.length - 1; j > i; j--) {
            node.removeChild(childNodes[j]);
          }
          return false;
        }
      }
    }
    return true;
  };

  truncateNode(tmp);
  return tmp.innerHTML;
};

const ExpandableCell = ({
  content,
  maxLength = 50,
  isExpanded,
  onToggle,
  className = "",
  renderAsHtml = false,
}: {
  content: string;
  maxLength?: number;
  isExpanded: boolean;
  onToggle: () => void;
  className?: string;
  renderAsHtml?: boolean;
}) => {
  const plainTextLength = renderAsHtml
    ? stripHtml(content).length
    : content.length;
  const shouldTruncate = plainTextLength > maxLength;

  let displayContent: string;
  if (renderAsHtml) {
    displayContent = isExpanded ? content : truncateHtml(content, maxLength);
  } else {
    displayContent = isExpanded ? content : content.substring(0, maxLength);
  }

  const hasMore = plainTextLength > maxLength;

  if (!shouldTruncate) {
    return renderAsHtml ? (
      <span
        className={className}
        dangerouslySetInnerHTML={{ __html: content }}
      />
    ) : (
      <span className={className}>{content}</span>
    );
  }

  return (
    <div className="flex items-center gap-1">
      {renderAsHtml ? (
        <span
          className={className}
          dangerouslySetInnerHTML={{
            __html: displayContent + (!isExpanded && hasMore ? "..." : ""),
          }}
        />
      ) : (
        <span className={className}>
          {displayContent}
          {!isExpanded && hasMore && "..."}
        </span>
      )}
      <button
        onClick={onToggle}
        className="flex-shrink-0 p-0.5 hover:bg-gray-200 dark:hover:bg-gray-700 rounded transition-colors"
      >
        {isExpanded ? (
          <ChevronDown className="h-2.5 w-2.5 text-gray-500" />
        ) : (
          <ChevronRight className="h-2.5 w-2.5 text-gray-500" />
        )}
      </button>
    </div>
  );
};

export default function AlertsTable({
  alerts,
  alertStageOptions,
  actionButtons,
  className = "",
  allowAnalysisToExpand = false,
  columnFilters = {},
  onColumnFilterChange,
  maxHeight = "calc(100vh - 450px)",
  onLoadMoreFilterOptions,
}: AlertsTableProps) {
  const { t } = useTranslation();
  const [sortField, setSortField] = useState<SortField | null>(null);
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc");
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());
  const [expandedCells, setExpandedCells] = useState<Set<string>>(new Set());
  const [isActionsCollapsed, setIsActionsCollapsed] = useState(() => {
    if (typeof window === "undefined") return false;
    return window.innerWidth < TABLET_BREAKPOINT;
  });
  const [isManualOverride, setIsManualOverride] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const handleResize = () => {
      const shouldCollapse = window.innerWidth < TABLET_BREAKPOINT;

      setIsActionsCollapsed((prev) => {
        if (shouldCollapse) {
          return isManualOverride ? prev : true;
        }
        return false;
      });

      if (!shouldCollapse && isManualOverride) {
        setIsManualOverride(false);
      }
    };

    handleResize();

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [isManualOverride]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("desc");
    }
  };

  const toggleExpanded = (alertId: string) => {
    const newExpanded = new Set(expandedRows);
    if (newExpanded.has(alertId)) {
      newExpanded.delete(alertId);
    } else {
      newExpanded.add(alertId);
    }
    setExpandedRows(newExpanded);
  };

  const toggleCellExpanded = (cellId: string) => {
    const newExpanded = new Set(expandedCells);
    if (newExpanded.has(cellId)) {
      newExpanded.delete(cellId);
    } else {
      newExpanded.add(cellId);
    }
    setExpandedCells(newExpanded);
  };

  const isCellExpanded = (alertId: string, field: string) => {
    return expandedCells.has(`${alertId}-${field}`);
  };

  const handleFilterChange = (
    columnKey: string,
    value: string | number | Array<string | number> | null
  ) => {
    const newFilters = { ...columnFilters, [columnKey]: value };
    onColumnFilterChange?.(newFilters);
  };

  const handleActionsCollapseToggle = () => {
    setIsManualOverride(true);
    setIsActionsCollapsed((prev) => !prev);
  };

  // Filter alerts based on column filters (case-insensitive for severity/type)
  const filteredAlerts = alerts.filter((alert) => {
    // Filter by severity (case-insensitive)
    if (columnFilters.severity && columnFilters.severity !== "all") {
      if (Array.isArray(columnFilters.severity)) {
        const severityLower = alert.severity?.toLowerCase();
        const filterValuesLower = columnFilters.severity.map((v) =>
          String(v).toLowerCase()
        );
        if (!filterValuesLower.includes(severityLower)) return false;
      } else {
        const severityLower = alert.severity?.toLowerCase();
        const filterValueLower = String(columnFilters.severity).toLowerCase();
        if (severityLower !== filterValueLower) return false;
      }
    }

    // Filter by type (case-insensitive)
    if (columnFilters.type && columnFilters.type !== "all") {
      if (Array.isArray(columnFilters.type)) {
        const typeLower = alert.type?.toLowerCase();
        const filterValuesLower = columnFilters.type.map((v) =>
          String(v).toLowerCase()
        );
        if (!filterValuesLower.includes(typeLower)) return false;
      } else {
        const typeLower = alert.type?.toLowerCase();
        const filterValueLower = String(columnFilters.type).toLowerCase();
        if (typeLower !== filterValueLower) return false;
      }
    }

    // Filter by stage
    if (columnFilters.stage && columnFilters.stage !== "all") {
      if (Array.isArray(columnFilters.stage)) {
        if (!columnFilters.stage.includes(alert.stage)) return false;
      } else {
        if (alert.stage !== columnFilters.stage) return false;
      }
    }

    // Filter by lot
    if (columnFilters.lot && columnFilters.lot !== "all") {
      if (Array.isArray(columnFilters.lot)) {
        if (!alert.lot || !columnFilters.lot.includes(alert.lot)) return false;
      } else {
        if (alert.lot !== columnFilters.lot) return false;
      }
    }

    // Filter by customer PO
    if (columnFilters.customer_po && columnFilters.customer_po !== "all") {
      if (Array.isArray(columnFilters.customer_po)) {
        if (
          !alert.customer_po ||
          !columnFilters.customer_po.includes(alert.customer_po)
        )
          return false;
      } else {
        if (alert.customer_po !== columnFilters.customer_po) return false;
      }
    }

    // Filter by product SKU
    if (columnFilters.product_sku && columnFilters.product_sku !== "all") {
      if (Array.isArray(columnFilters.product_sku)) {
        if (
          !alert.product_sku ||
          !columnFilters.product_sku.includes(alert.product_sku)
        )
          return false;
      } else {
        if (alert.product_sku !== columnFilters.product_sku) return false;
      }
    }

    return true;
  });

  const sortedAlerts = [...filteredAlerts].sort((a, b) => {
    if (!sortField) return 0;

    let aValue: any;
    let bValue: any;

    switch (sortField) {
      case "severity":
        const severityOrder = { critical: 3, warning: 2, info: 1 };
        aValue = severityOrder[a.severity as keyof typeof severityOrder] || 0;
        bValue = severityOrder[b.severity as keyof typeof severityOrder] || 0;
        break;
      case "type":
        aValue = a.type.toLowerCase();
        bValue = b.type.toLowerCase();
        break;
      case "stage":
        aValue = a.stage.toLowerCase();
        bValue = b.stage.toLowerCase();
        break;
      case "time":
        aValue = new Date(a.time).getTime();
        bValue = new Date(b.time).getTime();
        break;
      case "title":
        aValue = a.title.toLowerCase();
        bValue = b.title.toLowerCase();
        break;
      default:
        return 0;
    }

    if (aValue < bValue) return sortDirection === "asc" ? -1 : 1;
    if (aValue > bValue) return sortDirection === "asc" ? 1 : -1;
    return 0;
  });

  return (
    <div className={`w-full ${className}`}>
      <div className=" overflow-x-auto w-full rounded-lg border border-gray-200 dark:border-gray-700 inline-block min-w-full">
        <div
          className="relative overflow-y-auto [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-track]:bg-gray-100 [&::-webkit-scrollbar-thumb]:bg-gray-400 [&::-webkit-scrollbar-thumb]:rounded-full"
          style={{
            maxHeight,
            minHeight: "400px",
            scrollbarWidth: "thin",
            scrollbarColor: "rgb(156 163 175) rgb(243 244 246)",
          }}
        >
          <Table
            style={{
              tableLayout: "auto",
              minWidth: "1190px",
              width: "100%",
            }}
          >
            <TableHeader
              className="bg-gray-50 dark:bg-gray-100 top-0 z-40 h-[48px]"
              style={{ overflow: "visible", position: "sticky" }}
            >
              <TableRow>
                {/* Severity Column with Filter */}
                <TableHead className=" py-1 px-2 font-semibold text-foreground dark:text-text bg-gray-50 dark:bg-gray-100 sticky top-0 z-40">
                  <div
                    className="flex items-center gap-1"
                    style={{ position: "static" }}
                  >
                    <ColumnFilter
                      column={{
                        key: "severity",
                        title: t("Severity"),
                        filterable: true,
                        multiSelect: true,
                        filterQuery: {
                          source: "cube",
                          cubeQuery: {
                            measures: [],
                            dimensions: ["ANOMALY_NUMBER.anomaly_severity"],
                            filters: [],
                            timeDimensions: [],
                            order: {
                              "ANOMALY_NUMBER.anomaly_severity": "asc",
                            },
                            limit: 100,
                            dataElement: "ANOMALY_NUMBER.anomaly_severity",
                          },
                        },
                      }}
                      currentValue={columnFilters.severity ?? undefined}
                      onFilterChange={handleFilterChange}
                      onLoadMoreFilterOptions={onLoadMoreFilterOptions}
                      onFilterOptionsUpdate={() => {}}
                    />
                    <span className="hidden lg:block text-xs font-medium text-text uppercase tracking-wide whitespace-nowrap">
                      {t("Severity")}
                    </span>
                  </div>
                </TableHead>
                {/* Type Column with Filter */}
                <TableHead className=" h-[48px] py-1 px-2 font-semibold text-foreground dark:text-text bg-gray-50 dark:bg-gray-100 sticky top-0 z-40">
                  <div
                    className="flex items-center gap-1"
                    style={{ position: "static" }}
                  >
                    <ColumnFilter
                      column={{
                        key: "type",
                        title: t("Type"),
                        filterable: true,
                        multiSelect: true,
                        filterQuery: {
                          source: "cube",
                          cubeQuery: {
                            measures: [],
                            dimensions: ["ANOMALY_NUMBER.anomaly_type"],
                            filters: [],
                            timeDimensions: [],
                            order: { "ANOMALY_NUMBER.anomaly_type": "asc" },
                            limit: 100,
                            dataElement: "ANOMALY_NUMBER.anomaly_type",
                          },
                        },
                      }}
                      currentValue={columnFilters.type ?? undefined}
                      onFilterChange={handleFilterChange}
                      onLoadMoreFilterOptions={onLoadMoreFilterOptions}
                      onFilterOptionsUpdate={() => {}}
                    />
                    <span className="hidden lg:block text-xs font-medium text-text uppercase tracking-wide whitespace-nowrap">
                      {t("Type")}
                    </span>
                  </div>
                </TableHead>
                {/* Stage Column with Filter */}
                <TableHead className=" h-[48px] py-1 px-2 font-semibold text-foreground dark:text-text bg-gray-50 dark:bg-gray-100 sticky top-0 z-40">
                  <div
                    className="flex items-center gap-2"
                    style={{ position: "static" }}
                  >
                    <ColumnFilter
                      column={{
                        key: "stage",
                        title: t("Stage"),
                        filterable: true,
                        multiSelect: true,
                        filterQuery: {
                          source: "cube",
                          cubeQuery: {
                            measures: [],
                            dimensions: ["ANOMALY_NUMBER.process_stage"],
                            filters: [],
                            timeDimensions: [],
                            order: { "ANOMALY_NUMBER.process_stage": "asc" },
                            limit: 100,
                            dataElement: "ANOMALY_NUMBER.process_stage",
                          },
                        },
                      }}
                      currentValue={columnFilters.stage ?? undefined}
                      onFilterChange={handleFilterChange}
                      onLoadMoreFilterOptions={onLoadMoreFilterOptions}
                      onFilterOptionsUpdate={() => {}}
                    />
                    <button
                      onClick={() => handleSort("stage")}
                      className="flex items-center gap-0.5 text-xs font-medium text-text uppercase tracking-wide cursor-pointer hover:text-text whitespace-nowrap"
                    >
                      <span className="hidden lg:block">{t("Stage")}</span>
                      {sortField === "stage" ? (
                        sortDirection === "asc" ? (
                          <ArrowUp className="h-3 w-3" />
                        ) : (
                          <ArrowDown className="h-3 w-3" />
                        )
                      ) : (
                        <ArrowUpDown className="h-3 w-3 text-gray-400" />
                      )}
                    </button>
                  </div>
                </TableHead>

                <TableHead className=" py-1 px-2 font-semibold text-foreground dark:text-text bg-gray-50 dark:bg-gray-100 ">
                  <span className="text-xs font-medium text-text uppercase tracking-wide whitespace-nowrap">
                    {t("Details")}
                  </span>
                </TableHead>
                <TableHead className="  py-1 px-2 font-semibold text-foreground dark:text-text bg-gray-50 dark:bg-gray-100 ">
                  <div
                    className="flex items-center gap-1"
                    style={{ position: "static" }}
                  >
                    <ColumnFilter
                      column={{
                        key: "lot",
                        title: t("Lot Number"),
                        filterable: true,
                        multiSelect: true,
                        filterQuery: {
                          source: "cube",
                          cubeQuery: {
                            measures: [],
                            dimensions: ["ANOMALY_NUMBER.lot_number"],
                            filters: [],
                            timeDimensions: [],
                            order: { "ANOMALY_NUMBER.lot_number": "asc" },
                            limit: 1000,
                            dataElement: "ANOMALY_NUMBER.lot_number",
                          },
                        },
                      }}
                      currentValue={columnFilters.lot ?? undefined}
                      onFilterChange={handleFilterChange}
                      onLoadMoreFilterOptions={onLoadMoreFilterOptions}
                      onFilterOptionsUpdate={() => {}}
                    />
                    <span className="hidden lg:block text-xs font-medium text-text uppercase tracking-wide whitespace-nowrap">
                      {t("Lot")}
                    </span>
                  </div>
                </TableHead>
                <TableHead className=" py-1 px-2 font-semibold text-foreground dark:text-text bg-gray-50 dark:bg-gray-100 ">
                  <div
                    className="flex items-center gap-1"
                    style={{ position: "static" }}
                  >
                    <ColumnFilter
                      column={{
                        key: "customer_po",
                        title: t("PO"),
                        filterable: true,
                        multiSelect: true,
                        filterQuery: {
                          source: "cube",
                          cubeQuery: {
                            measures: [],
                            dimensions: ["ANOMALY_NUMBER.customer_po"],
                            filters: [],
                            timeDimensions: [],
                            order: { "ANOMALY_NUMBER.customer_po": "asc" },
                            limit: 1000,
                            dataElement: "ANOMALY_NUMBER.customer_po",
                          },
                        },
                      }}
                      currentValue={columnFilters.customer_po ?? undefined}
                      onFilterChange={handleFilterChange}
                      onLoadMoreFilterOptions={onLoadMoreFilterOptions}
                      onFilterOptionsUpdate={() => {}}
                    />
                    <span className="hidden lg:block text-xs font-medium text-text uppercase tracking-wide whitespace-nowrap">
                      {t("PO")}
                    </span>
                  </div>
                </TableHead>
                <TableHead className=" py-1 px-2 font-semibold text-foreground dark:text-text bg-gray-50 dark:bg-gray-100 ">
                  <div
                    className="flex items-center gap-1"
                    style={{ position: "static" }}
                  >
                    <ColumnFilter
                      column={{
                        key: "product_sku",
                        title: t("SKU"),
                        filterable: true,
                        multiSelect: true,
                        filterQuery: {
                          source: "cube",
                          cubeQuery: {
                            measures: [],
                            dimensions: ["ANOMALY_NUMBER.sku"],
                            filters: [],
                            timeDimensions: [],
                            order: { "ANOMALY_NUMBER.sku": "asc" },
                            limit: 1000,
                            dataElement: "ANOMALY_NUMBER.sku",
                          },
                        },
                      }}
                      currentValue={columnFilters.product_sku ?? undefined}
                      onFilterChange={handleFilterChange}
                      onLoadMoreFilterOptions={onLoadMoreFilterOptions}
                      onFilterOptionsUpdate={() => {}}
                    />
                    <span className="hidden lg:block text-xs font-medium text-text uppercase tracking-wide whitespace-nowrap">
                      {t("SKU")}
                    </span>
                  </div>
                </TableHead>
                <TableHead className="w-[100px] py-1 px-2 font-semibold text-foreground dark:text-text bg-gray-50 dark:bg-gray-100 ">
                  <button
                    onClick={() => handleSort("time")}
                    className="flex items-center gap-0.5 text-xs font-medium text-text uppercase tracking-wide cursor-pointer hover:text-text whitespace-nowrap"
                  >
                    {t("Time")}
                    {sortField === "time" ? (
                      sortDirection === "asc" ? (
                        <ArrowUp className="h-3 w-3" />
                      ) : (
                        <ArrowDown className="h-3 w-3" />
                      )
                    ) : (
                      <ArrowUpDown className="h-3 w-3 text-gray-400" />
                    )}
                  </button>
                </TableHead>
                <TableHead
                  className={cn(
                    "py-1 px-2 flex items-center gap-1 font-semibold text-foreground dark:text-text bg-gray-50 dark:bg-gray-100 sticky right-0 top-0 z-50 shadow-[inset_1px_0_0_rgba(229,231,235,1)] dark:shadow-[inset_1px_0_0_rgba(55,65,81,1)]"
                  )}
                >
                  <Button
                    variant="ghost"
                    size={"sm"}
                    className="md:flex lg:hidden"
                    onClick={handleActionsCollapseToggle}
                  >
                    <ArrowLeftRight />
                  </Button>
                  <span className="text-xs font-medium text-text uppercase tracking-wide whitespace-nowrap">
                    {t("Actions")}
                  </span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedAlerts.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={9}
                    className="text-center text-muted-foreground"
                    style={{ height: "350px", verticalAlign: "middle" }}
                  >
                    <Bell className="h-12 w-12 mx-auto mb-3 opacity-50" />
                    <p className="text-sm">{t("No alerts found")}</p>
                  </TableCell>
                </TableRow>
              ) : (
                sortedAlerts.map((alert) => {
                  const isExpanded = expandedRows.has(alert.id);
                  const filter = {
                    "Customer PO": alert.customer_po ?? "",
                    "Lot Number": alert.lot ?? "",
                    "Product SKU": alert.product_sku ?? "",
                    "Anomaly ID": alert.id ?? "",
                  };

                  return (
                    <>
                      <TableRow
                        key={alert.id}
                        className="hover:bg-sidebar/50 dark:hover:bg-gray-50 border-b border-gray-200 dark:border-gray-700"
                      >
                        <TableCell className="py-0.5 px-1.5">
                          <SeverityBadge severity={alert.severity} />
                        </TableCell>
                        <TableCell className="py-0.5 px-1.5 min-w-[115px]">
                          <TypeBadge
                            type={alert.type}
                            alertStageOptions={alertStageOptions}
                          />
                        </TableCell>
                        <TableCell className="py-0.5 px-1.5 text-xs font-normal text-gray-700 dark:text-white">
                          {t(alert.stage.replace("_", " "))}
                        </TableCell>
                        <TableCell className="py-0.5 px-1.5">
                          <div className="font-semibold text-sm text-gray-700 dark:text-white">
                            <ExpandableCell
                              content={alert.title}
                              maxLength={100}
                              isExpanded={isCellExpanded(alert.id, "title")}
                              onToggle={() =>
                                toggleCellExpanded(`${alert.id}-title`)
                              }
                            />
                          </div>
                          <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                            <ExpandableCell
                              content={alert.description}
                              maxLength={55}
                              isExpanded={isCellExpanded(
                                alert.id,
                                "description"
                              )}
                              onToggle={() =>
                                toggleCellExpanded(`${alert.id}-description`)
                              }
                              renderAsHtml={true}
                            />
                          </div>
                        </TableCell>
                        <TableCell className="py-0.5 px-1.5">
                          <span className="text-xs text-text">
                            {alert.lot ? (
                              <ExpandableCell
                                content={alert.lot}
                                maxLength={10}
                                isExpanded={isCellExpanded(alert.id, "lot")}
                                onToggle={() =>
                                  toggleCellExpanded(`${alert.id}-lot`)
                                }
                              />
                            ) : (
                              "-"
                            )}
                          </span>
                        </TableCell>
                        <TableCell className="py-0.5 px-1.5">
                          <span className="text-xs text-text">
                            {alert.customer_po &&
                            !alert?.stage?.toLowerCase().includes("grading") ? (
                              <ExpandableCell
                                content={alert.customer_po}
                                maxLength={7}
                                isExpanded={isCellExpanded(
                                  alert.id,
                                  "customer_po"
                                )}
                                onToggle={() =>
                                  toggleCellExpanded(`${alert.id}-customer_po`)
                                }
                              />
                            ) : (
                              "-"
                            )}
                          </span>
                        </TableCell>
                        <TableCell className="py-0.5 px-1.5">
                          <span className="text-xs text-text">
                            {alert.product_sku &&
                            !alert?.stage?.toLowerCase().includes("grading") ? (
                              <ExpandableCell
                                content={alert.product_sku}
                                maxLength={7}
                                isExpanded={isCellExpanded(
                                  alert.id,
                                  "product_sku"
                                )}
                                onToggle={() =>
                                  toggleCellExpanded(`${alert.id}-product_sku`)
                                }
                              />
                            ) : (
                              "-"
                            )}
                          </span>
                        </TableCell>
                        <TableCell className="py-0.5 px-1.5 text-xs text-muted-foreground">
                          {t(alert.time)}
                        </TableCell>
                        {isActionsCollapsed ? (
                          <TableCell className="py-0.5 px-1.5 sticky right-0 z-40 bg-white dark:bg-gray-900 ">
                            <div className="flex flex-col gap-1 max-w-[51px] mx-auto">
                              <Tooltip
                                message={
                                  isExpanded
                                    ? t("Hide AI Analysis")
                                    : t("Show AI Analysis")
                                }
                              >
                                <Button
                                  variant="secondary"
                                  size="sm"
                                  className=" bg-gray-secondary px-2 text-xs mb-1 mt-1 whitespace-nowrap"
                                  onClick={() => toggleExpanded(alert.id)}
                                >
                                  <Sparkles className="h-2.5 w-2.5 mr-0.5 " />
                                </Button>
                              </Tooltip>
                              {actionButtons &&
                                actionButtons(alert, true as boolean)}
                            </div>
                          </TableCell>
                        ) : (
                          <TableCell className="py-0.5 px-1.5 sticky right-0 z-40 bg-white dark:bg-gray-900">
                            <div className="flex flex-col gap-1">
                              <Tooltip
                                message={
                                  isExpanded
                                    ? t("Hide AI Analysis")
                                    : t("Show AI Analysis")
                                }
                              >
                                <Button
                                  variant="secondary"
                                  size="sm"
                                  className=" bg-gray-secondary px-2 text-xs mb-1 mt-1 whitespace-nowrap"
                                  onClick={() => toggleExpanded(alert.id)}
                                >
                                  <Sparkles className="h-2.5 w-2.5 mr-0.5 " />
                                  {isExpanded
                                    ? t("Hide AI Analysis")
                                    : t("Show AI Analysis")}
                                </Button>
                              </Tooltip>
                              {actionButtons && actionButtons(alert)}
                            </div>
                          </TableCell>
                        )}
                      </TableRow>
                      {isExpanded && (
                        <TableRow>
                          <TableCell colSpan={9} className="p-0">
                            <div className="p-4 bg-gray-50 dark:bg-gray-100 border-t">
                              <AiRecommendationStream
                                allowAnalysisToExpand={allowAnalysisToExpand}
                                filter={filter}
                              />
                            </div>
                          </TableCell>
                        </TableRow>
                      )}
                    </>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  );
}
