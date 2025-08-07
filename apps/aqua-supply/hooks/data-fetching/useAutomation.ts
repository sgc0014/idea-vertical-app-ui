import { NODE_FAMILIES } from "@/utilities/constants";
import { ComponentType } from "react";
import { useQuery, UseQueryResult } from "@tanstack/react-query";
import { get, post, put, del, postForm } from "@/lib/http-client";
import { useMutation } from "@tanstack/react-query";
import { Edge, Node } from "@xyflow/react";
import queryClient from "@/lib/query-client";
import {
  WorkflowCompiledConfig,
  CompiledNodeConfig,
} from "@/contexts/automation-context";
import { useQueryClient } from "@tanstack/react-query";
import { MainResponse as Main } from "./types";

export interface Automation {
  id: string;
  name: string;
  description?: string;
  last_executed: string | null;
  last_modified: string;
  last_execution_status:
    | "running"
    | "not_started"
    | "paused"
    | "errored"
    | "completed"
    | "cancelled";
  created_by: {
    name: string;
    avatar?: string;
  };
  status: "active" | "inactive";
  next_execution: string | null;
  workflow_execution_id?: string;
}

export interface NodeType {
  id: string;
  name: string;
  icon?: React.ComponentType<{ className?: string }>;
  description?: string;
  options?: NodeOption[];
}

export interface NodeCategory {
  id: string;
  name: string;
  types: NodeType[];
}

export interface ComponentProperty {
  id: string;
  label: string;
  type: string;
  regex_validation?: string;
  is_required: boolean;
  tooltip?: string;
  default_value?: any;
  options?: any;
  api_endpoint?: string;
  api_json_path_for_label?: string;
  api_json_path_for_value?: string;
  auto_generated?: boolean;
  extendable_component_properties?: any[];
}

export interface IODefinition {
  id: string;
  label: string;
  support_data_types?: string[];
  data_type?: string;
  is_required: boolean;
  tooltip: string;
}

export interface NodeGroup {
  group_name: string;
  component_family: string;
  group_icon_light?: string;
  group_icon_dark?: string;
  components: Component[];
}

export interface Component {
  component_id: any;
  component_type: string;
  component_icon_light?: string;
  component_icon_dark?: string;
  component_tool_tip: string;
  component_description?: string;
  component_name: ComponentProperty;
  predefined_properties: ComponentProperty[];
  inputs?: any[];
  outputs?: any[];
  edge_data_type?: string;
}

interface NodeOption {
  component_type: string;
  component_label: string;
  component_tool_tip: string;
  predefined_properties: ComponentProperty[];
  inputs: IODefinition[];
  outputs: IODefinition[];
  icon?: ComponentType<{ className?: string }>;
}

export const INITIAL_TRIGGER_NODE_DATA = {
  component_id: {
    id: "trigger-handler-node-1",
    label: "",
    type: "uuid",
    regex_validation: ".*",
    is_required: true,
    tooltip: "",
    default_value: "",
    value: "trigger-handler-node-1",
  },
  component_type: "Trigger",
  component_family: NODE_FAMILIES.TRIGGER,
  component_name: {
    default_value: "Add Trigger",
  },
  isHandler: true,
  inputs: [],
  outputs: [
    {
      id: "trigger",
      label: "Trigger",
      data_type: "Trigger",
      tooltip: "Trigger output",
      is_required: true,
    },
  ],
};

export const INITIAL_ACTION_NODE_DATA = {
  component_id: {
    id: "action-handler-node-1",
    label: "",
    type: "uuid",
    regex_validation: ".*",
    is_required: true,
    tooltip: "",
    default_value: "",
    value: "action-handler-node-1",
  },
  component_type: "Action",
  component_family: NODE_FAMILIES.ACTION,
  component_name: {
    default_value: "Add Action",
  },
  isHandler: true,
  inputs: [],
  outputs: [],
};

