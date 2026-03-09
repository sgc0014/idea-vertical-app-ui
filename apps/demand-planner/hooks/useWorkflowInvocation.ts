import { useCallback } from "react";
import {
  useInvokeWorkflowWithPolling,
  type PollingStatusResponse,
} from "@/hooks/data-fetching/useWorkflowInvoke";
import { useToast } from "@/hooks/use-toast";
import queryClient from "@/lib/query-client";

interface UseWorkflowInvocationOptions {
  onSuccess?: () => void;
  onFailure?: () => void;
  onComplete?: () => void;
}

/**
 * Reusable hook for workflow invocation with toast notifications.
 * Supports multiple parallel invocations; each completion/failure shows its own toast.
 */
export const useWorkflowInvocation = (
  options?: UseWorkflowInvocationOptions
) => {
  const { toast } = useToast();

  const handleTerminal = useCallback(
    (builderId: string, status: PollingStatusResponse) => {
      const executionStatus = status.workflow_execution_status;

      if (
        executionStatus === "COMPLETED" ||
        executionStatus === "SUCCESS" ||
        executionStatus === "completed" ||
        executionStatus === "success"
      ) {
        toast({
          title: "Workflow completed",
          description: "Workflow execution completed successfully.",
        });
        queryClient.invalidateQueries({ queryKey: ["demand-sources-list"] });
        options?.onComplete?.();
      } else if (
        executionStatus === "FAILED" ||
        executionStatus === "ERROR" ||
        executionStatus === "failed" ||
        executionStatus === "error"
      ) {
        toast({
          title: "Forecast failed",
          description: "Forecast failed. Please try again.",
          variant: "destructive",
        });
        queryClient.invalidateQueries({ queryKey: ["demand-sources-list"] });
        options?.onFailure?.();
      }
    },
    [toast, options]
  );

  const {
    invoke,
    isLoading,
    statusByBuilderId,
    isInvoking,
    isPolling,
    getStatus,
    reset,
    invokingBuilderId,
  } = useInvokeWorkflowWithPolling({ onTerminal: handleTerminal });

  const handleInvoke = useCallback(
    async (
      builderId: string,
      sourceName: string,
      extraConfig?: { invokingFromWorkbench?: boolean }
    ) => {
      try {
        toast({
          title: "Running forecast",
          description: "Forecast is running. Please wait for it to complete.",
        });
        await invoke(builderId, sourceName, {
          invokingFromWorkbench: extraConfig?.invokingFromWorkbench ?? false,
        });
        options?.onSuccess?.();
      } catch (err: unknown) {
        reset(builderId);
        const message =
          err instanceof Error ? err.message : "Failed to run forecast. Please try again.";
        toast({
          title: "Error",
          description: message,
          variant: "destructive",
        });
        options?.onFailure?.();
      }
    },
    [invoke, reset, toast, options]
  );

  return {
    invokeWorkflow: handleInvoke,
    isLoading,
    isInvoking,
    isPolling,
    getStatus,
    statusByBuilderId,
    invokingSourceId: invokingBuilderId,
    workflowStatus: invokingBuilderId
      ? (getStatus(invokingBuilderId) as PollingStatusResponse | undefined)
      : undefined,
    reset,
  };
};
