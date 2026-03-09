import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Edit,
  Trash2,
  MoreVertical,
  Play,
  Eye,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  XCircle,
  Clock,
  ArrowUp,
  ArrowDown,
  ChevronsUpDown,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import type {
  DemandSource,
  DemandSourcesSortBy,
  DemandSourcesSortOrder,
} from "@/hooks/data-fetching/useDemandSources";
import { useWorkflowInvocation } from "@/hooks/useWorkflowInvocation";
import { usePublishStatus } from "@/hooks/data-fetching/usePublishForecast";
import { format } from "date-fns";
import Loader from "@workspace/ui/components/loader";
import { useRBAC } from "@/contexts/rbac-context";
import { hasPermission } from "@/utils/rbac-utils";
import { InfoIcon } from "@workspace/ui/components/dashboard/info-icon";

interface PaginationInfo {
  page: number;
  pageSize: number;
  totalCount: number;
}

interface SourcesTableProps {
  sources: DemandSource[] | [];
  onEdit: (source: DemandSource) => void;
  onDelete: (sourceId: string) => void;
  pagination?: PaginationInfo;
  onPageChange?: (page: number) => void;
  onPageSizeChange?: (pageSize: number) => void;
  isLoading?: boolean;
  sortBy?: DemandSourcesSortBy | null;
  sortOrder?: DemandSourcesSortOrder;
  onSortChange?: (field: DemandSourcesSortBy) => void;
}

interface SourceRowActionsProps {
  source: DemandSource;
  onEdit: (source: DemandSource) => void;
  onDelete: (sourceId: string) => void;
  onInvokeWorkflow: (source: DemandSource) => Promise<void>;
  isInvoking: boolean;
  isPolling: boolean;
}

