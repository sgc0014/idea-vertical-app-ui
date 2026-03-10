import { useMutation, useQuery } from "@tanstack/react-query";
import { post, get } from "@/lib/http-client";
import { MainResponse } from "./types";
import React, { useState, useEffect, useRef } from "react";

interface WorkflowInvokeResponse {
  workflow_id: string;
  execution_id?: string;
  status?: string;
  message?: string;
}

interface ComponentExecutionResult {
  component_id: string;
  component_name: string;
  execution_time: string;
  status: string;
  execution_message: string;
}

export interface PollingStatusResponse {
  result: ComponentExecutionResult[];
  workflow_execution_status: string | null;
  workflow_id: string;
  execution_date: string;
}

interface CreateWorkflowPayload {
  title: string;
  builder_id: string;
}

interface CreateWorkflowResponse {
  message: string;
  status_code: number;
  code: number;
  data: {
    id: string;
    workflow_version_id: string;
    title: string;
    config?: any;
    triggers?: any;
    canvas_config?: any;
    tags?: any[];
  };
}

interface CreateWorkflowApiResponse {
  status: number;
  message: string;
  data: CreateWorkflowResponse;
}

export const useCreateWorkflow = () => {
  return useMutation<CreateWorkflowApiResponse, Error, CreateWorkflowPayload>({
    mutationFn: async (payload) => {
      // Using custom base URL for workflow/create endpoint
      return await post<CreateWorkflowApiResponse>("/workflow/create", payload);
    },
  });
};

export const useInvokeWorkflow = () => {
  return useMutation<
    MainResponse<WorkflowInvokeResponse>,
    Error,
    { workflowId: string, invokingFromWorkbench?: boolean }
  >({
    mutationFn: async ({ workflowId, invokingFromWorkbench }) => {
      const payload = {
        workflow_id: workflowId,
        workflow_data:{}
      };
      if (invokingFromWorkbench) {
        payload.workflow_data =  {
          components_run: ["ML Training Component", "ML Inference Component"],
        };
      }
      // Using HORIZON_BASE_URL (api-dev.ideaboxai.com) for workflow endpoints
      return await post<MainResponse<WorkflowInvokeResponse>>(
        `/workflow/invoke/${workflowId}`,
       payload,
        { useHorizonUrl: true }
      );
    },
  });
};

// Shared function to fetch workflow status (reused by both hooks)
async function fetchWorkflowStatus(
  mlBuilderId: string
): Promise<MainResponse<PollingStatusResponse>> {
  const response = await get<MainResponse<PollingStatusResponse>>(
    `/ml-builder/polling/${mlBuilderId}/status`,
    { useHorizonUrl: true }
  );

  // Check if response indicates an error
  if (response.code && response.code !== 0 && response.code !== 200) {
    throw new Error(response.message || "Status check failed");
  }

  return response;
}

export const useCheckWorkflowStatus = (mlBuilderId: string | null) => {
  return useQuery<MainResponse<PollingStatusResponse>, Error>({
    queryKey: ["workflow-status-check", mlBuilderId],
    queryFn: async () => {
      if (!mlBuilderId) {
        throw new Error("ML Builder ID is required");
      }
      return fetchWorkflowStatus(mlBuilderId);
    },
    enabled: !!mlBuilderId,
    retry: false,
    refetchOnWindowFocus: false,
  });
};

export const useWorkflowStatusPolling = (
  mlBuilderId: string | null,
  enabled: boolean = false
) => {
  return useQuery<MainResponse<PollingStatusResponse>, Error>({
    queryKey: ["workflow-status", mlBuilderId],
    queryFn: async () => {
      if (!mlBuilderId) {
        throw new Error("ML Builder ID is required");
      }
      return fetchWorkflowStatus(mlBuilderId);
    },
    enabled: enabled && !!mlBuilderId,
    refetchInterval: (query) => {
      // Stop polling if there's an error
      if (query?.state?.error) {
        return false;
      }

      // Check workflow_execution_status (result is now an array)
      const executionStatus =
        query?.state?.data?.data?.workflow_execution_status;

      // Continue polling if status is "pending", "processing", "running", etc.
      // Stop polling if status is "COMPLETED", "SUCCESS", "FAILED", "ERROR" (uppercase)
      if (
        executionStatus === "COMPLETED" ||
        executionStatus === "SUCCESS" ||
        executionStatus === "FAILED" ||
        executionStatus === "ERROR" ||
        executionStatus === "completed" ||
        executionStatus === "success" ||
        executionStatus === "failed" ||
        executionStatus === "error"
      ) {
        return false;
      }
      return 2000; // Poll every 2 seconds
    },
    refetchOnWindowFocus: false,
    retry: false, // Don't retry on error, just stop polling
  });
};

const TERMINAL_STATUSES = [
  "COMPLETED",
  "SUCCESS",
  "completed",
  "success",
  "FAILED",
  "ERROR",
  "failed",
  "error",
];

function isTerminalStatus(status: string | null | undefined): boolean {
  return !!status && TERMINAL_STATUSES.includes(status);
}

export interface UseInvokeWorkflowWithPollingOptions {
  onTerminal?: (builderId: string, status: PollingStatusResponse) => void;
}

