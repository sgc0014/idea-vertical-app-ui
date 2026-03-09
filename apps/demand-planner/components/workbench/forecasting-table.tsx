import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tooltip, TooltipProvider } from "@/components/ui/tooltip";
import { useRBAC } from "@/contexts/rbac-context";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { hasPermission } from "@/utils/rbac-utils";
import {
  ArrowRight,
  Calendar,
  Check,
  CheckSquare,
  Circle,
  Copy,
  Download,
  FileText,
  History,
  Lock,
  Maximize2 as Maximize,
  Square,
  SquarePen,
  TrendingDown,
  TrendingUp,
  Unlock,
} from "lucide-react";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { InfoIcon } from "@workspace/ui/components/dashboard/info-icon";
import AdjustForecastDialog from "./adjust-forecast-dialog";
import NotesDialog from "./notes-dialog";
import SafetyStockDialog from "./safety-stock-dialog";

export interface WeekData {
  week: string;
  yr_wk_number?: string;
  isCurrent?: boolean;
  isLocked?: boolean;
}

export interface ForecastData {
  metric: string;
  /** Stable config key for row identification (e.g. "adjustments", "adjustment_0", "final_forecast") */
  configKey?: string;
  weeks: {
    [key: string]: string | number | { value: number; version?: string };
  };
  highlight?: boolean;
  customer_item_number?: number;
  item_name?: string;
}

export interface ForecastVersion {
  version: number; // Index-based version (1, 2, 3, ...)
  batchGroupIdentifier: string;
  forecastedWeekNumber: string;
  initialForecastFlag: boolean;
}

interface ForecastingTableProps {
  weeks: WeekData[];
  data: ForecastData[];
  isFutureData?: boolean;
  onAdjustmentChange?: (
    week: string,
    adjustment: number,
    justification: string,
    adjustmentKey?: string,
  ) => void;
  onSafetyStockChange?: (week: string, value: number) => void;
  onFrozenToggle?: (week: string, frozen: boolean) => void;
  onPromotionToggle?: (week: string, enabled: boolean) => void;
  onNoteChange?: (week: string, note: string) => void;
  isSummaryData?: boolean;
  isPublished?: boolean;
  renderMiddleContent?: () => React.ReactNode;
  onSave?: () => void;
}