const EDGE_COLOR = "hsl(var(--gray-400))";

export interface CustomEdge extends Edge {
  isIterateOutput?: boolean;
}

export const createEdgeData = (
  sourceId: string,
  targetId: string,
  otherOptions: Partial<CustomEdge> = {}
) => ({
  id: `e-${Math.random()}`,
  source: sourceId,
  target: targetId,
  type: "plus",
  animated: false,
  style: {
    strokeWidth: 6,
    stroke: EDGE_COLOR,
  },
  ...otherOptions,
});

interface WorkflowManifest {
  id: string;
  manifest: NodeGroup[];
}

interface MainResponse<T> {
  data: {
    result: T;
  };
  message: string;
  status: number;
}

export const useWorkflowManifest = () => {
  return useQuery<MainResponse<WorkflowManifest>, Error>({
    queryKey: ["workflow", "manifests"],
    queryFn: () => get("/workflow/manifests"),
    refetchOnWindowFocus: false,
  });
};

interface WorkflowListResponse {
  message: string;
  status_code: number;
  code: number;
  data: {
    results: Array<{
      id: string;
      mage_pipeline_id: string;
      title: string;
      description?: string;
      is_active: boolean;
      created_at: string;
      updated_at: string;
      created_by: string;
      updated_by: string;
      next_execution: string | null;
      workflow_execution_id: string;
      last_execution_status:
        | "running"
        | "not_started"
        | "paused"
        | "errored"
        | "completed"
        | "cancelled";
    }>;
    total_count: number;
    page: number;
    page_size: number;
  };
}

interface WorkflowListParams {
  page?: number;
  pageSize?: number;
  search?: string;
  sort_by?: string;
  sort_order?: "asc" | "desc";
  project_id?: string;
}

export const useWorkflowList = ({
  page,
  pageSize,
  search = "",
  sort_by = "",
  sort_order = "asc",
  project_id,
}: WorkflowListParams = {}): UseQueryResult<
  | {
      data: Automation[];
      pagination: {
        totalCount: number;
        currentPage: number;
        pageSize: number;
      };
    }
  | undefined
> => {
  // If page and pageSize are not provided, fetch all workflows without pagination
  const shouldFetchAll = page === undefined && pageSize === undefined;

  return useQuery({
    queryKey: [
      "workflows",
      page,
      pageSize,
      search,
      sort_by,
      sort_order,
      shouldFetchAll,
      project_id,
    ],
    queryFn: async () => {
      if (shouldFetchAll) {
        // Fetch all workflows without pagination params
        const response = await get<WorkflowListResponse>("/workflow/fetch", {
          params: { ...(project_id ? { project_id } : {}) },
        });

        const workflows = response.data.results.map((workflow) => ({
          id: workflow.id,
          name: workflow.title,
          description: workflow.description,
          last_executed: workflow.updated_at,
          last_modified: workflow.updated_at,
          last_execution_status: workflow.last_execution_status,
          created_by: {
            name: workflow.created_by,
            avatar: undefined,
          },
          status: (workflow.is_active ? "active" : "inactive") as
            | "active"
            | "inactive",
          next_execution: workflow.next_execution,
          workflow_execution_id: workflow.workflow_execution_id,
        }));

        return {
          data: workflows,
          pagination: {
            totalCount: response.data.total_count,
            currentPage: 1,
            pageSize: response.data.total_count,
          },
        };
      } else {
        // Fetch with pagination params
        const params = [
          `page=${page || 1}`,
          `page_size=${pageSize || 10}`,
          ...(search ? [`search=${encodeURIComponent(search)}`] : []),
          ...(sort_by ? [`sort_by=${encodeURIComponent(sort_by)}`] : []),
          ...(sort_order
            ? [`sort_order=${encodeURIComponent(sort_order)}`]
            : []),
          ...(project_id
            ? [`project_id=${encodeURIComponent(project_id)}`]
            : []),
        ].join("&");
        const response = await get<WorkflowListResponse>(
          `/workflow/fetch?${params}`
        );

        const workflows = response.data.results.map((workflow) => ({
          id: workflow.id,
          name: workflow.title,
          description: workflow.description,
          last_executed: workflow.updated_at,
          last_modified: workflow.updated_at,
          last_execution_status: workflow.last_execution_status,
          created_by: {
            name: workflow.created_by,
            avatar: undefined,
          },
          status: (workflow.is_active ? "active" : "inactive") as
            | "active"
            | "inactive",
          next_execution: workflow.next_execution,
          workflow_execution_id: workflow.workflow_execution_id,
        }));

        return {
          data: workflows,
          pagination: {
            totalCount: response.data.total_count,
            currentPage: page || 1,
            pageSize: pageSize || 10,
          },
        };
      }
    },
  });
};

