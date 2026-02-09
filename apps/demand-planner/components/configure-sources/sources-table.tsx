import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Edit, Trash2, MoreVertical, Play } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { DemandSource } from "@/hooks/data-fetching/useDemandSources";
import { useWorkflowInvocation } from "@/hooks/useWorkflowInvocation";
import { usePublishStatus } from "@/hooks/data-fetching/usePublishForecast";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import Loader from "@workspace/ui/components/loader";
import type { PollingStatusResponse } from "@/hooks/data-fetching/useWorkflowInvoke";
import { Badge } from "@workspace/ui/components/badge";

interface SourcesTableProps {
  sources: DemandSource[] | [];
  onEdit: (source: DemandSource) => void;
  onDelete: (sourceId: string) => void;
}

interface SourceRowActionsProps {
  source: DemandSource;
  onEdit: (source: DemandSource) => void;
  onDelete: (sourceId: string) => void;
  onInvokeWorkflow: (source: DemandSource) => Promise<void>;
  isInvoking: boolean;
  isAnyInvoking: boolean;
}

function SourceRowActions({
  source,
  onEdit,
  onDelete,
  onInvokeWorkflow,
  isInvoking,
  isAnyInvoking,
}: SourceRowActionsProps) {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const { data: publishStatusData } = usePublishStatus(source.id, {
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
          <Edit className="h-4 w-4" />
          <span>View</span>
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => onInvokeWorkflow(source)}
          disabled={isPublished || isAnyInvoking}
          className="gap-2 cursor-pointer"
        >
          <Play className="h-4 w-4" />
          <span>{isInvoking ? "Invoking..." : "Invoke Workflow"}</span>
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => onDelete(source.id)}
          className="gap-2 text-destructive focus:text-destructive cursor-pointer"
        >
          <Trash2 className="h-4 w-4" />
          <span>Delete</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export default function SourcesTable({
  sources,
  onEdit,
  onDelete,
}: SourcesTableProps) {
  const { toast } = useToast();
  const { invokeWorkflow, isLoading, invokingSourceId, workflowStatus } =
    useWorkflowInvocation();

  // Track completed workflow statuses per source
  const [completedStatuses, setCompletedStatuses] = useState<
    Record<string, PollingStatusResponse>
  >({});

  // Update completed statuses when workflow completes
  useEffect(() => {
    if (
      workflowStatus &&
      invokingSourceId &&
      (workflowStatus.workflow_execution_status === "COMPLETED" ||
        workflowStatus.workflow_execution_status === "SUCCESS" ||
        workflowStatus.workflow_execution_status === "completed" ||
        workflowStatus.workflow_execution_status === "success" ||
        workflowStatus.workflow_execution_status === "FAILED" ||
        workflowStatus.workflow_execution_status === "ERROR" ||
        workflowStatus.workflow_execution_status === "failed" ||
        workflowStatus.workflow_execution_status === "error")
    ) {
      setCompletedStatuses((prev) => ({
        ...prev,
        [invokingSourceId]: workflowStatus,
      }));
    }
  }, [workflowStatus, invokingSourceId]);

  const handleInvokeWorkflow = async (source: DemandSource) => {
    if (isLoading) {
      toast({
        title: "Invocation in progress",
        description:
          "Please wait for the current invocation to complete before invoking another.",
        variant: "default",
      });
      return;
    }
    // Clear completed status when starting a new invocation
    setCompletedStatuses((prev) => {
      const updated = { ...prev };
      delete updated[source.id];
      return updated;
    });
    await invokeWorkflow(source.id, source.name);
  };

  if (sources.length === 0) {
    return (
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm p-12 text-center">
        <div className="max-w-md mx-auto space-y-3">
          <div className="w-16 h-16 mx-auto rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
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

  return (
    <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50 dark:bg-gray-800/50 border-b border-gray-200 dark:border-gray-700">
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
                Created At
              </th>
              <th className="px-6 py-4 text-right text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider"></th>
              <th className="px-6 py-4 text-right text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white dark:bg-gray-900 divide-y divide-gray-200 dark:divide-gray-800">
            {sources.map((source) => (
              <tr
                key={source.id}
                className="hover:bg-gray-50/50 dark:hover:bg-gray-800/30 transition-colors duration-150 group"
              >
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                    {source.name}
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
                  <div className="text-sm text-gray-600 dark:text-gray-400">
                    {format(source.created_at || "", "MMM d, yyyy h:mm a") ||
                      ""}
                  </div>
                </td>
                <td>
                  {(() => {
                    const isCurrentlyInvoking = invokingSourceId === source.id;
                    const currentStatus = isCurrentlyInvoking
                      ? workflowStatus
                      : completedStatuses[source.id];
                    const isCompleted =
                      currentStatus &&
                      (currentStatus.workflow_execution_status ===
                        "COMPLETED" ||
                        currentStatus.workflow_execution_status === "SUCCESS" ||
                        currentStatus.workflow_execution_status ===
                          "completed" ||
                        currentStatus.workflow_execution_status === "success");
                    const isFailed =
                      currentStatus &&
                      (currentStatus.workflow_execution_status === "FAILED" ||
                        currentStatus.workflow_execution_status === "ERROR" ||
                        currentStatus.workflow_execution_status === "failed" ||
                        currentStatus.workflow_execution_status === "error");

                    if (!currentStatus) return null;

                    return (
                      <div className="text-xs flex items-center gap-2">
                        {isCurrentlyInvoking && !isCompleted && !isFailed && (
                          <Loader size={16} />
                        )}
                        <Badge
                          variant={isCompleted ? "default" : isFailed ? "destructive" : "default"}
                             
                        >
                          Workflow{" "}
                          {currentStatus.workflow_execution_status
                            ? currentStatus.workflow_execution_status
                                .toLowerCase()
                                .split("_")
                                .map(
                                  (word) =>
                                    word.charAt(0).toUpperCase() + word.slice(1)
                                )
                                .join(" ")
                            : "Processing"}
                        </Badge>
                      </div>
                    );
                  })()}
                </td>

                <td className="px-6 py-4 whitespace-nowrap text-right">
                  <SourceRowActions
                    source={source}
                    onEdit={onEdit}
                    onDelete={onDelete}
                    onInvokeWorkflow={handleInvokeWorkflow}
                    isInvoking={invokingSourceId === source.id}
                    isAnyInvoking={isLoading}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
