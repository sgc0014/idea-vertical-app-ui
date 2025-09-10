import { del, get, post, put } from "@/lib/http-client";
import queryClient from "@/lib/query-client";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useRouter } from "next/router";
import { MainResponse } from "./types";
import {
  useInfiniteSelect,
  InfiniteSelectConfig,
} from "@/hooks/use-infinite-select";
import { columnNamePreferenceEnum } from "@/contexts/knowledge-base-context";

interface ResourceType {
  key: string;
  dark_icon_url: string;
  light_icon_url: string;
}

interface KnowledgeBaseManifest {
  resource_types: ResourceType[];
}

export const useGetKnowledgeBaseManifest = () => {
  return useQuery<MainResponse<KnowledgeBaseManifest>, Error>({
    queryKey: ["knowledgeBaseManifest"],
    queryFn: () => get("/knowledge-base/manifest"),
    staleTime: 1000 * 60 * 10, // Data remains fresh for 5 minutes
  });
};

export enum KnowledgeBaseType {
  UNSTRUCTURED = "UNSTRUCTURED",
  STRUCTURED = "STRUCTURED",
}

export interface KnowledgeBase {
  id: string;
  name: string;
  description: string;
  created_by: string;
  updated_by: string;
  created_on: string;
  updated_on: string;
  is_active: boolean;
  status: string;
  resource_types: string[];
  knowledge_base_type: KnowledgeBaseType;
  db_engine_credential_id: string | null;
  db_engine_name: string | null;
  db_structure_id: string | null;
  table_semantic_status: string | null;
  relation_semantic_status: string | null;
  vector_indexing_status: string | null;
  tags?: string[];
}

export interface KnowledgeBaseFile {
  id: string;
  kb_id: string;
  name: string;
  created_at: string;
  content_type: string;
  resource_types: string;
  status: string;
}

export interface PresignedUrl {
  key: string;
  file_name: string;
  presigned_url: string;
}
export type ColumnNamePreferenceType = columnNamePreferenceEnum; // Display mode for column names

export interface KnowledgeBaseDetail extends KnowledgeBase {
  s3_folder_name: string;
  presigned_urls: PresignedUrl[];
  files: KnowledgeBaseFile[];
  db_engine_id: string | null;
  display_mode: ColumnNamePreferenceType;
}

export interface SemanticsColumn {
  name: string;
  type: string;
  notNull: number;
  properties: {
    alias: string;
    description: string;
    displayName: string;
  };
}

export interface TableSemanticData {
  id: string;
  db_name: string;
  db_schema: string;
  db_table_name: string;
  db_table_semantic: {
    id: string;
    name: string;
    schema: string;
    columns: Array<SemanticsColumn>;
    database: string;
    primaryKey: string;
    properties: {
      schema: string;
      alias: string;
      database: string;
      description: string;
      displayName: string;
    };
    refreshTime: string;
  };
  is_relation_analyzed: boolean;
  is_semantic_analyzed: boolean;
  created_at: string;
  updated_at: string;
  db_structure_id: string;
  db_engine_credential_id: string;
  display_mode: ColumnNamePreferenceType;
  sample_data: Array<Record<string, string>> | null;
  table_identifier: string;
}

export interface TableRelationshipData {
  id: string;
  db_name: string;
  db_schema: string;
  db_table_name: string;
  db_table_relationship: {
    name: string;
    models: string[];
    joinType: string;
    condition: string;
    source_id: string;
    source_column: string;
    target_column: string;
    destination_id: string;
    description: string;
    source_alias: string;
    destination_alias: string;
    source_column_alias: string;
    destination_column_alias: string;
  };
  is_relationship_analyzed: boolean;
  is_ai_generated?: boolean;
  created_at: string;
  updated_at: string;
  db_structure_id: string;
  db_engine_credential_id: string;
  source_table_identifier: string;
  destination_table_identifier: string;
}

export interface SemanticResponse {
  results: {
    db_table_semantic_data: TableSemanticData[];
    db_table_relationship_data: TableRelationshipData[];
  };
}