export default function ForecastingTable({
  weeks,
  data,
  isFutureData = false,
  onAdjustmentChange,
  onSafetyStockChange,
  onFrozenToggle,
  onPromotionToggle,
  onNoteChange,
  isSummaryData = false,
  isPublished = false,
  renderMiddleContent,
  onSave,
}: ForecastingTableProps) {
  const { roles } = useRBAC();
  const hasWorkbenchUpdatePermission = hasPermission(
    roles,
    "workbench",
    "update",
  );
  const hasWorkbenchCreatePermission = hasPermission(
    roles,
    "workbench",
    "create",
  );
  const [hoveredCell, setHoveredCell] = useState<string | null>(null);
  const [hoveredRow, setHoveredRow] = useState<number | null>(null);
  const [adjustmentDialogOpen, setAdjustmentDialogOpen] = useState(false);
  const [selectedWeek, setSelectedWeek] = useState<string | null>(null);
  const [selectedAdjustmentKey, setSelectedAdjustmentKey] = useState<
    string | null
  >(null);
  const [safetyStockDialogOpen, setSafetyStockDialogOpen] = useState(false);
  const [selectedSafetyStockWeek, setSelectedSafetyStockWeek] = useState<
    string | null
  >(null);
  const [notesDialogOpen, setNotesDialogOpen] = useState(false);
  const [selectedNotesWeek, setSelectedNotesWeek] = useState<string | null>(
    null,
  );
  const [copiedCell, setCopiedCell] = useState<string | null>(null);
  const [isExpanded, setIsExpanded] = useState(false);
  const tableRef = useRef<HTMLDivElement>(null);
  const expandedTableRef = useRef<HTMLDivElement>(null);
  const [scrollPosition, setScrollPosition] = useState({ left: 0, right: 0 });
  const [expandedScrollPosition, setExpandedScrollPosition] = useState({
    left: 0,
    right: 0,
  });
  const { toast } = useToast();

  // Scroll position tracking for normal table
  useEffect(() => {
    const handleScroll = () => {
      if (tableRef.current) {
        const { scrollLeft, scrollWidth, clientWidth } = tableRef.current;
        setScrollPosition({
          left: scrollLeft,
          right: scrollWidth - scrollLeft - clientWidth,
        });
      }
    };

    const table = tableRef.current;
    if (table) {
      table.addEventListener("scroll", handleScroll);
      handleScroll();
      return () => table.removeEventListener("scroll", handleScroll);
    }
  }, [weeks, data]);

  // Scroll position tracking for expanded table
  useEffect(() => {
    const handleScroll = () => {
      if (expandedTableRef.current) {
        const { scrollLeft, scrollWidth, clientWidth } =
          expandedTableRef.current;
        setExpandedScrollPosition({
          left: scrollLeft,
          right: scrollWidth - scrollLeft - clientWidth,
        });
      }
    };

    const table = expandedTableRef.current;
    if (table) {
      table.addEventListener("scroll", handleScroll);
      handleScroll();
      return () => table.removeEventListener("scroll", handleScroll);
    }
  }, [weeks, data, isExpanded]);

  const isWeekLocked = useCallback(
    (week: string): boolean => {
      const weekData = weeks.find((w) => w.week === week);
      return weekData?.isLocked ?? false;
    },
    [weeks],
  );

  const isWeekEditable = useCallback(
    (week: string): boolean => {
      // If published, no editing is allowed
      if (isPublished) {
        return false;
      }
      return isFutureData && !isWeekLocked(week);
    },
    [isFutureData, isWeekLocked, isPublished],
  );

  const handleAdjustmentClick = useCallback(
    (week: string, adjKey?: string) => {
      if (isPublished) {
        toast({
          title: "Forecast is Published",
          description: "Cannot make changes to a published forecast.",
          variant: "destructive",
        });
        return;
      }
      if (isFutureData) {
        if (isWeekLocked(week)) {
          toast({
            title: "Week is frozen",
            description: `Week ${week} is locked. Please unlock it first to make adjustments.`,
            variant: "destructive",
          });
          return;
        }
        setSelectedWeek(week);
        setSelectedAdjustmentKey(adjKey || "adjustments");
        setAdjustmentDialogOpen(true);
      }
    },
    [isFutureData, isWeekLocked, isPublished, toast],
  );

  const isAdjustmentRow = (row: ForecastData) =>
    row.configKey === "adjustments" ||
    /^adjustment_\d+$/.test(row.configKey || "");

  const handleCellAction = useCallback(
    (row: ForecastData, week: string) => {
      if (isPublished) {
        toast({
          title: "Forecast is Published",
          description: "Cannot make changes to a published forecast.",
          variant: "destructive",
        });
        return;
      }
      if (isAdjustmentRow(row) && isWeekEditable(week)) {
        handleAdjustmentClick(week, row.configKey);
      } else if (row.configKey === "safety_stock" && isWeekEditable(week)) {
        setSelectedSafetyStockWeek(week);
        setSafetyStockDialogOpen(true);
      } else if (row.configKey === "notes" && isFutureData) {
        setSelectedNotesWeek(week);
        setNotesDialogOpen(true);
      }
    },
    [isFutureData, handleAdjustmentClick, isWeekEditable, isPublished, toast],
  );

  const formatValue = (
    value: string | number | { value: number; version?: string },
  ): { display: string; version?: string; raw: number | null } => {
    if (typeof value === "object" && value !== null && "value" in value) {
      return {
        display: value.value.toLocaleString("en-US", {
          minimumFractionDigits: 0,
          maximumFractionDigits: 0,
        }),
        version: value.version,
        raw: value.value,
      };
    }
    if (typeof value === "number") {
      return {
        display: value.toLocaleString("en-US", {
          minimumFractionDigits: 0,
          maximumFractionDigits: 2,
        }),
        raw: value,
      };
    }
    return { display: String(value), raw: null };
  };

  const copyCellValue = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedCell(value);
      setTimeout(() => setCopiedCell(null), 2000);
    } catch (err) {
      console.error("Failed to copy:", err);
    }
  };

  const exportToCSV = useCallback(() => {
    const escapeCSV = (val: string) => {
      const str = String(val ?? "");
      if (str.includes(",") || str.includes('"') || str.includes("\n")) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    const cellToDisplay = (
      value: string | number | { value: number; version?: string },
    ): string => {
      if (typeof value === "object" && value !== null && "value" in value) {
        return value.value.toLocaleString("en-US", {
          minimumFractionDigits: 0,
          maximumFractionDigits: 0,
        });
      }
      if (typeof value === "number") {
        return value.toLocaleString("en-US", {
          minimumFractionDigits: 0,
          maximumFractionDigits: 2,
        });
      }
      return String(value ?? "");
    };

    const exportData = data
      .filter((row) => row.metric.toLowerCase() !== "frozen")
      .filter((row) =>
        !isSummaryData
          ? row.metric.toLowerCase() !== "customer item number"
          : true,
      )
      .filter((row) =>
        !isSummaryData
          ? row.metric.toLowerCase() !== "customer item name"
          : true,
      )
      .filter((row) =>
        !isSummaryData ? row.metric.toLowerCase() !== "sku" : true,
      );

    const headers = [
      isSummaryData ? "SKU" : "Metric",
      ...(isSummaryData ? ["Item Number"] : []),
      ...weeks.map((w) => w.yr_wk_number || w.week),
    ];
    const rows = exportData.map((row) => {
      const metricCell = row.metric;
      const itemCell = isSummaryData
        ? String(row.customer_item_number ?? "")
        : null;
      const weekCells = weeks.map((week) =>
        cellToDisplay(row.weeks[week.week] ?? ""),
      );
      return [
        metricCell,
        ...(itemCell !== null ? [itemCell] : []),
        ...weekCells,
      ];
    });

    const csvLines = [
      headers.map(escapeCSV).join(","),
      ...rows.map((r) => r.map(escapeCSV).join(",")),
    ];
    const csv = csvLines.join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `forecast-${isFutureData ? "future" : isSummaryData ? "summary" : "historical"}-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast({
      title: "Exported",
      description: "Forecast data has been downloaded as CSV.",
    });
  }, [data, weeks, isSummaryData, isFutureData, toast]);

  const isEditable = (row: ForecastData): boolean => {
    return isAdjustmentRow(row) || row.configKey === "safety_stock";
  };

  const handleAdjustmentSave = (adjustment: number, justification: string) => {
    if (selectedWeek && onAdjustmentChange) {
      onAdjustmentChange(
        selectedWeek,
        adjustment,
        justification,
        selectedAdjustmentKey || "adjustments",
      );
    }
    setAdjustmentDialogOpen(false);
    setSelectedWeek(null);
    setSelectedAdjustmentKey(null);
  };

  const getSystemForecast = (week: string): number => {
    const systemForecastRow = data.find(
      (row) => row.metric === "System Forecast",
    );
    if (!systemForecastRow) return 0;
    const value = systemForecastRow.weeks[week];
    if (typeof value === "object" && value !== null && "value" in value) {
      return value.value;
    }
    if (typeof value === "number") {
      return value;
    }
    return 0;
  };

  const getCurrentAdjustment = (week: string): number => {
    let total = 0;
    data.filter(isAdjustmentRow).forEach((row) => {
      const value = row.weeks[week];
      if (typeof value === "string") {
        total += parseInt(value.replace("+", "")) || 0;
      } else if (typeof value === "number") {
        total += value;
      }
    });
    return total;
  };

  const getCurrentSafetyStock = (week: string): number => {
    const safetyStockRow = data.find((row) => row.metric === "Safety Stock");
    if (!safetyStockRow) return 0;
    const value = safetyStockRow.weeks[week];
    if (typeof value === "number") {
      return value;
    }
    return 0;
  };

  const getCurrentNote = (week: string): string => {
    const notesRow = data.find((row) => row.metric === "Notes");
    if (!notesRow) return "-";
    const value = notesRow.weeks[week];
    if (typeof value === "string" && value !== "-" && value !== "0") {
      return value;
    }
    return "-";
  };

  const handleSafetyStockSave = (value: number) => {
    if (selectedSafetyStockWeek) {
      onSafetyStockChange?.(selectedSafetyStockWeek, value);
    }
    setSafetyStockDialogOpen(false);
    setSelectedSafetyStockWeek(null);
  };

  const handleNotesSave = (note: string) => {
    if (isPublished) {
      toast({
        title: "Forecast is Published",
        description: "Cannot make changes to a published forecast.",
        variant: "destructive",
      });
      setNotesDialogOpen(false);
      setSelectedNotesWeek(null);
      return;
    }
    if (selectedNotesWeek) {
      onNoteChange?.(selectedNotesWeek, note);
    }
    setNotesDialogOpen(false);
    setSelectedNotesWeek(null);
  };

  const getTrendIndicator = (
    row: ForecastData,
    week: string,
    weekIndex: number,
  ) => {
    if (weekIndex === 0) return null;
    const currentValue = row.weeks[week];
    const previousWeek = weeks[weekIndex - 1];
    const previousValue = row.weeks[previousWeek.week];

    const currentNum =
      typeof currentValue === "number"
        ? currentValue
        : typeof currentValue === "object" &&
            currentValue !== null &&
            "value" in currentValue
          ? currentValue.value
          : null;
    const previousNum =
      typeof previousValue === "number"
        ? previousValue
        : typeof previousValue === "object" &&
            previousValue !== null &&
            "value" in previousValue
          ? previousValue.value
          : null;

    if (currentNum === null || previousNum === null || previousNum === 0)
      return null;

    const change = ((currentNum - previousNum) / previousNum) * 100;
    if (Math.abs(change) < 0.1) return null;

    return change > 0 ? (
      <TrendingUp className="h-3 w-3 text-green-600 dark:text-green-400" />
    ) : (
      <TrendingDown className="h-3 w-3 text-red-600 dark:text-red-400" />
    );
  };

  // Helper function to get the first week's value for a given metric as it will be same for all row and weeks for history and future
  const getFirstWeekValue = (metricName: string): string | number | null => {
    if (isSummaryData || !weeks[0]?.week) return null;

    const row = data.find(
      (el) => el?.metric.toLowerCase() === metricName.toLowerCase(),
    );
    if (!row) return null;

    const weekValue = row.weeks[weeks[0].week];
    return typeof weekValue === "string" || typeof weekValue === "number"
      ? weekValue
      : null;
  };

  // Internal component to render the table content (reused in normal and expanded views).
  // NOTE: The scroll container div must stay in the parent so it isn't remounted when
  // scrollPosition state updates—otherwise horizontal scroll resets on every scroll event.
  const TableContent = ({
    includeFrozenRow = false,
    isExpandedView = false,
  }: {
    includeFrozenRow?: boolean;
    isExpandedView?: boolean;
  }) => {
    const filteredData = data
      .filter((row) =>
        includeFrozenRow ? true : row.metric.toLowerCase() !== "frozen",
      )
      .filter((row) =>
        !isSummaryData
          ? row.metric.toLowerCase() !== "customer item number"
          : true,
      )
      .filter((row) =>
        !isSummaryData
          ? row.metric.toLowerCase() !== "customer item name"
          : true,
      )
      .filter((row) =>
        !isFutureData ? row.metric.toLowerCase() !== "source forecast" : true,
      )
      .filter((row) =>
        isFutureData
          ? row.metric.toLowerCase() !== "historical forecast"
          : true,
      )
      .filter((row) =>
        !isSummaryData ? row.metric.toLowerCase() !== "sku" : true,
      )

      .filter(
        (row) =>
          !row.metric.toLowerCase().includes("week average sales") &&
          !row.metric.toLowerCase().includes("week forecast") &&
          !row.metric.toLowerCase().includes("replenishment") &&
          !row.metric.toLowerCase().includes("store count") &&
          !row.metric.toLowerCase().includes("avg us week") &&
          !row.metric.toLowerCase().includes("adjustment us week") &&
          !row.metric.toLowerCase().includes("promotion weights"),
      );

    return (
      <div className="relative">
        <table className="w-full border-collapse">
          <thead className="border-b-2 sticky top-0 z-20 shadow-sm bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700">
            <tr>
              <th className="px-3 py-4 text-left text-xs font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider sticky left-0 z-30 border-r-2 border-gray-200 dark:border-gray-700 shadow-[4px_0_8px_rgba(0,0,0,0.08)] dark:shadow-[4px_0_8px_rgba(0,0,0,0.4)] min-w-[130px] bg-gray-50 dark:bg-gray-800">
                <div className="flex items-center gap-2">
                  <span>{isSummaryData ? "SKU" : "Metric"}</span>
                  {!isSummaryData && (
                    <span className="text-slate-500 dark:text-slate-400 text-[10px] font-normal px-1.5 py-0.5 bg-slate-200 dark:bg-slate-700 rounded">
                      {data.length}
                    </span>
                  )}
                </div>
              </th>
              {isSummaryData && (
                <th className="px-3 py-4 text-left text-xs font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider sticky left-[130px] z-30 border-r-2 border-gray-200 dark:border-gray-700 shadow-[4px_0_8px_rgba(0,0,0,0.08)] dark:shadow-[4px_0_8px_rgba(0,0,0,0.4)] min-w-[150px] bg-gray-50 dark:bg-gray-800">
                  <span>Item Number</span>
                </th>
              )}

              {weeks.map((week) => {
                const isLocked = week.isLocked ?? false;
                const isCurrent = (week.isCurrent && isFutureData) ?? false;

                return (
                  <th
                    key={week.week}
                    className={cn(
                      "px-3 py-4 text-center text-xs font-semibold uppercase tracking-wider min-w-[90px] transition-all duration-200 cursor-default group relative bg-gray-50 dark:bg-gray-800",
                      isExpandedView ? "h-[87px]" : "min-h-[52px] h-[87px]",
                      isCurrent
                        ? "bg-primary/10 dark:bg-primary/20 border-l-2  text-primary dark:text-primary-foreground font-bold"
                        : "text-slate-700 dark:text-slate-200 hover:bg-gray-100 dark:hover:bg-gray-700",
                    )}
                  >
                    <div className="flex flex-col items-center gap-1.5">
                      <div className="h-[16px]">
                        {isCurrent && (
                          <Tooltip message="Current week">
                            <span className="text-[10px] bg-blue-500 dark:bg-blue-600 text-white px-2 py-0.5 rounded-full font-semibold shadow-sm">
                              Current
                            </span>
                          </Tooltip>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        <span
                          className={
                            isExpandedView ? "font text-xs" : " text-xs"
                          }
                        >
                          {week.yr_wk_number || week.week}
                        </span>
                      </div>

                      {!isSummaryData && (
                        <Tooltip
                          message={
                            isLocked
                              ? "Click to unlock and allow editing"
                              : "Click to lock and prevent editing"
                          }
                        >
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              if (
                                !hasWorkbenchUpdatePermission &&
                                !hasWorkbenchCreatePermission
                              ) {
                                toast({
                                  title:
                                    "You do not have permission to edit this forecast",
                                  description:
                                    "Please contact your administrator to request permission",
                                  variant: "destructive",
                                });
                                return;
                              }
                              if (!isExpandedView && isPublished) {
                                toast({
                                  title: "Forecast is Published",
                                  description:
                                    "Cannot make changes to a published forecast.",
                                  variant: "destructive",
                                });
                                return;
                              }
                              onFrozenToggle?.(week.week, !isLocked);
                            }}
                            disabled={
                              (!isExpandedView && isPublished) || !isFutureData
                            }
                            className="mt-1 p-1 rounded-md hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            {isLocked ? (
                              <Lock
                                className={cn(
                                  isExpandedView ? "h-4 w-4" : "h-3 w-3",
                                  "text-orange-500 dark:text-orange-400",
                                )}
                              />
                            ) : (
                              <Unlock
                                className={cn(
                                  isExpandedView ? "h-4 w-4" : "h-3 w-3",
                                  "text-green-500 dark:text-green-400",
                                )}
                              />
                            )}
                          </button>
                        </Tooltip>
                      )}
                    </div>
                    {/* Column highlight on hover */}
                    {!isCurrent && (
                      <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none -z-10 bg-gray-100/30 dark:bg-gray-700/20" />
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="bg-white dark:bg-background divide-y divide-gray-200 dark:divide-gray-800">
            {filteredData.map((row, rowIndex) => {
              const isHighlighted = row.highlight;
              const isRowHovered = hoveredRow === rowIndex;
              const canEdit = isEditable(row);
              const isFinalForecastRow =
                row.configKey === "final_forecast" && isFutureData;

              return (
                <tr
                  key={rowIndex}
                  onMouseEnter={() => setHoveredRow(rowIndex)}
                  onMouseLeave={() => setHoveredRow(null)}
                  className={cn(
                    "transition-all duration-200 group",
                    isFinalForecastRow &&
                      "bg-gradient-to-r from-blue-50 via-blue-100/50 to-blue-50 dark:from-blue-900/20 dark:via-blue-800/30 dark:to-blue-900/20 border-l-4 border-l-blue-500 dark:border-l-blue-400",
                    isRowHovered &&
                      !isFinalForecastRow &&
                      "bg-gray-50/60 dark:bg-gray-800/30",
                    isHighlighted &&
                      !isFinalForecastRow &&
                      "bg-blue-50/60 dark:bg-blue-900/15",
                    canEdit &&
                      !isFinalForecastRow &&
                      "hover:bg-blue-50/40 dark:hover:bg-blue-900/10",
                  )}
                >
                  <td
                    className={cn(
                      "px-3 py-3 max-w-[130px] whitespace-pre-wrap text-xs font-semibold sticky left-0 z-20 border-r-2 border-gray-300 dark:border-gray-700 shadow-[4px_0_8px_rgba(0,0,0,0.08)] dark:shadow-[4px_0_8px_rgba(0,0,0,0.4)] transition-all duration-200",
                      "whitespace-wrap",
                      isFinalForecastRow
                        ? isRowHovered
                          ? "bg-gradient-to-r from-blue-50 via-blue-100/50 to-blue-50 dark:from-blue-900/20 dark:via-blue-800/30 dark:to-blue-900/20 text-blue-900 dark:text-blue-100 font-bold"
                          : "bg-gradient-to-r from-blue-50 via-blue-100 to-blue-50 dark:from-blue-900 dark:via-blue-800 dark:to-blue-900 text-blue-900 dark:text-blue-100 font-bold"
                        : isHighlighted
                          ? isRowHovered
                            ? "bg-blue-50/60 dark:bg-blue-900/15 text-blue-900 dark:text-blue-100"
                            : "bg-blue-50 dark:bg-blue-900 text-blue-900 dark:text-blue-100"
                          : isRowHovered
                            ? "bg-gray-50/60 dark:bg-gray-800/30 text-gray-900 dark:text-gray-100"
                            : "bg-white dark:bg-background text-gray-900 dark:text-gray-100",
                      !isFutureData &&
                        (row.metric.toLowerCase().includes("historical") ||
                          row.metric
                            .toLowerCase()
                            .includes("source forecast")) &&
                        "whitespace-nowrap",
                    )}
                  >
                    <div className="flex items-center gap-2 ">
                      <span className="font-semibold">{row.metric}</span>
                      {canEdit && isFutureData && !isPublished && (
                        <Tooltip message="Click cells in this row to edit">
                          <span className="text-[10px] text-blue-500 dark:text-blue-400">
                            <SquarePen className="h-3 w-3" />
                          </span>
                        </Tooltip>
                      )}
                    </div>
                  </td>
                  {isSummaryData && (
                    <Tooltip message={row.item_name ?? ""}>
                      <td
                        className={cn(
                          "px-3 py-3 text-xs font-semibold sticky left-[130px] z-20 border-r-2 border-gray-300 dark:border-gray-700 shadow-[4px_0_8px_rgba(0,0,0,0.08)] dark:shadow-[4px_0_8px_rgba(0,0,0,0.4)] transition-all duration-200",
                          isExpandedView
                            ? "whitespace-wrap"
                            : "whitespace-wrap",
                          isFinalForecastRow
                            ? isRowHovered
                              ? "bg-gradient-to-r from-blue-50 via-blue-100/50 to-blue-50 dark:from-blue-900/20 dark:via-blue-800/30 dark:to-blue-900/20 text-blue-900 dark:text-blue-100 font-bold"
                              : "bg-gradient-to-r from-blue-50 via-blue-100 to-blue-50 dark:from-blue-900 dark:via-blue-800 dark:to-blue-900 text-blue-900 dark:text-blue-100 font-bold"
                            : isHighlighted
                              ? isRowHovered
                                ? "bg-blue-50/60 dark:bg-blue-900/15 text-blue-900 dark:text-blue-100"
                                : "bg-blue-50 dark:bg-blue-900 text-blue-900 dark:text-blue-100"
                              : isRowHovered
                                ? "bg-gray-50/60 dark:bg-gray-800/30 text-gray-900 dark:text-gray-100"
                                : "bg-white dark:bg-background text-gray-900 dark:text-gray-100",
                        )}
                      >
                        <span className="font-semibold">
                          {row.customer_item_number ?? "-"}
                        </span>
                      </td>
                    </Tooltip>
                  )}

                  {weeks.map((week, weekIndex) => {
                    const weekValue = row.weeks[week.week];
                    const formatted = formatValue(weekValue);
                    const cellKey = `${rowIndex}-${week.week}`;
                    const isCellHovered = hoveredCell === cellKey;
                    const weekLocked = isWeekLocked(week.week);
                    const weekEditable = isWeekEditable(week.week);
                    const isCurrentWeek =
                      (week.isCurrent && isFutureData) ?? false;

                    const isAdjustment =
                      isAdjustmentRow(row) &&
                      typeof weekValue === "string" &&
                      weekValue !== "0" &&
                      weekValue !== "-";

                    const isPromotion =
                      row.metric === "Promotion" &&
                      typeof weekValue === "string" &&
                      weekValue !== "-";

                    const isFrozenRow = row.metric === "Frozen";
                    const isNotesRow = row.metric === "Notes";
                    const isSafetyStockRow = row.metric === "Safety Stock";

                    const isNumber =
                      typeof weekValue === "number" ||
                      (typeof weekValue === "object" &&
                        weekValue !== null &&
                        "value" in weekValue);

                    const trendIndicator = getTrendIndicator(
                      row,
                      week.week,
                      weekIndex,
                    );
                    const isCopied = copiedCell === formatted.display;

                    // Render Frozen row with padlock icons
                    if (isFrozenRow && isFutureData) {
                      return (
                        <td
                          key={week.week}
                          data-cell-key={cellKey}
                          onClick={() => {
                            if (
                              !hasWorkbenchUpdatePermission &&
                              !hasWorkbenchCreatePermission
                            ) {
                              toast({
                                title:
                                  "You do not have permission to edit this forecast",
                                description:
                                  "Please contact your administrator to request permission",
                                variant: "destructive",
                              });
                              return;
                            }
                            if (!isExpandedView && isPublished) {
                              toast({
                                title: "Forecast is Published",
                                description:
                                  "Cannot make changes to a published forecast.",
                                variant: "destructive",
                              });
                              return;
                            }
                            if (isFutureData) {
                              onFrozenToggle?.(week.week, !weekLocked);
                            }
                          }}
                          onMouseEnter={() => setHoveredCell(cellKey)}
                          onMouseLeave={() => setHoveredCell(null)}
                          className={cn(
                            "px-3 py-3 text-center text-xs transition-all duration-200 relative group",
                            isCurrentWeek &&
                              "bg-primary/10 dark:bg-primary/20 border-l-2 ",
                            isFinalForecastRow
                              ? "bg-gradient-to-r from-blue-50 via-blue-100/50 to-blue-50 dark:from-blue-900/20 dark:via-blue-800/30 dark:to-blue-900/20"
                              : isHighlighted
                                ? "bg-blue-50/60 dark:bg-blue-900/15"
                                : "text-gray-900 dark:text-gray-100",
                            isFutureData &&
                              "cursor-pointer hover:bg-orange-50/50 dark:hover:bg-orange-900/20",
                          )}
                        >
                          <Tooltip
                            message={
                              weekLocked
                                ? "Week is locked - Click to unlock"
                                : "Week is unlocked - Click to lock"
                            }
                          >
                            <div className="flex items-center justify-center">
                              {weekLocked ? (
                                <Lock className="h-5 w-5 text-orange-500 dark:text-orange-400" />
                              ) : (
                                <Unlock className="h-5 w-5 text-green-500 dark:text-green-400" />
                              )}
                            </div>
                          </Tooltip>
                        </td>
                      );
                    }

                    // Render Promotion row with checkboxes
                    if (row.metric === "Promotion") {
                      const isChecked = weekValue !== "-" && weekValue !== "0";
                      return (
                        <td
                          key={week.week}
                          data-cell-key={cellKey}
                          className={cn(
                            "px-3 py-3 text-center text-xs transition-all duration-200 relative",
                            isCurrentWeek &&
                              "bg-primary/10 dark:bg-primary/20 border-l-2 ",
                            isFinalForecastRow
                              ? "bg-gradient-to-r from-blue-50 via-blue-100/50 to-blue-50 dark:from-blue-900/20 dark:via-blue-800/30 dark:to-blue-900/20"
                              : isHighlighted
                                ? "bg-blue-50/60 dark:bg-blue-900/15"
                                : "text-gray-900 dark:text-gray-100",
                            weekEditable &&
                              "cursor-pointer hover:bg-purple-50/50 dark:hover:bg-purple-900/20",
                          )}
                          onClick={() => {
                            if (
                              !hasWorkbenchUpdatePermission &&
                              !hasWorkbenchCreatePermission
                            ) {
                              toast({
                                title:
                                  "You do not have permission to edit this forecast",
                                description:
                                  "Please contact your administrator to request permission",
                                variant: "destructive",
                              });
                              return;
                            }
                            if (!isExpandedView && isPublished) {
                              toast({
                                title: "Forecast is Published",
                                description:
                                  "Cannot make changes to a published forecast.",
                                variant: "destructive",
                              });
                              return;
                            }
                            if (weekEditable) {
                              onPromotionToggle?.(week.week, !isChecked);
                            }
                          }}
                        >
                          <Tooltip
                            message={
                              isChecked
                                ? "Promotion active - Click to disable"
                                : weekEditable
                                  ? "Click to enable promotion"
                                  : "Week is locked"
                            }
                          >
                            <button
                              onClick={(e) => {
                                if (
                                  !hasWorkbenchUpdatePermission &&
                                  !hasWorkbenchCreatePermission
                                ) {
                                  toast({
                                    title:
                                      "You do not have permission to edit this forecast",
                                    description:
                                      "Please contact your administrator to request permission",
                                    variant: "destructive",
                                  });
                                  return;
                                }

                                e.stopPropagation();
                                if (!isExpandedView && isPublished) {
                                  toast({
                                    title: "Forecast is Published",
                                    description:
                                      "Cannot make changes to a published forecast.",
                                    variant: "destructive",
                                  });
                                  return;
                                }
                                if (weekEditable) {
                                  onPromotionToggle?.(week.week, !isChecked);
                                }
                              }}
                              disabled={
                                !weekEditable ||
                                (!isExpandedView && isPublished) ||
                                !isFutureData
                              }
                              className={cn(
                                "mx-auto flex items-center justify-center p-1 rounded-md transition-all",
                                !weekEditable &&
                                  "opacity-50 cursor-not-allowed",
                                weekEditable &&
                                  "hover:bg-purple-100 dark:hover:bg-purple-900/30",
                              )}
                            >
                              {isChecked ? (
                                <CheckSquare className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                              ) : (
                                <Square className="h-5 w-5 text-gray-400 dark:text-gray-500" />
                              )}
                            </button>
                          </Tooltip>
                        </td>
                      );
                    }

                    // Render Notes row with buttons
                    if (isNotesRow) {
                      const hasNote = weekValue !== "-" && weekValue !== "0";
                      const notePreview = hasNote
                        ? String(weekValue).substring(0, 15) + "..."
                        : "";
                      return (
                        <td
                          key={week.week}
                          data-cell-key={cellKey}
                          className={cn(
                            "px-3 py-3 text-center text-xs transition-all duration-200",
                            isCurrentWeek &&
                              "bg-primary/10 dark:bg-primary/20 border-l-2 ",
                            isFinalForecastRow
                              ? "bg-gradient-to-r from-blue-50 via-blue-100/50 to-blue-50 dark:from-blue-900/20 dark:via-blue-800/30 dark:to-blue-900/20"
                              : isHighlighted
                                ? "bg-blue-50/60 dark:bg-blue-900/15"
                                : "text-gray-900 dark:text-gray-100",
                          )}
                          onClick={() => {
                            if (
                              !hasWorkbenchUpdatePermission &&
                              !hasWorkbenchCreatePermission
                            ) {
                              toast({
                                title:
                                  "You do not have permission to edit this forecast",
                                description:
                                  "Please contact your administrator to request permission",
                                variant: "destructive",
                              });
                              return;
                            }
                            if (isWeekLocked(week.week)) {
                              toast({
                                title: "Week is frozen",
                                description: `Week ${week.week} is locked. Please unlock it first to add notes.`,
                                variant: "destructive",
                              });
                              return;
                            }
                            setSelectedNotesWeek(week.week);
                            setNotesDialogOpen(true);
                          }}
                        >
                          <Tooltip
                            message={
                              hasNote
                                ? String(weekValue)
                                : isFutureData && !isPublished
                                  ? "Click to add a note"
                                  : "Click to view note"
                            }
                          >
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();

                                if (
                                  !hasWorkbenchUpdatePermission &&
                                  !hasWorkbenchCreatePermission
                                ) {
                                  toast({
                                    title:
                                      "You do not have permission to edit this forecast",
                                    description:
                                      "Please contact your administrator to request permission",
                                    variant: "destructive",
                                  });
                                  return;
                                }
                                if (isWeekLocked(week.week)) {
                                  toast({
                                    title: "Week is frozen",
                                    description: `Week ${week.week} is locked. Please unlock it first to add notes.`,
                                    variant: "destructive",
                                  });
                                  return;
                                }
                                setSelectedNotesWeek(week.week);
                                setNotesDialogOpen(true);
                              }}
                              className={cn(
                                "h-8 text-xs gap-1.5 transition-all relative",
                                "hover:bg-gray-100 dark:hover:bg-gray-800",
                              )}
                            >
                              <div className="relative">
                                <FileText className="h-3.5 w-3.5" />
                                {hasNote && (
                                  <Circle
                                    style={{
                                      width: "9px",
                                      height: "12px",
                                    }}
                                    className={cn(
                                      "absolute bottom-[-4px] right-[1px] fill-current text-blue-600 dark:text-blue-400",
                                      isExpandedView
                                        ? "h-2 w-2"
                                        : "h-[3px] w-[3px]",
                                    )}
                                  />
                                )}
                              </div>
                              {!hasNote && notePreview}
                            </Button>
                          </Tooltip>
                        </td>
                      );
                    }

                    // Render Adjustment row - clickable to open dialog
                    if (isAdjustmentRow(row) && isFutureData && weekEditable) {
                      const adjustmentTd = (
                        <td
                          key={week.week}
                          data-cell-key={cellKey}
                          onClick={() => {
                            if (
                              !hasWorkbenchUpdatePermission &&
                              !hasWorkbenchCreatePermission
                            ) {
                              toast({
                                title:
                                  "You do not have permission to edit this forecast",
                                description:
                                  "Please contact your administrator to request permission",
                                variant: "destructive",
                              });
                              return;
                            }
                            handleAdjustmentClick(week.week, row.configKey);
                          }}
                          onMouseEnter={() => setHoveredCell(cellKey)}
                          onMouseLeave={() => setHoveredCell(null)}
                          className={cn(
                            "px-3 py-3 max-w-8 text-center transition-all duration-200 cursor-pointer relative group",
                            isExpandedView ? "text-[10px]" : "text-[10px]",
                            isCurrentWeek &&
                              "bg-primary/10 dark:bg-primary/20 border-l-2 ",
                            isFinalForecastRow
                              ? "bg-gradient-to-r from-blue-50 via-blue-100/50 to-blue-50 dark:from-blue-900/20 dark:via-blue-800/30 dark:to-blue-900/20 text-blue-900 dark:text-blue-100"
                              : isHighlighted
                                ? "bg-blue-50/60 dark:bg-blue-900/15 text-blue-900 dark:text-blue-100"
                                : isCellHovered
                                  ? "bg-blue-100/60 dark:bg-blue-900/30 text-gray-900 dark:text-gray-100 ring-2 ring-blue-300 dark:ring-blue-700"
                                  : "text-gray-900 dark:text-gray-100 hover:bg-blue-50/50 dark:hover:bg-blue-900/20",
                          )}
                        >
                          <div className="flex items-center justify-center gap-2">
                            <span
                              className={cn(
                                "font-semibold",
                                isExpandedView ? "text-[10px]" : "text-xs",
                                isAdjustment
                                  ? "text-green-600 dark:text-green-400"
                                  : "text-gray-500 dark:text-gray-400",
                              )}
                            >
                              {formatted.display}
                            </span>
                          </div>
                        </td>
                      );
                      return hasWorkbenchUpdatePermission ||
                        hasWorkbenchCreatePermission ? (
                        <Tooltip key={week.week} message="Click to edit">
                          {adjustmentTd}
                        </Tooltip>
                      ) : (
                        adjustmentTd
                      );
                    }

                    // Render Safety Stock row - editable if not frozen
                    if (isSafetyStockRow && isFutureData && weekEditable) {
                      const safetyStockTd = (
                        <td
                          key={week.week}
                          data-cell-key={cellKey}
                          onMouseEnter={() => setHoveredCell(cellKey)}
                          onMouseLeave={() => setHoveredCell(null)}
                          className={cn(
                            "px-3 py-3 text-center transition-all duration-200 cursor-pointer relative group",
                            isExpandedView ? "text-[10px]" : "text-[10px]",
                            isCurrentWeek &&
                              "bg-primary/10 dark:bg-primary/20 border-l-2 ",
                            isFinalForecastRow
                              ? "bg-gradient-to-r from-blue-50 via-blue-100/50 to-blue-50 dark:from-blue-900/20 dark:via-blue-800/30 dark:to-blue-900/20 text-blue-900 dark:text-blue-100"
                              : isHighlighted
                                ? "bg-blue-50/60 dark:bg-blue-900/15"
                                : isCellHovered
                                  ? "bg-blue-100/60 dark:bg-blue-900/30 ring-2 ring-blue-300 dark:ring-blue-700"
                                  : "text-gray-900 dark:text-gray-100 hover:bg-blue-50/50 dark:hover:bg-blue-900/20",
                          )}
                          onClick={() => {
                            if (isWeekLocked(week.week)) {
                              toast({
                                title: "Week is frozen",
                                description: `Week ${week.week} is locked. Please unlock it first to edit safety stock.`,
                                variant: "destructive",
                              });
                              return;
                            }
                            setSelectedSafetyStockWeek(week.week);
                            setSafetyStockDialogOpen(true);
                          }}
                        >
                          <div className="flex items-center justify-center gap-2">
                            <span
                              className={cn(
                                "font-semibold",
                                isExpandedView ? "text-[10px]" : "text-xs",
                              )}
                            >
                              {formatted.display}
                            </span>
                          </div>
                        </td>
                      );
                      return hasWorkbenchUpdatePermission ||
                        hasWorkbenchCreatePermission ? (
                        <Tooltip key={week.week} message="Click to edit">
                          {safetyStockTd}
                        </Tooltip>
                      ) : (
                        safetyStockTd
                      );
                    }

                    // Default rendering for other cells
                    return (
                      <td
                        key={week.week}
                        data-cell-key={cellKey}
                        onMouseEnter={() => setHoveredCell(cellKey)}
                        onMouseLeave={() => setHoveredCell(null)}
                        onClick={() => {
                          if (canEdit && isFutureData) {
                            if (isWeekLocked(week.week)) {
                              toast({
                                title: "Week is frozen",
                                description: `Week ${week.week} is locked. Please unlock it first to edit ${row.metric.toLowerCase()}.`,
                                variant: "destructive",
                              });
                              return;
                            }
                            handleCellAction(row, week.week);
                          }
                        }}
                        className={cn(
                          "px-3 py-3 text-center transition-all duration-200 relative group",
                          isExpandedView ? "text-[10px]" : "text-xs",
                          isCurrentWeek &&
                            "bg-primary/10 dark:bg-primary/20 border-l-2 ",
                          isFinalForecastRow
                            ? "bg-gradient-to-r from-blue-50 via-blue-100/50 to-blue-50 dark:from-blue-900/20 dark:via-blue-800/30 dark:to-blue-900/20 text-blue-900 dark:text-blue-100 font-semibold"
                            : isHighlighted
                              ? "bg-blue-50/60 dark:bg-blue-900/15 text-blue-900 dark:text-blue-100"
                              : isCellHovered
                                ? canEdit && isFutureData
                                  ? "bg-blue-100/60 dark:bg-blue-900/30 text-gray-900 dark:text-gray-100 ring-2 ring-blue-300 dark:ring-blue-700"
                                  : "bg-gray-100/50 dark:bg-gray-800/40 text-gray-900 dark:text-gray-100"
                                : isRowHovered
                                  ? "bg-gray-50/40 dark:bg-gray-800/20 text-gray-900 dark:text-gray-100"
                                  : "text-gray-900 dark:text-gray-100",
                          canEdit &&
                            isFutureData &&
                            !isFinalForecastRow &&
                            "hover:bg-blue-50/50 dark:hover:bg-blue-900/20 cursor-pointer",
                        )}
                      >
                        <div className="flex flex-col items-center gap-1.5 relative">
                          <div className="flex items-center gap-2">
                            <span
                              className={cn(
                                "font-medium",
                                isExpandedView ? "text-xs" : "text-xs",
                                !isFutureData &&
                                  "text-gray-400 dark:text-gray-500",
                                isFutureData &&
                                  isAdjustment &&
                                  "text-green-600 dark:text-green-400 font-bold",
                                isFutureData &&
                                  isPromotion &&
                                  "text-purple-600 dark:text-purple-400 font-semibold",
                                isFutureData &&
                                  isHighlighted &&
                                  "font-bold text-blue-900 dark:text-blue-100",
                                isFutureData && isNumber && "font-semibold",
                              )}
                            >
                              {formatted.display}
                            </span>
                            {trendIndicator && (
                              <div className="flex-shrink-0">
                                {trendIndicator}
                              </div>
                            )}
                          </div>

                          {/* Copy button on hover */}
                          {isCellHovered && formatted.display && (
                            <div className="absolute -top-1 -right-1 opacity-0 group-hover:opacity-100 transition-opacity">
                              <Tooltip
                                message={isCopied ? "Copied!" : "Copy value"}
                              >
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    copyCellValue(formatted.display);
                                  }}
                                  className="p-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded shadow-sm hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                                >
                                  {isCopied ? (
                                    <Check className="h-3 w-3 text-green-600 dark:text-green-400" />
                                  ) : (
                                    <Copy className="h-3 w-3 text-gray-600 dark:text-gray-400" />
                                  )}
                                </button>
                              </Tooltip>
                            </div>
                          )}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  };
  const firstCustomerName = getFirstWeekValue("customer item name");
  const firstCustomerItemNumber = getFirstWeekValue("customer item number");
  const firstSKU = getFirstWeekValue("sku");
  const firstAvg13WeekAverageSales = getFirstWeekValue("13 Week Average Sales");
  const firstAvg52WeekFcst = getFirstWeekValue("52 Week Forecast");
  const firstReplenishment = getFirstWeekValue("Replenishment");
  const firstStoreCount = getFirstWeekValue("Store Count");
  const firstAvgUSWeek = getFirstWeekValue("Avg US Week");
  const firstAdjustmentUSWeek = getFirstWeekValue("Adjustment US Week");
  const firstPromotionWeights = getFirstWeekValue("Promotion Weights");
  return (
    <TooltipProvider>
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 shadow-xl overflow-hidden relative">
        {/* Enhanced Header with distinct styling */}
        <div
          className={cn(
            "p-5 border-b border-gray-200 dark:border-gray-800",
            isFutureData
              ? "bg-white dark:bg-background"
              : "bg-white dark:bg-background",
          )}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div
                className={cn(
                  "p-2.5 rounded-lg",
                  isFutureData
                    ? "bg-blue-100/50 dark:bg-blue-900/20"
                    : "bg-gray-100 dark:bg-gray-800",
                )}
              >
                {isFutureData ? (
                  <Calendar className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                ) : (
                  <History className="h-5 w-5 text-gray-700 dark:text-gray-300" />
                )}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-bold text-gray-900 dark:text-text">
                    {isFutureData
                      ? isSummaryData
                        ? "Summary"
                        : "Future Forecast"
                      : "Historical Data"}
                  </h2>
                  <InfoIcon
                    infoTag={isFutureData ? (isSummaryData ? "summary-panel" : "future-forecast") : "historical-data"}
                    size={14}
                  />
                  <span
                    className={cn(
                      "text-[10px] font-semibold px-2 py-0.5 rounded-full uppercase tracking-wider",
                      isFutureData
                        ? "bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300"
                        : "bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300",
                    )}
                  >
                    {isFutureData
                      ? isPublished
                        ? "Published"
                        : isSummaryData
                          ? "Read Only"
                          : "Editable"
                      : "Read only"}
                  </span>
                </div>
                <div className="mt-1 space-y-1">
                  <p className="text-xs text-gray-600 dark:text-gray-400">
                    {data.length} metrics • {weeks.length} weeks
                  </p>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {renderMiddleContent ? renderMiddleContent() : null}
              <Tooltip message="Export to CSV">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={exportToCSV}
                  className="h-8 gap-1.5"
                >
                  <Download className="h-4 w-4 text-gray-600 dark:text-gray-400" />
                </Button>
              </Tooltip>
              <Tooltip message="Expand table to full screen">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsExpanded(true)}
                  className="h-8 w-8 p-0"
                >
                  <Maximize className="h-4 w-4 text-gray-600 dark:text-gray-400" />
                </Button>
              </Tooltip>
            </div>
          </div>
        </div>

        <div className="relative">
          {/* Scroll indicators - in parent so they don't trigger scroll container remount */}
          {scrollPosition.left > 0 && (
            <div className="absolute left-0 top-0 bottom-0 w-8 bg-gradient-to-r from-white dark:from-gray-900 to-transparent pointer-events-none z-30" />
          )}
          {scrollPosition.right > 0 && (
            <div className="absolute right-0 top-0 bottom-0 w-8 bg-gradient-to-l from-white dark:from-gray-900 to-transparent pointer-events-none z-30" />
          )}
          <div
            ref={tableRef}
            className="overflow-x-auto overflow-y-visible scrollbar-thin scrollbar-thumb-gray-300 dark:scrollbar-thumb-gray-700 scrollbar-track-transparent hover:scrollbar-thumb-gray-400 dark:hover:scrollbar-thumb-gray-600"
          >
            <TableContent includeFrozenRow={false} isExpandedView={false} />
          </div>
        </div>

        {/* Enhanced Footer */}
        <div className="px-3 py-3 border-t border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/30">
          <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-gray-400 dark:bg-gray-500" />
                <span>
                  {scrollPosition.left > 0 || scrollPosition.right > 0 ? (
                    <span className="flex items-center gap-2">
                      Scroll to see more weeks{" "}
                      <ArrowRight className="w-4 h-4" />
                    </span>
                  ) : (
                    "All weeks visible"
                  )}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono font-semibold">{weeks.length}</span>
                <span>weeks</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono font-semibold">{data.length}</span>
                <span>metrics</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Adjustment Dialog */}
      {selectedWeek && (
        <AdjustForecastDialog
          open={adjustmentDialogOpen}
          onOpenChange={setAdjustmentDialogOpen}
          week={selectedWeek}
          systemForecast={getSystemForecast(selectedWeek)}
          currentAdjustment={getCurrentAdjustment(selectedWeek)}
          onSave={handleAdjustmentSave}
        />
      )}

      {/* Safety Stock Dialog */}
      {selectedSafetyStockWeek && (
        <SafetyStockDialog
          open={safetyStockDialogOpen}
          onOpenChange={setSafetyStockDialogOpen}
          week={selectedSafetyStockWeek}
          currentValue={getCurrentSafetyStock(selectedSafetyStockWeek)}
          onSave={handleSafetyStockSave}
        />
      )}

      {/* Notes Dialog */}
      {selectedNotesWeek && (
        <NotesDialog
          open={notesDialogOpen}
          onOpenChange={setNotesDialogOpen}
          week={selectedNotesWeek}
          currentNote={getCurrentNote(selectedNotesWeek)}
          onSave={handleNotesSave}
          isFutureData={isFutureData}
          isPublished={isPublished}
        />
      )}

      {/* Expanded Table Dialog */}
      <Dialog open={isExpanded} onOpenChange={setIsExpanded}>
        <DialogContent
          size="lg"
          className="max-w-[95vw] max-h-[95vh] overflow-hidden flex flex-col"
        >
          <DialogHeader>
            <DialogTitle>Expanded View</DialogTitle>
          </DialogHeader>
          <div className="flex-1 overflow-auto">
            <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 shadow-xl overflow-hidden relative">
              {/* Enhanced Header with distinct styling */}
              <div
                className={cn(
                  "p-5 border-b border-gray-200 dark:border-gray-800",
                  isFutureData
                    ? "bg-white dark:bg-background"
                    : "bg-white dark:bg-background",
                )}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div
                      className={cn(
                        "p-2.5 rounded-lg",
                        isFutureData
                          ? "bg-blue-100/50 dark:bg-blue-900/20"
                          : "bg-gray-100 dark:bg-gray-800",
                      )}
                    >
                      {isFutureData ? (
                        <Calendar className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                      ) : (
                        <History className="h-5 w-5 text-gray-700 dark:text-gray-300" />
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-lg font-bold text-gray-900 dark:text-text">
                          {isFutureData
                            ? isSummaryData
                              ? "Summary"
                              : "Future Forecast"
                            : "Historical Data"}
                        </h2>
                        <InfoIcon
                          infoTag={isFutureData ? (isSummaryData ? "summary-panel" : "future-forecast") : "historical-data"}
                          size={14}
                        />
                        <span
                          className={cn(
                            "text-[10px] font-semibold px-2 py-0.5 rounded-full uppercase tracking-wider",
                            isFutureData
                              ? "bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300"
                              : "bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300",
                          )}
                        >
                          {isFutureData ? "Editable" : "Read-only"}
                        </span>
                      </div>
                      <div className="mt-1 space-y-1">
                        <p className="text-xs text-gray-600 dark:text-gray-400">
                          {data.length} metrics • {weeks.length} weeks{" "}
                          {!isSummaryData
                            ? `${firstSKU ? `• SKU ${firstSKU}` : ""}`
                            : ""}
                        </p>
                        {!isSummaryData &&
                          isExpanded &&
                          (firstCustomerName || firstCustomerItemNumber) && (
                            <div className="flex  flex-wrap items-center gap-2 text-xs pb-2">
                              {firstCustomerName && (
                                <div className="flex items-center gap-1.5 px-2 py-0.5 bg-gray-100 dark:bg-gray-800 rounded-md">
                                  <span className="text-gray-500 dark:text-gray-400 font-medium">
                                    Item Name:
                                  </span>
                                  <span className="text-gray-700 dark:text-gray-300">
                                    {firstCustomerName}
                                  </span>
                                </div>
                              )}
                              {firstCustomerItemNumber && (
                                <div className="flex text-xs items-center gap-1.5 px-2 py-0.5 bg-gray-100 dark:bg-gray-800 rounded-md">
                                  <span className="text-gray-500 dark:text-gray-400 font-medium">
                                    Item #:
                                  </span>
                                  <span className="text-gray-700 dark:text-gray-300 font-mono">
                                    {firstCustomerItemNumber}
                                  </span>
                                </div>
                              )}
                            </div>
                          )}
                        {!isSummaryData &&
                          isExpanded &&
                          (firstAvg52WeekFcst ||
                            firstAvg13WeekAverageSales ||
                            firstReplenishment) && (
                            <div className="flex  flex-wrap items-center gap-2 text-xs pb-2">
                              {firstAvg52WeekFcst && (
                                <div className="flex items-center gap-1.5 px-2 py-0.5 bg-gray-100 dark:bg-gray-800 rounded-md">
                                  <span className="text-gray-500 dark:text-gray-400 font-medium">
                                    Avg 52WK Forecast:
                                  </span>
                                  <span className="text-gray-700 dark:text-gray-300">
                                    {firstAvg52WeekFcst}
                                  </span>
                                </div>
                              )}
                              {firstAvg13WeekAverageSales && (
                                <div className="flex text-xs items-center gap-1.5 px-2 py-0.5 bg-gray-100 dark:bg-gray-800 rounded-md">
                                  <span className="text-gray-500 dark:text-gray-400 font-medium">
                                    Avg 13WK Sales:
                                  </span>
                                  <span className="text-gray-700 dark:text-gray-300 font-mono">
                                    {firstAvg13WeekAverageSales}
                                  </span>
                                </div>
                              )}
                              {firstReplenishment && (
                                <div className="flex text-xs items-center gap-1.5 px-2 py-0.5 bg-gray-100 dark:bg-gray-800 rounded-md">
                                  <span className="text-gray-500 dark:text-gray-400 font-medium">
                                    Repl Instock%:
                                  </span>
                                  <span className="text-gray-700 dark:text-gray-300 font-mono">
                                    {firstReplenishment}
                                  </span>
                                </div>
                              )}
                            </div>
                          )}
                        {!isSummaryData &&
                          isExpanded &&
                          (firstStoreCount ||
                            firstAvgUSWeek ||
                            firstAdjustmentUSWeek ||
                            firstPromotionWeights) && (
                            <div className="flex  flex-wrap items-center gap-2 text-xs pb-2">
                              {firstStoreCount && (
                                <div className="flex items-center gap-1.5 px-2 py-0.5 bg-gray-100 dark:bg-gray-800 rounded-md">
                                  <span className="text-gray-500 dark:text-gray-400 font-medium">
                                    Store Count:
                                  </span>
                                  <span className="text-gray-700 dark:text-gray-300 font-mono">
                                    {firstStoreCount}
                                  </span>
                                </div>
                              )}
                              {firstAvgUSWeek && (
                                <div className="flex items-center gap-1.5 px-2 py-0.5 bg-gray-100 dark:bg-gray-800 rounded-md">
                                  <span className="text-gray-500 dark:text-gray-400 font-medium">
                                    Avg U/S/WK:
                                  </span>
                                  <span className="text-gray-700 dark:text-gray-300 font-mono">
                                    {firstAvgUSWeek}
                                  </span>
                                </div>
                              )}
                              {firstAdjustmentUSWeek && (
                                <div className="flex items-center gap-1.5 px-2 py-0.5 bg-gray-100 dark:bg-gray-800 rounded-md">
                                  <span className="text-gray-500 dark:text-gray-400 font-medium">
                                    Adj U/S/WK:
                                  </span>
                                  <span className="text-gray-700 dark:text-gray-300 font-mono">
                                    {firstAdjustmentUSWeek}
                                  </span>
                                </div>
                              )}
                              {firstPromotionWeights && (
                                <div className="flex items-center gap-1.5 px-2 py-0.5 bg-gray-100 dark:bg-gray-800 rounded-md">
                                  <span className="text-gray-500 dark:text-gray-400 font-medium">
                                    Promotion Weights:
                                  </span>
                                  <span className="text-gray-700 dark:text-gray-300 font-mono">
                                    {firstPromotionWeights}
                                  </span>
                                </div>
                              )}
                            </div>
                          )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {isFutureData && onSave && !isPublished && (
                      <Tooltip message="Save changes">
                        <Button
                          variant="default"
                          size="sm"
                          onClick={onSave}
                          className="h-8 gap-1.5"
                        >
                          Save
                        </Button>
                      </Tooltip>
                    )}
                    <Tooltip message="Export to CSV">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={exportToCSV}
                        className="h-8 gap-1.5"
                      >
                        <Download className="h-4 w-4 text-gray-600 dark:text-gray-400" />
                        Export CSV
                      </Button>
                    </Tooltip>
                  </div>
                </div>
              </div>

              <div className="relative">
                {expandedScrollPosition.left > 0 && (
                  <div className="absolute left-0 top-0 bottom-0 w-8 bg-gradient-to-r from-white dark:from-gray-900 to-transparent pointer-events-none z-30" />
                )}
                {expandedScrollPosition.right > 0 && (
                  <div className="absolute right-0 top-0 bottom-0 w-8 bg-gradient-to-l from-white dark:from-gray-900 to-transparent pointer-events-none z-30" />
                )}
                <div
                  ref={expandedTableRef}
                  className="overflow-x-auto overflow-y-visible scrollbar-thin scrollbar-thumb-gray-300 dark:scrollbar-thumb-gray-700 scrollbar-track-transparent hover:scrollbar-thumb-gray-400 dark:hover:scrollbar-thumb-gray-600"
                >
                  <TableContent includeFrozenRow={true} isExpandedView={true} />
                </div>
              </div>

              {/* Enhanced Footer */}
              <div className="px-3 py-3 border-t border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/30">
                <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2">
                      <div className="h-2 w-2 rounded-full bg-gray-400 dark:bg-gray-500" />
                      <span>
                        {expandedScrollPosition.left > 0 ||
                        expandedScrollPosition.right > 0
                          ? "Scroll horizontally to see more weeks"
                          : "All weeks visible"}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-semibold">
                        {weeks.length}
                      </span>
                      <span>weeks</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-semibold">
                        {data.length}
                      </span>
                      <span>metrics</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </TooltipProvider>
  );
}
