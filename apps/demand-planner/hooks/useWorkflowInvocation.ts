import { useEffect } from "react";
import {
  useInvokeWorkflowWithPolling,
  type PollingStatusResponse,
} from "@/hooks/data-fetching/useWorkflowInvoke";
import { useToast } from "@/hooks/use-toast";

interface UseWorkflowInvocationOptions {
  onSuccess?: () => void;
  onFailure?: () => void;
  onComplete?: () => void;
}

/**
 * Reusable hook for workflow invocation with toast notifications
 * Handles workflow invocation, polling, and status updates with user feedback
 */
export const useWorkflowInvocation = (
  options?: UseWorkflowInvocationOptions
) => {
  const { toast } = useToast();
  const { invoke, isLoading, status, isPolling, invokingBuilderId, reset } =
    useInvokeWorkflowWithPolling();

  // Show status updates when polling
  useEffect(() => {
    if (isPolling && status) {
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
        reset();
        options?.onComplete?.();
      } else if (
        executionStatus === "FAILED" ||
        executionStatus === "ERROR" ||
        executionStatus === "failed" ||
        executionStatus === "error"
      ) {
        toast({
          title: "Workflow failed",
          description: "Workflow execution failed.",
          variant: "destructive",
        });
        reset();
        options?.onFailure?.();
      }
    }
  }, [status, isPolling, toast, reset, options]);

  const handleInvoke = async (builderId: string, sourceName: string) => {
    try {
      toast({
        title: "Workflow invoking",
        description: "Workflow execution has been started successfully.",
      });
      await invoke(builderId, sourceName);

      options?.onSuccess?.();
    } catch (err: any) {
      reset();
      toast({
        title: "Error",
        description:
          err?.message || "Failed to invoke workflow. Please try again.",
        variant: "destructive",
      });
      options?.onFailure?.();
    }
  };

  return {
    invokeWorkflow: handleInvoke,
    isLoading: isLoading || isPolling,
    isPolling,
    invokingSourceId: invokingBuilderId,
    workflowStatus: status as PollingStatusResponse | undefined,
    reset,
  };
};