export interface AddRelationPayload {
  db_structure_id: string;
  db_engine_credential_id: string;
  db_name: string;
  db_schema: string;
  db_table_name: string;
  db_table_relationship: {
    name: string;
    models: string[];
    joinType: string;
    condition: string;
    source_id: string;
    source_column: string;
    target_column: string;
    destination_id: string;
    description: string;
  };
}
export interface UpdateRelationPayload {
  id: string;
  db_structure_id: string;
  db_engine_credential_id: string;
  db_name: string;
  db_schema: string;
  db_table_name: string;
  db_table_relationship: {
    name: string;
    models: string[];
    joinType: string;
    condition: string;
    source_id: string;
    source_column: string;
    target_column: string;
    destination_id: string;
    description: string;
  };
}

export const useGetKnowledgeBases = (options?: {
  page?: number;
  pageSize?: number;
  search?: string;
  sort_by?: string;
  sort_order?: "asc" | "desc";
  disabled?: boolean;
  project_id?: string;
}) => {
  const {
    page,
    pageSize,
    search = "",
    sort_by = "",
    sort_order = "asc",
    disabled = false,
    project_id,
  } = options || {};

  // If page and pageSize are not provided, fetch all knowledge bases without pagination
  const shouldFetchAll = page === undefined && pageSize === undefined;

  return useQuery<
    MainResponse<{
      knowledge_bases: KnowledgeBase[];
      pagination?: { totalCount: number };
    }>,
    Error
  >({
    queryKey: [
      "knowledgeBases",
      page,
      pageSize,
      search,
      sort_by,
      sort_order,
      shouldFetchAll,
      project_id,
    ],
    queryFn: () => {
      if (shouldFetchAll) {
        // Fetch all knowledge bases without pagination params
        return get("/knowledge-base", {
          params: { ...(project_id ? { project_id } : {}) },
        });
      } else {
        // Fetch with pagination params
        return get("/knowledge-base", {
          params: {
            page: String(page || 1),
            page_size: String(pageSize || 10),
            ...(search ? { search } : {}),
            ...(sort_by ? { sort_by } : {}),
            ...(sort_order ? { sort_order } : {}),
            ...(project_id ? { project_id } : {}),
          },
        });
      }
    },
    enabled: !disabled,
  });
};

export const useGetKnowledgeBase = (id: string) => {
  return useQuery<MainResponse<KnowledgeBaseDetail>, Error>({
    queryKey: ["knowledgeBase", id],
    queryFn: () => get(`/knowledge-base/${id}`),
    enabled: !!id && id !== "unstructured" && id !== "structured",
  });
};

export const useGetTableSemanticsAndRelationship = (id: string | null) => {
  return useQuery<MainResponse<SemanticResponse>, Error>({
    queryKey: ["db_structure_id", id, "get_table_semantics_and_relationship"],
    queryFn: () =>
      get(
        `/knowledge-base/structured/get_table_semantics_and_relationship/${id}`
      ),
    enabled: !!id,
    staleTime: 60000, // Data remains fresh for 1 minute - prevents frequent refetching
    refetchOnWindowFocus: false, // Prevent refetching when window gets focus
  });
};

export interface CreateKnowledgeBaseData {
  name: string;
  description: string;
  knowledge_base_type: KnowledgeBaseType;
  db_structure_id?: string;
  project_id?: string;
  tags?: string[];
}

export const useUpdateKnowledgeBase = () => {
  return useMutation<
    MainResponse<KnowledgeBase>,
    Error,
    { id: string; data: Partial<CreateKnowledgeBaseData> }
  >({
    mutationFn: ({ id, data }) => put(`/knowledge-base/${id}`, data),
    onSuccess: (response, { id }) => {
      if (response?.status_code === 200) {
        queryClient.invalidateQueries({ queryKey: ["knowledgeBases"] });
        queryClient.invalidateQueries({ queryKey: ["knowledgeBase", id] });
      }
    },
  });
};

export const useCreateKnowledgeBase = () => {
  return useMutation<
    MainResponse<KnowledgeBase>,
    Error,
    CreateKnowledgeBaseData
  >({
    mutationFn: (data) => post("/knowledge-base", data),
    onSuccess: (response) => {
      if (response?.status_code === 200) {
        queryClient.invalidateQueries({ queryKey: ["knowledgeBases"] });
      }
    },
  });
};

export type ResourceTypeType = "markdown_text" | "file_system";

interface CreateKnowledgeBaseResourceData {
  resource_type: ResourceTypeType;
  kb_id: string;
  assets: {
    file_name: string;
    extension: string;
  }[];
}

