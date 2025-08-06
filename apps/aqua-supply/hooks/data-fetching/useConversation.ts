import { get, post, del } from '@/lib/http-client';
import { useMutation, useQuery } from '@tanstack/react-query';
import { MainResponse } from './types';

interface GetConversations {
  session_id: string;
  conversations: {
    conversation: {
      user_message: string;
      agent_response: AgentResponse;
      conversation_datetime: string;
      user_id: string;
      user_display_name: string;
      attachments: any[];
      is_cancelled: boolean;
    }[];
  };
}

export interface AgentStep {
  step_name: string;
  step_output: string;
  done?: boolean;
  type?: 'tool_call' | 'final_message' | 'agent';
  order_index?: number;
  process_id: string;
  query_required?: boolean;
  agent?: string;
  reasoning?: string;
  files?: Array<{ file_name: string; file_extension: string; s3_url: string }>;
  sources?: Array<{
    file_name: string;
    file_size: number;
    file_type: string;
    s3_url: string;
  }>;
}

interface AgentResponse {
  message: string;
  agent_steps: AgentStep[];
  references: any[];
  files?: Array<{ file_name: string; file_extension: string; s3_url: string }>;
}

interface SendMessageData {
  user_message: string;
  attachment_ids?: string[];
}

export const useGetConversation = (
  agentId: string,
  sessionId: string,
  skip: boolean = false,
  isPollingEnabled: boolean = false
) => {
  return useQuery<MainResponse<GetConversations>, Error>({
    queryKey: ['conversation', agentId, sessionId],
    queryFn: () =>
      get(
        `/agent/${agentId}/session/${sessionId}/conversation${
          isPollingEnabled ? '?is_langgraph_agent=true' : ''
        }`
      ),
    enabled: skip ? false : !!agentId && !!sessionId,
  });
};

export const useSendMessage = (agentId: string, sessionId: string) => {
  let controller: AbortController | null = null;

  const mutation = useMutation<MainResponse<AgentResponse>, Error, SendMessageData>({
    mutationFn: async data => {
      controller = new AbortController();

      return await post(`/agent/${agentId}/session/${sessionId}/conversation`, data, {
        signal: controller.signal,
      });
    },
    onSettled: () => {
      controller = null;
    },
  });

  const cancelRequest = () => {
    if (controller) {
      controller.abort();
      console.log('The message query has cancelled by user!');
    }
  };

  return { ...mutation, cancelRequest };
};

interface InitiateConversation {
  session_id: string;
  process_id: string;
  task_id: string;
}

export const useInitiateConversation = (agentId: string, sessionId: string) => {
  let controller: AbortController | null = null;
  const { mutateAsync: cancelChat } = useCancelChatThinking({ agentId, sessionId });

  const mutation = useMutation<MainResponse<InitiateConversation>, Error, SendMessageData>({
    mutationFn: async data => {
      controller = new AbortController();

      return await post(`/agent/${agentId}/session/${sessionId}/initiate_conversation`, data, {
        signal: controller.signal,
      });
    },
    onSettled: () => {
      controller = null;
    },
  });

  const cancelRequest = async () => {
    if (controller) {
      controller.abort();
      console.log('The initiate conversation request has been cancelled by user!');
    } else {
      const mutationData = mutation?.data?.data;
      await cancelChat({ process_id: mutationData?.process_id, task_id: mutationData?.task_id });
    }
  };

  return { ...mutation, cancelRequest };
};

interface GetSteps {
  steps: AgentStep[];
  files?: Array<{ file_name: string; file_extension: string; s3_url: string }>;
}

interface DownloadCSVResponse {
  data_process_required: boolean;
  process_id: string;
  export_pipeline_run_id: string;
}

interface DownloadCSVStatusResponse {
  done: boolean;
  status?: string;
  pre_signed_url?: string;
}

interface DownloadCSVTableRequest {
  processId: string;
  table_html: string;
}

export const useDownloadCSV = (agentId: string, sessionId: string) => {
  return useMutation<MainResponse<DownloadCSVResponse>, Error, DownloadCSVTableRequest>({
    mutationFn: ({ processId, table_html }: DownloadCSVTableRequest) => {
      const baseUrl = `/data-service/generate_csv?agent_id=${agentId}&session_id=${sessionId}&process_id=${processId}`;
      const isShareUrl = window.location.pathname.includes('/share'); //check if api request is from shared chat
      const finalUrl = isShareUrl ? `${baseUrl}/share` : baseUrl;

      return post(finalUrl, {
        table_html,
      });
    },
  });
};

export const useDownloadCSVStatus = (
  agentId: string,
  sessionId: string,
  downloadProcessId: string,
  pipelineId: string
) => {
  return useQuery<MainResponse<DownloadCSVStatusResponse>, Error>({
    queryKey: ['download-csv-status', agentId, sessionId, downloadProcessId, pipelineId],
    queryFn: () =>
      get(
        `/data-service/get_status?export_pipeline_run_id=${pipelineId}&process_id=${downloadProcessId}`
      ),
    enabled: !!downloadProcessId && !!pipelineId,
    refetchInterval: query => {
      const status = query.state.data?.data;
      return status?.done ? false : 1000;
    },
  });
};

export const useDeleteCSVExport = () => {
  return useMutation<MainResponse<Record<string, never>>, Error, { process_id: string }>({
    mutationFn: ({ process_id }) => del(`/data-service/delete_csv?process_id=${process_id}`),
  });
};

export const useGetSteps = (
  agentId: string,
  sessionId: string,
  processId: string,
  skip: boolean = false
) => {
  return useQuery<MainResponse<GetSteps>, Error>({
    queryKey: ['steps', agentId, sessionId, processId],
    queryFn: () => get(`/agent/${agentId}/session/${sessionId}/steps?process_id=${processId}`),
    enabled: skip ? false : !!agentId && !!sessionId && !!processId,
    refetchInterval: query => {
      const steps = query?.state.data?.data.steps;
      if (!steps || steps.length === 0) return 200;
      const lastStep = steps[steps.length - 1];
      return lastStep.type === 'final_message' && lastStep.done ? false : 200;
    },
  });
};
export interface singleConversation {
  user_message: string;
  agent_response: AgentResponse;
  conversation_datetime: string;
  created_by: string;
  last_update: string;
  profile_image_url: string;
  user_id: string;
  user_display_name: string;
  attachments: any[];
}
interface GetSharedConversation {
  link_expired: boolean;
  agent_id: string;
  session_id: string;
  conversations: {
    conversation: singleConversation[];
  };
}

export const useGetSharedConversation = (shareId: string) => {
  return useQuery<MainResponse<GetSharedConversation>, Error>({
    queryKey: ['shared-conversation', shareId],
    queryFn: () => get(`/agent/share/${shareId}`),
    enabled: !!shareId,
  });
};

interface CancelConversationResponse {
  message: string;
  status_code: number;
  code: number;
}

// Cancel chat bot thinking and stop chat
export const useCancelChatThinking = ({
  agentId,
  sessionId,
}: {
  agentId: string;
  sessionId: string;
}) => {
  return useMutation<
    MainResponse<CancelConversationResponse>,
    Error,
    { task_id?: string; process_id?: string }
  >({
    mutationKey: ['stop-chat'],
    mutationFn: async ({ task_id, process_id }) => {
      return await post(
        `/agent/${agentId}/session/${sessionId}/process/${process_id}/cancel?task_id=${task_id}`
      );
    },
  });
};