// Combined hook for invoke and polling (supports multiple parallel invocations)
export const useInvokeWorkflowWithPolling = (
  options?: UseInvokeWorkflowWithPollingOptions
) => {
  const [invokingBuilderIds, setInvokingBuilderIds] = useState<string[]>([]);
  const [pollingBuilderIds, setPollingBuilderIds] = useState<string[]>([]);
  const [statusByBuilderId, setStatusByBuilderId] = useState<
    Record<string, PollingStatusResponse>
  >({});

  const createWorkflowMutation = useCreateWorkflow();
  const invokeMutation = useInvokeWorkflow();
  const onTerminalRef = React.useRef(options?.onTerminal);
  onTerminalRef.current = options?.onTerminal;

  const runInvokeForBuilder = async (
    builderId: string,
    sourceName: string,
    invokingFromWorkbench?: boolean
  ) => {
    try {
      let statusResponse: MainResponse<PollingStatusResponse> | null = null;
      try {
        statusResponse = await fetchWorkflowStatus(builderId);
      } catch {
        statusResponse = null;
      }

      let workflowId: string | null = null;

      if (statusResponse?.data?.workflow_id) {
        workflowId = statusResponse.data.workflow_id;
      } else {
        const createResponse = await createWorkflowMutation.mutateAsync({
          title: sourceName || `Workflow for ${builderId}`,
          builder_id: builderId,
        });

        if (createResponse.status && createResponse.status !== 200) {
          throw new Error(createResponse.message || "Workflow creation failed");
        }

        if (
          createResponse.data?.code &&
          createResponse.data.code !== 0 &&
          createResponse.data.code !== 200
        ) {
          throw new Error(
            createResponse.data.message || "Workflow creation failed"
          );
        }

        workflowId = createResponse.data?.data?.id || null;
        if (!workflowId) {
          throw new Error("Failed to get workflow_id from create response");
        }
      }

      const invokeResult = await invokeMutation.mutateAsync({
        workflowId,
        invokingFromWorkbench,
      });

      if (
        invokeResult.code &&
        invokeResult.code !== 0 &&
        invokeResult.code !== 200
      ) {
        throw new Error(
          invokeResult.message || "Forecast failed. Please try again."
        );
      }

      setInvokingBuilderIds((prev) => prev.filter((id) => id !== builderId));
      setPollingBuilderIds((prev) =>
        prev.includes(builderId) ? prev : [...prev, builderId]
      );
      return invokeResult;
    } catch (error) {
      setInvokingBuilderIds((prev) => prev.filter((id) => id !== builderId));
      throw error;
    }
  };

  const invoke = async (
    builderId: string,
    sourceName: string,
    opts?: { invokingFromWorkbench?: boolean }
  ) => {
    setInvokingBuilderIds((prev) =>
      prev.includes(builderId) ? prev : [...prev, builderId]
    );
    await runInvokeForBuilder(
      builderId,
      sourceName,
      opts?.invokingFromWorkbench
    );
  };

  // Poll all active builder IDs
  const pollingKey = pollingBuilderIds.slice().sort().join(",");
  useEffect(() => {
    if (pollingBuilderIds.length === 0) return;

    const interval = setInterval(async () => {
      const ids = [...pollingBuilderIds];
      for (const id of ids) {
        try {
          const res = await fetchWorkflowStatus(id);
          const data = res?.data;
          if (!data) continue;

          setStatusByBuilderId((prev) => ({ ...prev, [id]: data }));

          const status = data.workflow_execution_status;
          if (isTerminalStatus(status)) {
            setPollingBuilderIds((prev) => prev.filter((bid) => bid !== id));
            onTerminalRef.current?.(id, data);
          }
        } catch {
          setPollingBuilderIds((prev) => prev.filter((bid) => bid !== id));
        }
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [pollingKey]);

  const isInvoking = (builderId: string) => invokingBuilderIds.includes(builderId);
  const isPolling = (builderId: string) => pollingBuilderIds.includes(builderId);
  const getStatus = (builderId: string) => statusByBuilderId[builderId];
  const isAnyLoading =
    invokingBuilderIds.length > 0 || pollingBuilderIds.length > 0;

  const reset = (builderId?: string) => {
    if (builderId) {
      setInvokingBuilderIds((prev) => prev.filter((id) => id !== builderId));
      setPollingBuilderIds((prev) => prev.filter((id) => id !== builderId));
      setStatusByBuilderId((prev) => {
        const next = { ...prev };
        delete next[builderId];
        return next;
      });
    } else {
      setInvokingBuilderIds([]);
      setPollingBuilderIds([]);
      setStatusByBuilderId({});
    }
  };

  return {
    invoke,
    isLoading: isAnyLoading,
    error: createWorkflowMutation.error || invokeMutation.error,
    statusByBuilderId,
    isInvoking,
    isPolling,
    getStatus,
    invokingBuilderIds,
    pollingBuilderIds,
    reset,
    // Legacy single-invocation shape for consumers that expect it
    status: undefined as PollingStatusResponse | undefined,
    invokingBuilderId: invokingBuilderIds[0] ?? pollingBuilderIds[0] ?? null,
  };
};