interface CreateResourceResponse {
  resources: Array<{
    id: string;
    kb_id: string;
    name: string;
    created_at: string;
    content_type: string;
    resource_type: string;
    status: string;
  }>;
}

export interface DBEngineResponse {
  results: Array<DBEngineType>;
}

export interface DBEngineType {
  id: string;
  db_engine_name: string;
  manifest: {
    db_connection_config: Array<Record<string, string>>;
    [key: string]: unknown;
  };
  is_active: boolean;
}

export interface TestDBConnectionPayload {
  db_engine_id: string;
  db_engine_name: string;
  db_credentials: Record<string, unknown>;
}

export interface DBEnginePayload extends TestDBConnectionPayload {
  display_name: string;
  knowledge_base_id: string;
  db_engine_name: string;
}

export interface DBTablesListPayload {
  db_engine_credential_id: string;
}

export interface DBTablesList {
  database: string;
  tables: Array<string>;
  schema?: string | null;
}

export interface SaveDBEnglineTablesPayload {
  db_engine_credential_id: string;
  db_engine_name: string;
  selected_tables: Array<DBTablesList>;
}

export interface SaveDBTablesListPayload {
  db_engine_credential_id: string;
  db_engine_name: string;
  selected_tables: Array<DBTablesList>;
}

export interface SaveDBTablesListResponse {
  id: string;
  hierarchy_level: number;
  selected_tables: Array<DBTablesList>;
  is_selected: boolean;
  db_engine_credential_id: string;
}

export interface DBTablesListResponse {
  id: string;
  hierarchy_level: number;
  selected_tables: Array<DBTablesList>;
  is_selected: boolean;
  db_engine_credential_id: string;
  business_context: string;
}

export interface LimitedTableSemanticData {
  id: string;
  db_name: string;
  db_schema: string | null;
  db_table_name: string;
  table_identifier: string;
  db_structure_id: string;
  db_engine_credential_id: string;
}

export interface UpdateDBStructurePayload {
  db_structure_id: string;
  business_context: string;
  selected_semantics: Array<DBTablesList>;
}

export interface SelectedTable {
  database: string;
  tables: string[];
}

export interface UpdateDBStructureResponse {
  id: string;
  hierarchy_level: number;
  selected_tables: Array<SelectedTable>;
  table_semantic_status: string;
  relation_semantic_status: string;
  vector_indexing_status: string;
  is_selected: boolean;
  selected_semantics: unknown;
  business_context: string;
  db_engine_credential_id: string;
  created_at: Date;
  updated_at: Date;
}

export enum SemanticAnalysisStatusUpdate {
  is_semantic_analyzed = "is_semantic_analyzed",
  is_for_semantic_analysis = "is_for_semantic_analysis",
}

export interface UpdateSemanticAnalysisStatusPayload {
  db_table_semantic_ids: Array<string>;
  update_type: SemanticAnalysisStatusUpdate;
  update_value: boolean;
}

export enum MageTriggerSectionType {
  INGESTION = "INGESTION",
  SEMANTIC_ANALYSIS = "SEMANTIC_ANALYSIS",
  VECTOR_INDEX = "VECTOR_INDEX",
  SEMANTIC_RELATION = "SEMANTIC_RELATION",
}

export enum PollingProcessType {
  SEMANTIC_ANALYSIS = "semantic_analysis",
  RELATIONSHIP_ANALYSIS = "relationship_analysis",
  INGESTION = "ingestion",
  VECTOR_INDEXING = "vector_indexing",
}

export interface ExecuteMageTrigger {
  kb_id: string;
  db_structure_id: string;
  db_engine_credential_id: string;
  section_type: MageTriggerSectionType;
}

export interface ExecuteMageTriggerResponse {
  db_structure_id: string;
  db_engine_credential_id: string;
  trigger_id: string;
  pipipeline_id: string;
}

export interface StructuredKBPollingParams {
  process_type: PollingProcessType;
  db_structure_id: string;
}

export interface StructuredKBPollingResponse {
  status: string;
  total_analysis_count: number;
  analyzed_count: number;
  remaining: number;
  vector_indexing_status: string;
  table_semantic_status: string;
  relation_semantic_status: string;
}

export interface GetTableDetailsResponse {
  results: TableDetails[];
  technical_message: string;
}