interface TriggerResponse {
  id: string;
  status: string;
}
interface triggerWorkflowPayloadType {
  workflowId: string;
  nodes?: Node[];
  edges?: Edge[];
  config?: Record<string, CompiledNodeConfig>;
  triggers?: Record<string, CompiledNodeConfig>;
}

export const useTriggerWorkflow = () => {
  return useMutation<
    { data: TriggerResponse },
    Error,
    triggerWorkflowPayloadType
  >({
    mutationFn: (triggerWorkflowPayload: triggerWorkflowPayloadType) =>
      post<{ data: TriggerResponse }>(
        `/workflow/invoke/${triggerWorkflowPayload?.workflowId}`,
        {
          workflow_id: triggerWorkflowPayload?.workflowId,
          canvas_config:
            triggerWorkflowPayload?.nodes && triggerWorkflowPayload?.edges
              ? {
                  nodes: triggerWorkflowPayload?.nodes,
                  edges: triggerWorkflowPayload?.edges,
                }
              : undefined,
          config: triggerWorkflowPayload?.config,
          triggers: triggerWorkflowPayload?.triggers,
        }
      ),
    onSuccess: (response) => {
      // queryClient.invalidateQueries({ queryKey: ['workflows'] });
      // queryClient.invalidateQueries({ queryKey: ['execution-logs'] });
      return response;
    },
  });
};

export interface WorkflowCreateResponse {
  data: {
    id: string;
    ui_config: any;
  };
  status_code: number;
  message: string;
}

export interface CanvasConfig {
  nodes: any[];
  edges: any[];
  [key: string]: any;
}

export const useCreateWorkflow = () => {
  return useMutation<
    WorkflowCreateResponse,
    Error,
    WorkflowCompiledConfig & { canvas_config: CanvasConfig; ui_config?: any }
  >({
    mutationFn: (data) => {
      // Extract canvas_config and ui_config from data, ensure proper typing
      const { canvas_config, ui_config, project_id, ...workflowData } =
        data as any;

      // Prepare the data with additional properties
      const apiData = {
        ...workflowData,
        canvas_config,
        ui_config,
        status: "active",
      };

      // Always include project_id if present
      if (project_id !== undefined) {
        apiData.project_id = project_id;
      }

      return post("/workflow/create", apiData);
    },
    onSuccess: (response) => {
      if (response?.status_code === 200) {
        queryClient.invalidateQueries({ queryKey: ["workflows"] });
      }
    },
  });
};