function SourceRowActions({
  source,
  onEdit,
  onDelete,
  onInvokeWorkflow,
  isInvoking,
  isPolling,
}: SourceRowActionsProps) {
  const isRunning = isInvoking || isPolling;
  const { roles } = useRBAC();
  const hasUpdateDemandSourcePermission = hasPermission(
    roles,
    "demand_source",
    "update",
  );
  const hasDeleteDemandSourcePermission = hasPermission(
    roles,
    "demand_source",
    "delete",
  );
  const hasInvokeDemandSourcePermission = hasPermission(
    roles,
    "demand_source",
    "invoke",
  );
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  
  const { data: publishStatusData, isLoading: isLoadingPublishStatus } =
    usePublishStatus(source.id, {
      enabled: isDropdownOpen,
    });

  const isPublished = publishStatusData?.data?.is_published ?? true;

  return (
    <DropdownMenu open={isDropdownOpen} onOpenChange={setIsDropdownOpen}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon_small"
          className={cn("h-8 w-8", "hover:bg-gray-100 dark:hover:bg-gray-800")}
        >
          <span className="sr-only">Open menu</span>
          <MoreVertical className="h-4 w-4 text-gray-500 dark:text-gray-400" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuItem
          onClick={() => onEdit(source)}
          className="gap-2 cursor-pointer"
        >
          {hasUpdateDemandSourcePermission ? (
            <>
              <Edit className="h-4 w-4" />
              <span>Edit</span>
            </>
          ) : (
            <>
              <Eye className="h-4 w-4" />
              <span>View</span>
            </>
          )}
        </DropdownMenuItem>
        {hasInvokeDemandSourcePermission && (
          <DropdownMenuItem
            onClick={() => onInvokeWorkflow(source)}
            disabled={isPublished || isRunning}
            className="gap-2 cursor-pointer"
          >
            <Play className="h-4 w-4" />
            <span>{isRunning ? "Running..." : "Run Forecast"}</span>
            {isLoadingPublishStatus && <Loader size={16} />}
          </DropdownMenuItem>
        )}
        {hasDeleteDemandSourcePermission && (
          <DropdownMenuItem
            onClick={() => onDelete(source.id)}
            className="gap-2 text-destructive focus:text-destructive cursor-pointer"
          >
            <Trash2 className="h-4 w-4" />
            <span>Delete</span>
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function SortableHeader({
  label,
  field,
  currentSortBy,
  currentSortOrder,
  onSortChange,
}: {
  label: string;
  field: DemandSourcesSortBy;
  currentSortBy?: DemandSourcesSortBy | null;
  currentSortOrder?: DemandSourcesSortOrder;
  onSortChange?: (field: DemandSourcesSortBy) => void;
}) {
  const isActive = currentSortBy === field;
  const Icon =
    !isActive ? ChevronsUpDown : currentSortOrder === "asc" ? ArrowUp : ArrowDown;
  return (
    <th
      className={cn(
        "px-6 py-4 text-left text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider",
        onSortChange && "cursor-pointer select-none hover:bg-gray-100 dark:hover:bg-gray-800/50"
      )}
      onClick={() => onSortChange?.(field)}
    >
      <div className="flex items-center gap-1.5">
        {label}
        {onSortChange && (
          <Icon
            className={cn(
              "h-4 w-4",
              isActive
                ? "text-gray-700 dark:text-gray-300"
                : "text-gray-400 dark:text-gray-500"
            )}
          />
        )}
      </div>
    </th>
  );
}

export default function SourcesTable({
  sources,
  onEdit,
  onDelete,
  pagination,
  onPageChange,
  onPageSizeChange,
  isLoading,
  sortBy,
  sortOrder,
  onSortChange,
}: SourcesTableProps) {
  const { invokeWorkflow, isInvoking, isPolling, reset } =
    useWorkflowInvocation();

  const handleInvokeWorkflow = async (source: DemandSource) => {
    reset(source.id);
    await invokeWorkflow(source.id, source.display_name);
  };

  const SKELETON_ROW_COUNT = 5;

  if (isLoading) {
    return (
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-background border-b border-gray-200 dark:border-gray-700">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                  Source Name
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                  Type
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                  Planning Bucket
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                  Created At
                </th>
                <th className="px-6 py-4 text-right text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-900 divide-y divide-gray-200 dark:divide-gray-800">
              {Array.from({ length: SKELETON_ROW_COUNT }).map((_, i) => (
                <tr key={i}>
                  <td className="px-6 py-4">
                    <Skeleton className="h-5 w-32" />
                  </td>
                  <td className="px-6 py-4">
                    <Skeleton className="h-5 w-24" />
                  </td>
                  <td className="px-6 py-4">
                    <Skeleton className="h-5 w-20" />
                  </td>
                  <td className="px-6 py-4">
                    <Skeleton className="h-5 w-28" />
                  </td>
                  <td className="px-6 py-4">
                    <Skeleton className="h-5 w-36" />
                  </td>
                  <td className="px-6 py-4 text-right">
                    <Skeleton className="h-8 w-8 ml-auto rounded" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (sources.length === 0) {
    return (
      <div className="bg-white dark:bg-background rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm p-12 text-center">
        <div className="max-w-md mx-auto space-y-3">
          <div className="w-16 h-16 mx-auto rounded-full bg-gray-100 dark:bg-background flex items-center justify-center">
            <svg
              className="w-8 h-8 text-gray-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M12 4v16m8-8H4"
              />
            </svg>
          </div>
          <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">
            No demand sources configured
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Get started by adding your first demand source. Click &quot;Add New
            Demand Source&quot; to begin.
          </p>
        </div>
      </div>
    );
  }

  const totalPages = pagination
    ? Math.ceil(pagination.totalCount / pagination.pageSize)
    : 1;

  const generatePageNumbers = () => {
    if (!pagination) return [];
    const pages: (number | string)[] = [];
    const maxVisiblePages = 4;

    if (totalPages <= maxVisiblePages) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else if (pagination.page <= 2) {
      pages.push(1, 2, 3, "...", totalPages);
    } else if (pagination.page >= totalPages - 2) {
      pages.push(1, "...", totalPages - 2, totalPages - 1, totalPages);
    } else {
      pages.push(
        1,
        "...",
        pagination.page - 1,
        pagination.page,
        pagination.page + 1,
        "...",
        totalPages,
      );
    }
    return pages;
  };

  return (
    <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50 dark:bg-background border-b border-gray-200 dark:border-gray-700">
            <tr>
              <SortableHeader
                label="Source Name"
                field="display_name"
                currentSortBy={sortBy}
                currentSortOrder={sortOrder}
                onSortChange={onSortChange}
              />
              <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                <div className="flex items-center gap-1">
                  Type
                  <InfoIcon infoTag="demand-source-list" size={12} />
                </div>
              </th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                <div className="flex items-center gap-1">
                  Planning Bucket
                  <InfoIcon infoTag="demand-source-list" size={12} />
                </div>
              </th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                <div className="flex items-center gap-1">
                  Status
                  <InfoIcon infoTag="demand-source-list" size={12} />
                </div>
              </th>
              <SortableHeader
                label="Created At"
                field="created_at"
                currentSortBy={sortBy}
                currentSortOrder={sortOrder}
                onSortChange={onSortChange}
              />
              <th className="px-6 py-4 text-right text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white dark:bg-background divide-y divide-gray-200 dark:divide-gray-800">
            {sources.map((source) => (
              <tr
                key={source.id}
                className="hover:bg-gray-50/50 dark:hover:bg-gray-800/30 transition-colors duration-150 group"
              >
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm font-medium dark:text-white text-gray-900 dark:text-gray-100">
                    {source.display_name}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm text-gray-600 dark:text-gray-400">
                    {source.type}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm capitalize text-gray-600 dark:text-gray-400">
                    {source.additional_config?.planning_flags
                      ?.planning_bucket || "N/A"}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center gap-2">
                    {isInvoking(source.id) || isPolling(source.id) ? (
                      <>
                        <Loader size={16} />
                        <span className="text-sm text-gray-600 dark:text-gray-400">
                          Running
                        </span>
                      </>
                    ) : source.status ? (
                      (() => {
                        const isFailed = [
                          "FAILED",
                          "ERROR",
                          "failed",
                          "error",
                        ].includes(source.status);
                        const isSuccess = [
                          "COMPLETED",
                          "SUCCESS",
                          "completed",
                          "success",
                        ].includes(source.status);
                        const label = source.status
                          .toLowerCase()
                          .split("_")
                          .map(
                            (word) =>
                              word.charAt(0).toUpperCase() + word.slice(1),
                          )
                          .join(" ");
                        const Icon = isFailed
                          ? XCircle
                          : isSuccess
                            ? CheckCircle2
                            : Clock;
                        return (
                          <>
                            <Icon
                              className={cn(
                                "h-4 w-4 shrink-0",
                                isFailed && "text-destructive",
                                isSuccess &&
                                  "text-green-600 dark:text-green-400",
                              )}
                            />
                            <span
                              className={cn("text-sm font-medium capitalize")}
                            >
                              {label}
                            </span>
                          </>
                        );
                      })()
                    ) : (
                      <span className="text-sm text-gray-400">—</span>
                    )}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm text-gray-600 dark:text-gray-400">
                    {format(source.created_at || "", "MMM d, yyyy h:mm a") ||
                      ""}
                  </div>
                </td>

                <td className="px-6 py-4 whitespace-nowrap text-right">
                  <SourceRowActions
                    source={source}
                    onEdit={onEdit}
                    onDelete={onDelete}
                    onInvokeWorkflow={handleInvokeWorkflow}
                    isInvoking={isInvoking(source.id)}
                    isPolling={isPolling(source.id)}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {pagination && pagination.totalCount > 0 && (
        <div className="flex items-center justify-between px-6 py-4 border-t border-gray-200 dark:border-border dark:bg-background">
          <div className="flex items-center gap-2">
            <span className="text-sm dark:text-white text-foreground">
              Showing {(pagination.page - 1) * pagination.pageSize + 1}
              {" - "}
              {Math.min(
                pagination.page * pagination.pageSize,
                pagination.totalCount,
              )}{" "}
              of {pagination.totalCount}
            </span>
            <Select
              value={pagination.pageSize.toString()}
              onValueChange={(v) => onPageSizeChange?.(parseInt(v))}
              disabled={isLoading}
            >
              <SelectTrigger className="w-20 h-8">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {[10, 20, 50].map((size) => (
                  <SelectItem key={size} value={size.toString()}>
                    {size}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onPageChange?.(pagination.page - 1)}
              disabled={pagination.page <= 1 || isLoading}
              className="h-8 px-3"
            >
              <ChevronLeft className="h-4 w-4" />
              Previous
            </Button>

            {generatePageNumbers().map((page, index) =>
              page === "..." ? (
                <span
                  key={`ellipsis-${index}`}
                  className="px-3 py-1 text-sm text-gray-400"
                >
                  ...
                </span>
              ) : (
                <Button
                  key={page}
                  variant={page === pagination.page ? "default" : "ghost"}
                  size="sm"
                  onClick={() => onPageChange?.(page as number)}
                  disabled={isLoading}
                  className="h-8 w-8 p-0"
                >
                  {page}
                </Button>
              ),
            )}

            <Button
              variant="ghost"
              size="sm"
              onClick={() => onPageChange?.(pagination.page + 1)}
              disabled={pagination.page >= totalPages || isLoading}
              className="h-8 px-3"
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
