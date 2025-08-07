import { useQuery, UseQueryResult } from "@tanstack/react-query";
import { get } from "@/lib/http-client";
import { formatLogs, FormattedLog } from "@/utilities/formatLogs";
import { NodeExecutionType } from "@/contexts/automation-context";
import { MainResponse } from "./types";

interface ExecutionResponse {
  message: string;
  status_code: number;
  code: number;
  data: {
    results: Array<{
      id: string;
      mage_trigger_id: string;
      last_execution_status:
        | "running"
        | "not_started"
        | "paused"
        | "errored"
        | "completed"
        | "cancelled";
      next_execution: string | null;
      created_at: string;
      updated_at: string;
      created_by: string;
      updated_by: string;
      completed_at: string | null;
    }>;
    total_count: number;
    page: number;
    page_size: number;
  };
}

export type AutomationLog = ExecutionResponse["data"]["results"][0];

interface PaginationParams {
  page: number;
  pageSize: number;
}

export const useAutomationLogs = (
  workflowId: string,
  { page = 1, pageSize = 10 }: PaginationParams
): UseQueryResult<{
  data: AutomationLog[];
  pagination: {
    totalCount: number;
    currentPage: number;
    pageSize: number;
  };
}> => {
  return useQuery({
    queryKey: ["workflow", workflowId, "executions", page, pageSize],
    queryFn: async () => {
      const response = await get<ExecutionResponse>(
        `/workflow/fetch/${workflowId}/executions?page=${page}&page_size=${pageSize}`
      );

      return {
        data: response.data.results,
        pagination: {
          totalCount: response.data.total_count,
          currentPage: page,
          pageSize: pageSize,
        },
      };
    },
  });
};

interface LogsResponse {
  data: {
    result: {
      status: boolean;
      message: string;
      execution_status: string;
      logs: Array<{
        level: string;
        message: string;
        log_time: string;
        block_uuid?: string;
        pipeline_run_id?: number;
        cpu?: number;
        memory?: number;
        [key: string]: any;
      }>;
    };
  };
}

export const useExecutionLogs = (
  executionId: string | null,
  nodeId: string | null = null,
  enabled: boolean = false,
  pollingInterval: number | false = 2000
): UseQueryResult<
  | {
      logs: FormattedLog[];
      executionStatus: string;
      component_id?: string;
    }
  | undefined
> => {
  return useQuery({
    queryKey: ["workflow", "execution", executionId, "logs"],
    queryFn: async () => {
      const queryParams = nodeId ? { component_id: nodeId } : undefined;
      const response = await get<LogsResponse>(
        `/workflow/logs/fetch/${executionId}`,
        {
          params: queryParams,
        }
      );
      return {
        logs: formatLogs(response.data.result.logs),
        executionStatus: response.data.result.execution_status,
        component_id: nodeId ?? undefined,
      };
    },
    enabled: enabled && !!executionId,
    refetchInterval: pollingInterval,
  });
};

export const useGetWorkflowComponentStatus = (
  executionId: string | null,
  enabled: boolean = false,
  pollingInterval: number = 2000
): UseQueryResult<
  | {
      result: NodeExecutionType[];
      workflow_execution_status: string;
    }
  | undefined
> => {
  return useQuery({
    queryKey: ["workflow", "component_status", executionId],
    queryFn: async () => {
      if (!executionId) {
        return;
      }
      const response = await get<
        MainResponse<{
          result: NodeExecutionType[];
          workflow_execution_status: string;
        }>
      >(`/workflow/polling/get_workflow_component_status`, {
        params: {
          workflow_execution_id: executionId,
        },
      });

      return response.data;
    },
    enabled: enabled && !!executionId,
    refetchInterval: pollingInterval,
  });
};

export interface ComponentActivityType {
  component_checkpoints: {
    input_value: {
      [key: string]: string;
    };
    output_value: string;
  };
  component_id: string;
  component_name: string;
  excution_message: string;
  status: string;
}

export const useComponentActivityDetails = (
  executionId: string,
  componentId: string,
  enabled: boolean = false
): UseQueryResult<{ result: ComponentActivityType } | undefined> => {
  return useQuery({
    queryKey: [
      "workflow",
      "component",
      executionId,
      componentId,
      "activity_details",
    ],
    queryFn: async () => {
      if (!executionId || !componentId) {
        return undefined;
      }
      const response = await get<
        MainResponse<{ result: ComponentActivityType }>
      >(`/workflow/get_workflow_component_activity_details`, {
        params: {
          workflow_execution_id: executionId,
          component_id: componentId,
        },
      });
      return response.data;
    },
    enabled: !!enabled && !!executionId && !!componentId,
  });
};