export const useUpdateWorkflow = (workflowId: string) => {
  return useMutation<
    WorkflowCreateResponse,
    Error,
    WorkflowCompiledConfig & { canvas_config?: CanvasConfig; ui_config?: any }
  >({
    mutationFn: (data) => {
      // Extract canvas_config and ui_config from data, ensure proper typing
      const { canvas_config, ui_config, project_id, ...workflowData } =
        data as any;

      // Prepare the data with additional properties
      const apiData: any = {
        ...workflowData,
      };

      // Only include ui_config if it's provided
      if (ui_config !== undefined) {
        apiData.ui_config = ui_config;
      }

      // Only include canvas_config if it's provided
      if (canvas_config !== undefined) {
        apiData.canvas_config = canvas_config;
      }

      // Always include project_id if present
      if (project_id !== undefined) {
        apiData.project_id = project_id;
      }

      return put(`/workflow/update/${workflowId}`, apiData);
    },
    onSuccess: (response) => {
      if (response?.status_code === 200) {
        queryClient.invalidateQueries({ queryKey: ["workflows"] });
        queryClient.invalidateQueries({ queryKey: ["workflow", workflowId] });
        queryClient.invalidateQueries({
          queryKey: ["workflow-versions", workflowId],
        });
      }
      return response;
    },
  });
};

export const useUpdateWorkflowStatus = (workflowId: string) => {
  return useMutation<
    WorkflowCreateResponse,
    Error,
    { status: "active" | "inactive" }
  >({
    mutationFn: (data) => {
      // Prepare the data with additional properties
      const apiData = {
        status: data.status,
      };

      return put(`/workflow/update/${workflowId}`, apiData);
    },
    onSuccess: (response) => {
      if (response?.status_code === 200) {
        queryClient.invalidateQueries({ queryKey: ["workflows"] });
        queryClient.invalidateQueries({ queryKey: ["workflow", workflowId] });
      }
    },
  });
};

export interface BulkDeleteWorkflowResponse {
  successful_deletions: string[];
  failed_deletions: { workflow_id: string; reason: string }[];
  total_requested: number;
  total_successful: number;
  total_failed: number;
}

interface BulkDeleteWorkflowApiResponse {
  message: string;
  status_code: number;
  code: number;
  data: BulkDeleteWorkflowResponse;
}

// Mutation for deleting a single workflow by ID
export const useDeleteWorkflowById = () => {
  return useMutation<{ status_code: number; message: string }, Error, string>({
    mutationFn: (workflowId: string) => del(`/workflow/delete/${workflowId}`),
    onSuccess: (response) => {
      if (response?.status_code === 200) {
        queryClient.invalidateQueries({ queryKey: ["workflows"] });
      }
    },
  });
};

// Mutation for bulk deleting multiple workflows
export const useDeleteWorkflows = () => {
  return useMutation<
    BulkDeleteWorkflowApiResponse,
    Error,
    { workflow_ids: string[] }
  >({
    mutationFn: (data) => del("/workflow/bulk_delete", data),
    onSuccess: (response) => {
      if (response?.status_code === 200) {
        queryClient.invalidateQueries({ queryKey: ["workflows"] });
      }
    },
  });
};

// Hook to cancel workflow execution
export const useCancelWorkflowExecution = () => {
  return useMutation<void, Error, string>({
    mutationFn: (executionId: string) => get(`/workflow/cancel/${executionId}`),
    onSuccess: () => {
      // Invalidate both workflow list and execution logs to reflect the cancelled status
      queryClient.invalidateQueries({ queryKey: ["workflows"] });
      queryClient.invalidateQueries({ queryKey: ["execution-logs"] });
    },
  });
};

interface WorkflowDetailResponse {
  message: string;
  status_code: number;
  code: number;
  data: {
    result: {
      id: string;
      title: string;
      description?: string;
      tags?: string[];
      config: Record<string, CompiledNodeConfig>;
      triggers: Record<string, CompiledNodeConfig>;
      canvas_config: CanvasConfig;
      is_active: boolean;
      created_at: string;
      updated_at: string;
      created_by: string;
      updated_by: string;
      next_execution: string | null;
      workflow_execution_id: string | null;
      last_execution_status: string | null;
    };
  };
}

