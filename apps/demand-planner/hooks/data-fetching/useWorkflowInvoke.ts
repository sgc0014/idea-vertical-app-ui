import { useMutation, useQuery } from "@tanstack/react-query";
import { post, get } from "@/lib/http-client";
import { MainResponse } from "./types";
import { useState, useEffect } from "react";

const WORKFLOW_BASE_URL = "https://dev-demand-planning.ideaboxai.com";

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

// Helper function to make API calls with custom base URL
async function httpClientWithCustomBaseURL<T>(
  endpoint: string,
  baseURL: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getAuthToken();
  const url = new URL(endpoint, baseURL);

  const headers: HeadersInit = {
    "Content-Type": "application/json",
    ...(token && { Authorization: `Bearer ${token}` }),
    ...(options.headers as HeadersInit),
  };

  const response = await fetch(url.toString(), {
    ...options,
    headers,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.message || `HTTP error! status: ${response.status}`);
  }

  return response.json();
}

function getAuthToken(): string | undefined {
  if (typeof window === "undefined") return undefined;
  const cookies = document.cookie.split(";");
  const tokenCookie = cookies.find((cookie) =>
    cookie.trim().startsWith("auth_token=")
  );
  return tokenCookie?.split("=")[1];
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
      return await httpClientWithCustomBaseURL<CreateWorkflowApiResponse>(
        "/workflow/create",
        WORKFLOW_BASE_URL,
        {
          method: "POST",
          body: JSON.stringify(payload),
        }
      );
    },
  });
};

export const useInvokeWorkflow = () => {
  return useMutation<
    MainResponse<WorkflowInvokeResponse>,
    Error,
    { workflowId: string }
  >({
    mutationFn: async ({ workflowId }) => {
      // Using HORIZON_BASE_URL (api-dev.ideaboxai.com) for workflow endpoints
      return await post<MainResponse<WorkflowInvokeResponse>>(
        `/workflow/invoke/${workflowId}`,
        { workflow_id: workflowId },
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
    `/ml-engine/polling/${mlBuilderId}/status`,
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

// Combined hook for invoke and polling
export const useInvokeWorkflowWithPolling = () => {
  const [mlBuilderId, setMlBuilderId] = useState<string | null>(null);
  const [shouldPoll, setShouldPoll] = useState(false);

  const createWorkflowMutation = useCreateWorkflow();
  const invokeMutation = useInvokeWorkflow();
  const statusQuery = useWorkflowStatusPolling(mlBuilderId, shouldPoll);

  const invoke = async (builderId: string, sourceName: string) => {
    // Reset any previous state
    setShouldPoll(false);
    setMlBuilderId(null);

    try {
      setMlBuilderId(builderId);

      // Step 1: Check polling status first (reuse shared function)
      let statusResponse: MainResponse<PollingStatusResponse> | null = null;
      try {
        statusResponse = await fetchWorkflowStatus(builderId);
      } catch {
        // If status check fails (404, etc.), treat as no workflow exists
        statusResponse = null;
      }

      let workflowId: string | null = null;

      // Step 2: Check if status has workflow_id
      // workflow_id is now at data.workflow_id (not data.result.workflow_id)
      if (statusResponse?.data?.workflow_id) {
        // Workflow exists, use the workflow_id from status
        workflowId = statusResponse.data.workflow_id;
      } else {
        // Step 3: Workflow doesn't exist, create it first
        const createResponse = await createWorkflowMutation.mutateAsync({
          title: sourceName || `Workflow for ${builderId}`,
          builder_id: builderId,
        });

        // Check if workflow creation was successful
        // The create response has structure: { status: 200, message: "...", data: { data: { id: ... } } }
        if (createResponse.status && createResponse.status !== 200) {
          setShouldPoll(false);
          setMlBuilderId(null);
          throw new Error(createResponse.message || "Workflow creation failed");
        }

        // Check inner data structure
        if (
          createResponse.data?.code &&
          createResponse.data.code !== 0 &&
          createResponse.data.code !== 200
        ) {
          setShouldPoll(false);
          setMlBuilderId(null);
          throw new Error(
            createResponse.data.message || "Workflow creation failed"
          );
        }

        workflowId = createResponse.data?.data?.id || null;
        if (!workflowId) {
          setShouldPoll(false);
          setMlBuilderId(null);
          throw new Error("Failed to get workflow_id from create response");
        }
      }

      // Step 4: Invoke the workflow with the workflow_id
      const invokeResult = await invokeMutation.mutateAsync({
        workflowId: workflowId,
      });

      // Check if response indicates an error (non-zero code or error status)
      if (
        invokeResult.code &&
        invokeResult.code !== 0 &&
        invokeResult.code !== 200
      ) {
        setShouldPoll(false);
        setMlBuilderId(null);
        throw new Error(invokeResult.message || "Workflow invocation failed");
      }

      // Step 5: Start polling after successful invocation
      setShouldPoll(true);
      return invokeResult;
    } catch (error) {
      // Ensure polling is stopped and state is reset on error
      setShouldPoll(false);
      setMlBuilderId(null);
      throw error;
    }
  };

  // Stop polling when status indicates completion or error
  useEffect(() => {
    const executionStatus = statusQuery.data?.data?.workflow_execution_status;

    if (executionStatus) {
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
        setShouldPoll(false);
      }
    }
  }, [statusQuery.data?.data?.workflow_execution_status]);

  // Stop polling if there's an error in the query
  useEffect(() => {
    if (statusQuery.error) {
      setShouldPoll(false);
    }
  }, [statusQuery.error]);

  return {
    invoke,
    isLoading:
      createWorkflowMutation.isPending ||
      invokeMutation.isPending ||
      (shouldPoll && statusQuery.isFetching),
    error:
      createWorkflowMutation.error || invokeMutation.error || statusQuery.error,
    status: statusQuery.data?.data,
    isPolling: shouldPoll,
    invokingBuilderId: mlBuilderId,
    reset: () => {
      setShouldPoll(false);
      setMlBuilderId(null);
    },
  };
};