export interface TableDetails {
  column_name: string;
  data_type: string;
  is_nullable: "NO" | "YES";
  column_key: string;
}

export interface GetTableDetailsPayload {
  db_engine_credential_id: string;
  table_name: string;
  db_name: string;
  schema_name?: string;
}

export const useCreateKnowledgeBaseResource = (kbId: string) => {
  return useMutation<
    MainResponse<CreateResourceResponse>,
    Error,
    CreateKnowledgeBaseResourceData
  >({
    mutationFn: (data) => post(`/knowledge-base/${kbId}/resources`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["knowledgeBase", kbId] });
    },
  });
};

export const useDeleteKnowledgeBaseResource = () => {
  const router = useRouter();
  const kbId = router.query.knowledge_base as string;
  return useMutation<void, Error, string>({
    mutationFn: (resourceId) =>
      del(`/knowledge-base/${kbId}/resources/${resourceId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["knowledgeBase", kbId] });
    },
  });
};

export const useDeleteKnowledgeBase = () => {
  return useMutation<MainResponse<void>, Error, string>({
    mutationFn: (kbId) => del(`/knowledge-base/${kbId}`),
    onSuccess: (response) => {
      if (response?.status_code === 200) {
        queryClient.invalidateQueries({ queryKey: ["knowledgeBases"] });
      }
    },
  });
};

export const useReindexKnowledgeBaseResource = (kbId: string) => {
  return useMutation<void, Error, string>({
    mutationFn: (resourceId) =>
      put(`/knowledge-base/${kbId}/resources/${resourceId}/reindex`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["knowledgeBases"] });
      queryClient.invalidateQueries({ queryKey: ["knowledgeBase", kbId] });
    },
  });
};

export const useReindexKnowledgeBase = () => {
  return useMutation<void, Error, string>({
    mutationFn: (kbId) => put(`/knowledge-base/${kbId}/reindex`),
    onSuccess: (_, kbId) => {
      queryClient.invalidateQueries({ queryKey: ["knowledgeBases"] });
      queryClient.invalidateQueries({ queryKey: ["knowledgeBase", kbId] });
    },
  });
};

export interface BulkDeleteKnowledgeBaseResponse {
  successful_deletions: string[];
  failed_deletions: { kb_id: string; reason: string }[];
  total_requested: number;
  total_successful: number;
  total_failed: number;
}

export const useBulkDeleteKnowledgeBase = () => {
  return useMutation<
    MainResponse<BulkDeleteKnowledgeBaseResponse>,
    Error,
    { kb_ids: string[] }
  >({
    mutationFn: (data) => del("/knowledge-base/bulk-delete", data),
    onSuccess: (response) => {
      if (response?.status_code === 200) {
        queryClient.invalidateQueries({ queryKey: ["knowledgeBases"] });
      }
    },
  });
};

interface FileStatusPollingOptions {
  onSuccess?: (fileId: string) => void;
  onError?: (fileId: string) => void;
}

export const useFileProcessingStatus = (
  kbId: string,
  fileIds: string[],
  options?: FileStatusPollingOptions
) => {
  return useQuery<MainResponse<KnowledgeBaseDetail>, Error>({
    queryKey: ["knowledgeBase", kbId, "fileStatus", fileIds],
    queryFn: () => get(`/knowledge-base/${kbId}`),
    enabled: !!kbId && fileIds.length > 0,
    refetchInterval: (query) => {
      const files = query?.state?.data?.data?.files;
      if (!files) return false;

      // Check if any file is still processing
      const processingFiles = fileIds.filter((fileId) => {
        const file = files.find((f) => f.id === fileId);
        if (!file) return false;

        if (file.status === "processing") {
          return true;
        }

        if (file.status === "processed" || file.status === "created") {
          options?.onSuccess?.(fileId);
          return false;
        }

        if (file.status === "failed" || file.status === "errored") {
          options?.onError?.(fileId);
          return false;
        }

        return false;
      });

      return processingFiles.length > 0 ? 2000 : false;
    },
    refetchOnWindowFocus: false,
  });
};

export const useGetDBEngines = (enable?: boolean) => {
  return useQuery<MainResponse<DBEngineResponse>, Error>({
    queryKey: ["structuredKnowledgeBases"],
    queryFn: () => get("knowledge-base/structured/get_all_db_engines"),
    staleTime: 1000 * 60 * 10,
    enabled: enable ?? false,
  });
};

export const useGetDBEngine = (engine_id?: string) => {
  return useQuery<MainResponse<{ results: DBEngineType }>, Error>({
    queryKey: ["unstructuredKnowledgeBases", engine_id],
    queryFn: () => get(`knowledge-base/structured/get_db_engine/${engine_id}`),
    staleTime: 1000 * 60 * 10,
    enabled: !!engine_id,
  });
};

export const useTestDBConnection = () => {
  return useMutation<
    MainResponse<{
      success: boolean;
      technical_message: string;
    }>,
    Error,
    TestDBConnectionPayload
  >({
    mutationFn: (data) =>
      post(`knowledge-base/structured/test_db_engine_connection`, data),
    onSuccess: (response) => {
      queryClient.invalidateQueries({
        queryKey: ["testConnection", response.data],
      });
    },
  });
};

export const useCreateStructuredKBResource = () => {
  return useMutation<
    MainResponse<{ results: { id: string } }>,
    Error,
    DBEnginePayload
  >({
    mutationFn: (data) =>
      post("knowledge-base/structured/post_db_engine_credentials", data),
  });
};

export const useListAllDBEngineTables = () => {
  return useMutation<
    MainResponse<{ results: Array<DBTablesList> }>,
    Error,
    DBTablesListPayload
  >({
    mutationFn: (data) =>
      post("knowledge-base/structured/list_all_db_engine_tables", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["dbEngineTables"] });
    },
  });
};

export const useSaveSelectedDBTables = () => {
  return useMutation<
    MainResponse<{ results: SaveDBTablesListResponse }>,
    Error,
    SaveDBEnglineTablesPayload
  >({
    mutationFn: (data) =>
      post("knowledge-base/structured/post_selected_db_engine_table", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["dbEngineTables"] });
    },
  });
};

export const useGetSelectedDBTables = (selected_table_id: string) => {
  return useQuery<MainResponse<{ results: DBTablesListResponse }>, Error>({
    queryKey: ["dbEngineTables", selected_table_id],
    queryFn: () =>
      get(
        `knowledge-base/structured/get_selected_db_engine_table/${selected_table_id}`
      ),
    enabled: !!selected_table_id.length, // controlled fetching
  });
};

export const useGetTableSemanticsLimited = (
  db_structure_id: string | null,
  enabled = false
) => {
  return useQuery<
    MainResponse<{
      results: Array<LimitedTableSemanticData>;
    }>,
    Error
  >({
    queryKey: ["limitedSemanticData", db_structure_id],
    queryFn: () => {
      if (!enabled || !db_structure_id) {
        return Promise.reject(new Error("No valid db_structure_id provided"));
      }
      return get(
        `knowledge-base/structured/get_table_semantic_limited/${db_structure_id}`
      );
    },
    enabled: enabled && !!db_structure_id,
    retry: (failureCount, error) => {
      if (error.message === "No valid db_structure_id provided") {
        return false;
      }
      return failureCount < 3;
    },
  });
};

export const useUpdateDBStructures = () => {
  return useMutation<
    MainResponse<{ results: UpdateDBStructureResponse }>,
    Error,
    UpdateDBStructurePayload
  >({
    mutationFn: (data) =>
      post("knowledge-base/structured/update_db_structures", data),
    // onSuccess: () => {
    //   queryClient.invalidateQueries({ queryKey: ['db_structure_id', db_structure_id] });
    // },
  });
};

export const useUpdateSemanticAnalysisStatus = () => {
  return useMutation<
    MainResponse<{ results: { updated_count: number } }>,
    Error,
    UpdateSemanticAnalysisStatusPayload
  >({
    mutationFn: (data) =>
      post("knowledge-base/structured/update_semantic_analysis_status", data),
    onSuccess: (_, request) => {
      queryClient.invalidateQueries({
        queryKey: [...request.db_table_semantic_ids],
      });
    },
  });
};

export const useExecuteMageTrigger = () => {
  return useMutation<
    MainResponse<{
      resources: ExecuteMageTriggerResponse;
    }>,
    Error,
    ExecuteMageTrigger
  >({
    mutationFn: (data) =>
      post("knowledge-base/structured/execute_mage_trigger", data),
    // onSuccess: (response, { db_structure_id }) => {
    //   queryClient.invalidateQueries({ queryKey: ['db_structure_id', db_structure_id] });

    //   // queryClient.invalidateQueries({
    //   //   queryKey: [
    //   //     'structuredKBPolling',
    //   //     PollingProcessType.RELATIONSHIP_ANALYSIS,
    //   //     db_structure_id,
    //   //   ],
    //   // });

    //   // queryClient.invalidateQueries({
    //   //   queryKey: ['structuredKBPolling', PollingProcessType.SEMANTIC_ANALYSIS, db_structure_id],
    //   // });

    //   return response;
    // },
  });
};

export const useStructuredKBPolling = ({
  process_type,
  db_structure_id,
  enabled = false,
}: Partial<StructuredKBPollingParams> & {
  enabled?: boolean;
}) => {
  return useQuery<
    MainResponse<{ results: StructuredKBPollingResponse }>,
    Error
  >({
    queryKey: ["structuredKBPolling", process_type, db_structure_id],
    queryFn: () =>
      get(
        `knowledge-base/structured/polling/${process_type}/${db_structure_id}`
      ),
    refetchInterval: 4000, // every 4 seconds
    refetchOnWindowFocus: true,
    enabled: enabled && !!process_type && !!db_structure_id,
  });
};

export const useGetTableDetails = () => {
  return useMutation<
    MainResponse<GetTableDetailsResponse>,
    Error,
    GetTableDetailsPayload
  >({
    mutationFn: (data) =>
      post("knowledge-base/structured/get_table_details", data),
  });
};

export interface AddNewModelPayload {
  db_structure_id: string;
  db_table_semantics: {
    db_table_semantic: {
      id: string;
      name: string;
      schema: string;
      columns: Array<{
        name: string;
        type: string;
        notNull: number;
        properties: {
          alias: string;
          description: string;
          displayName: string;
        };
      }>;
      database: string;
      properties: {
        schema: string;
        database: string;
        description: string;
        displayName: string;
        alias: string;
      };
      primaryKey: string;
    };
    display_mode: string;
  }[];
}

export const useAddNewModel = () => {
  return useMutation<
    MainResponse<TableSemanticData>,
    Error,
    AddNewModelPayload
  >({
    mutationFn: (data) =>
      post("/knowledge-base/structured/add_new_models", data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["db_structure_id", variables.db_structure_id],
      });
    },
  });
};

export interface AddNewRelationResponse {
  id: string;
  db_name: string;
  db_schema: string;
  db_table_name: string;
  db_table_relationship: {
    name: string;
    models: string[];
    joinType: string;
    condition: string;
    source_id: string;
    source_column: string;
    target_column: string;
    destination_id: string;
    description: string;
  };
  created_at: string;
  updated_at: string;
  db_structure_id: string;
  db_engine_credential_id: string;
}

export const useAddNewRelation = () => {
  return useMutation<
    MainResponse<{ results: AddNewRelationResponse }>,
    Error,
    AddRelationPayload
  >({
    mutationFn: (data) =>
      post("/knowledge-base/structured/add_new_relation", data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["db_structure_id", variables.db_structure_id],
      });
    },
  });
};

export interface UpdateRelationResponse {
  id: string;
  db_name: string;
  db_schema: string;
  db_table_name: string;
  db_table_relationship: {
    name: string;
    models: string[];
    joinType: string;
    condition: string;
    source_id: string;
    source_column: string;
    target_column: string;
    destination_id: string;
    description: string;
  };
  created_at: string;
  updated_at: string;
  db_structure_id: string;
  db_engine_credential_id: string;
}

export const useUpdateNewRelation = () => {
  return useMutation<
    MainResponse<{ results: AddNewRelationResponse }>,
    Error,
    UpdateRelationPayload
  >({
    mutationFn: (data) =>
      put(`/knowledge-base/structured/update_relation/${data?.id}`, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["db_structure_id", variables.db_structure_id],
      });
    },
  });
};
export const useDeleteRelation = () => {
  return useMutation<
    MainResponse<{ results: AddNewRelationResponse }>,
    Error,
    UpdateRelationPayload
  >({
    mutationFn: (data) =>
      del(`/knowledge-base/structured/delete_relation/${data?.id}`),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["db_structure_id", variables.db_structure_id],
      });
    },
  });
};

export const useDeleteSemantic = () => {
  return useMutation<
    MainResponse<{ results: AddNewRelationResponse }>,
    Error,
    {
      ids: string;
      db_structure_id: string;
      knowledge_base_id: string;
      db_table_relation_ids?: string;
      db_engine_credential_id: string;
    }
  >({
    mutationFn: (data) => {
      const queryParams = new URLSearchParams({
        db_table_semantic_ids: data.ids,
        db_structure_id: data.db_structure_id,
        knowledge_base_id: data.knowledge_base_id,
        db_engine_credential_id: data.db_engine_credential_id,
      });

      // Only add db_table_relation_ids if it has a value
      if (data.db_table_relation_ids) {
        queryParams.append("db_table_relation_ids", data.db_table_relation_ids);
      } else {
        queryParams.append("db_table_relation_ids", "");
      }

      return del(
        `/knowledge-base/structured/delete_semantics?${queryParams.toString()}`
      );
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["db_structure_id", variables.db_structure_id],
      });
    },
  });
};

export enum BulkUpdateType {
  SEMANTICS = "semantic",
  RELATIONS = "relation",
  SEMANTICS_AND_RELATIONSHIPS = "semantic_and_relation",
}

export interface BulkUpdateSemantics {
  id: string;
  db_name?: string;
  db_schema?: string;
  db_table_name?: string;
  db_table_semantic: {
    id: string;
    name: string;
    schema: string;
    columns: Array<SemanticsColumn>;
    database: string;
    properties: {
      schema: string;
      database: string;
      description: string;
      displayName: string;
      alias: string;
    };
    primaryKey: string;
  };
  display_mode: ColumnNamePreferenceType;
  is_vector_indexed?: boolean;
}

export interface BulkUpdateRelation {
  id: string;
  db_name?: string;
  db_schema?: string;
  db_table_name?: string;
  db_table_relationship: {
    name: string;
    models: string[];
    joinType: string;
    condition: string;
    source_id: string;
    source_column: string;
    target_column: string;
    destination_id: string;
    description: string;
  };
}
export interface BulkUpdateSemanticOrRelationsPayload {
  db_structure_id: string;
  knowledge_base_id: string;
  db_engine_credential_id: string;
  entity_type: BulkUpdateType;
  body:
    | Array<BulkUpdateSemantics>
    | Array<BulkUpdateRelation>
    | {
        db_table_semantics?: Array<BulkUpdateSemantics>;
        db_table_relations?: Array<BulkUpdateRelation>;
      };
}

export const useBulkUpdateSemanticsOrRelations = () => {
  return useMutation<
    MainResponse<{ results: { updated_count: number } }>,
    Error,
    BulkUpdateSemanticOrRelationsPayload
  >({
    mutationFn: (data) => {
      const queryParams = new URLSearchParams({
        knowledge_base_id: data.knowledge_base_id,
        db_structure_id: data.db_structure_id,
        db_engine_credential_id: data.db_engine_credential_id,
      }).toString();

      return post(
        `/knowledge-base/structured/bulk_update_semantics_or_relations/${data.entity_type}?${queryParams}`,
        data.body
      );
    },
    onSuccess: (_, request) => {
      queryClient.invalidateQueries({
        queryKey: ["db_structure_id", request.db_structure_id],
      });
      queryClient.invalidateQueries({
        queryKey: ["dbEngineTables", request.db_structure_id],
      });
    },
  });
};

export interface UpdateDBCredentialsPayload {
  db_engine_credential_id: string;
  payload: {
    db_engine_name: string;
    display_name: string;
    db_credentials: Record<string, unknown>;
  };
}

export const useUpdateDBCredentials = () => {
  return useMutation<
    MainResponse<{
      results: {
        id: string;
      };
    }>,
    Error,
    UpdateDBCredentialsPayload
  >({
    mutationFn: (data) =>
      put(
        `knowledge-base/structured/update_db_engine_credentials/${data.db_engine_credential_id}`,
        data.payload
      ),
  });
};

export interface DBCredentialsResponse {
  id: string;
  db_engine_name: string;
  knowledge_base_id: string;
  display_name: string;
  db_engine_id: string;
  credentials: Record<string, string>;
}

export const useGetDBCredentials = (db_engine_credential_id?: string) => {
  return useQuery<MainResponse<{ results: DBCredentialsResponse }>, Error>({
    queryKey: ["dbEngineCredential", db_engine_credential_id],
    queryFn: () =>
      get(
        `knowledge-base/structured/get_db_engine_credential/${db_engine_credential_id}`
      ),
    enabled: !!db_engine_credential_id,
  });
};

export const useProcessSessionAttachment = (sessionId: string) => {
  return useMutation<
    { attachmentIds: string[] },
    Error,
    {
      attachment_details: {
        s3_folder_path: string;
        file_name: string;
        file_extension: string;
      }[];
    }
  >({
    mutationFn: async ({ attachment_details }) => {
      // Use the actual API endpoint
      const response = await post<MainResponse<{ attachment_ids: string[] }>>(
        `/agent/session/${sessionId}/process-attachment`,
        { attachment_details }
      );
      return {
        attachmentIds: response.data.attachment_ids,
      };
    },
  });
};

export const useBulkDeleteRelationships = () => {
  return useMutation<
    void,
    Error,
    {
      db_structure_id: string;
      relationshipIDs: string[];
    }
  >({
    mutationFn: (data) => {
      const queryParams = new URLSearchParams({
        db_table_relation_ids: data.relationshipIDs.map((el) => el).join(","),
      });
      return del(
        `knowledge-base/structured/bulk_delete_relation?${queryParams.toString()}`
      );
    },
    onSuccess: (_, request) => {
      queryClient.invalidateQueries({
        queryKey: [
          "db_structure_id",
          request.db_structure_id,
          "get_table_semantics_and_relationship",
        ],
      });
    },
  });
};

export const useInfiniteKnowledgeBases = (options?: {
  project_id?: string;
}) => {
  const { project_id } = options || {};
  const infiniteConfig: InfiniteSelectConfig = {
    fetchData: async ({ page, page_size, search }) => {
      const response = await get<{
        data: {
          knowledge_bases: Array<{ id: string; name: string }>;
          pagination?: { totalCount: number };
        };
      }>("/knowledge-base", {
        params: {
          page: String(page),
          page_size: String(page_size),
          ...(search ? { search } : {}),
          ...(project_id ? { project_id } : {}), // <-- add project_id
        },
      });

      const hasMore = response.data.knowledge_bases.length === page_size;

      return {
        data: response.data.knowledge_bases.map((kb) => ({
          label: kb.name,
          value: kb.id,
        })),
        hasMore,
        total: response.data.pagination?.totalCount,
      };
    },
    pageSize: 10,
    searchDebounceMs: 300,
    enableSearch: true,
    loadOnInit: true,
  };

  return useInfiniteSelect(infiniteConfig);
};

// Interface for limited knowledge base information
export interface KnowledgeBaseListItem {
  id: string;
  name: string;
  s3_folder_name: string;
}

// Hook to fetch limited list of knowledge bases (name, id, and s3_folder_name only)
export const useGetKnowledgeBasesList = (options?: {
  disabled?: boolean;
  project_id?: string;
}) => {
  const { disabled = false, project_id } = options || {};

  return useQuery<
    MainResponse<{ knowledge_bases: KnowledgeBaseListItem[] }>,
    Error
  >({
    queryKey: ["knowledge-bases-list", project_id],
    queryFn: () =>
      get("/knowledge-base/list", {
        params: { ...(project_id ? { project_id } : {}) },
      }),
    enabled: !disabled,
  });
};

export interface GetSampleDataPayload {
  db_table_semantic_id: string;
  db_engine_credential_id: string;
  db_name: string;
  db_table_name: string;
  db_schema: string | null;
  limit: number;
}

export interface SampleDataResponse {
  results: Array<Record<string, string>>;
}

export const useGetSampleData = () => {
  return useMutation<
    MainResponse<SampleDataResponse>,
    Error,
    GetSampleDataPayload
  >({
    mutationFn: (data) =>
      get("knowledge-base/structured/get_table_records", {
        params: {
          db_table_semantic_id: data.db_table_semantic_id,
          db_engine_credential_id: data.db_engine_credential_id,
          db_name: data.db_name,
          db_schema: data.db_schema || "",
          db_table_name: data.db_table_name,
          limit: String(data.limit),
        },
      }),
  });
};