export const useWorkflowById = (workflowId: string | null, options?: any) => {
  return useQuery<{
    workflow: {
      id: string;
      title: string;
      description?: string;
      tags?: string[];
      config: Record<string, CompiledNodeConfig>;
      triggers: Record<string, CompiledNodeConfig>;
      canvas_config: CanvasConfig;
      is_active: boolean;
    };
  }>({
    queryKey: ["workflow", workflowId],
    queryFn: async () => {
      if (!workflowId) {
        throw new Error("Automation ID is required");
      }

      const response = await get<WorkflowDetailResponse>(
        `/workflow/fetch/${workflowId}`
      );
      return {
        workflow: {
          id: response.data.result.id,
          title: response.data.result.title,
          description: response.data.result.description,
          tags: response.data.result.tags || [],
          config: response.data.result.config,
          triggers: response.data.result.triggers,
          canvas_config: response.data.result.canvas_config,
          is_active: response.data.result.is_active,
        },
      };
    },
    enabled: !!workflowId,
    ...options,
  });
};

// --- Versioning support for workflows/automations ---
export interface WorkflowVersion {
  id: string;
  workflow_id: string;
  changes: {
    type: string;
    description: string;
    fields_changed: string[];
    summary: string;
    change_count: number;
  };
  version_number?: string;
  version_name?: string;
  user_id: string;
  user_display_name: string;
  user_profile?: string;
  created_on: string;
  updated_at: string;
  is_selected: boolean;
}

export const useGetWorkflowVersions = (workflowId: string, options?: any) => {
  return useQuery<WorkflowVersion[], Error>({
    queryKey: ["workflow-versions", workflowId],
    queryFn: async () => {
      if (!workflowId) {
        throw new Error("Automation ID is required");
      }

      const response = await get<MainResponse<WorkflowVersion>>(
        `/workflow/get_all_workflow_version/${workflowId}`
      );
      return response?.data?.result;
    },
    enabled: !!workflowId,
    ...options,
  });
};

interface WorkflowVersionRename {
  workflowId: string;
  workflow_version_id: string;
  version_name: string;
}

export const useRenameWorkflowVersion = () => {
  const queryClient = useQueryClient();
  return useMutation<unknown, Error, WorkflowVersionRename>({
    mutationFn: ({
      workflowId,
      version_name,
      workflow_version_id,
    }: WorkflowVersionRename) =>
      put(`/workflow/update/${workflowId}`, {
        version_name,
        workflow_version_id,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["workflow-versions"] });
    },
  });
};
export interface AutomationVersionRestore {
  update_version_status: boolean;
  workflow_version_id: string;
  workflowId: string;
}

export const useRestoreAutomationVersion = () => {
  const queryClient = useQueryClient();
  return useMutation<unknown, Error, AutomationVersionRestore>({
    mutationFn: ({ update_version_status, workflow_version_id, workflowId }) =>
      put(`/workflow/update/${workflowId}`, {
        update_version_status,
        workflow_version_id,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["agent-versions"] });
      queryClient.invalidateQueries({ queryKey: ["agent"] });
    },
  });
};

// Import JSON to workflow

export interface ImportWorkflowCanvasPayload {
  file: File;
  name: string;
  description?: string;
}

export const useImportWorkFlowCanvas = () => {
  return useMutation<
    Main<{ results: { data: { id: string } }[] }>,
    Error,
    ImportWorkflowCanvasPayload
  >({
    mutationFn: ({ file, name, description }) => {
      const formData = new FormData();
      // Here the BE accepts multiple file, for each file loop over and add files
      formData.append("files", file);
      // Won't be requiring name and description for import later
      formData.append("name", name);
      formData.append("description", description ?? "");
      return postForm("/workflow/import_workflow_canvas", formData, {
        isMultiPartForm: true,
      });
    },
  });
};

// Export JSON from Workflow
export interface ExportWorkflowCanvasPayload {
  workflow_ids: string[];
  name: string;
  description: string;
}

export const useExportWorkFlowCanvas = () => {
  return useMutation<Blob, Error, ExportWorkflowCanvasPayload>({
    mutationFn: (data) => post("/workflow/export_canvas", data),
  });
};
