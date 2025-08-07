import { del, get, post, put } from "@/lib/http-client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/router";
import { MainResponse } from "./types";
import {
  useInfiniteSelect,
  InfiniteSelectConfig,
  InfiniteSelectOption,
} from "@/hooks/use-infinite-select";

export interface Session {
  id: string;
  agent_id: string;
  langflow_session_id: string;
  user_id: string;
  session_name: string;
  created_on: string;
  updated_on: string;
  is_active: boolean;
}

interface CreateSessionData {
  agentID?: string;
  session_name: string;
}

interface UpdateSessionData {
  id: string;
  data: { new_session_name: string };
}

export const useGetSessions = (
  agentId: string,
  options?: {
    page?: number;
    pageSize?: number;
    search?: string;
    sort_by?: string;
    sort_order?: "asc" | "desc";
    disabled?: boolean;
  }
) => {
  const {
    page,
    pageSize,
    search = "",
    sort_by = "",
    sort_order = "asc",
    disabled = false,
  } = options || {};

  // If page and pageSize are not provided, fetch all sessions without pagination
  const shouldFetchAll = page === undefined && pageSize === undefined;

  return useQuery<
    MainResponse<{
      agent_sessions: Session[];
      pagination?: { totalCount: number };
    }>,
    Error
  >({
    queryKey: [
      "sessions",
      agentId,
      page,
      pageSize,
      search,
      sort_by,
      sort_order,
      shouldFetchAll,
    ],
    queryFn: () => {
      if (shouldFetchAll) {
        // Fetch all sessions without pagination params
        return get(`/agent/${agentId}/session`);
      } else {
        // Fetch with pagination params
        return get(`/agent/${agentId}/session`, {
          params: {
            page: String(page || 1),
            page_size: String(pageSize || 10),
            ...(search ? { search } : {}),
            ...(sort_by ? { sort_by } : {}),
            ...(sort_order ? { sort_order } : {}),
          },
        });
      }
    },
    enabled: !!agentId && !disabled,
  });
};

export const useCreateSession = (agentId?: string) => {
  let controller: AbortController | null = null;
  const queryClient = useQueryClient();

  const mutation = useMutation<MainResponse<Session>, Error, CreateSessionData>(
    {
      mutationFn: async (data) => {
        controller = new AbortController();
        return await post(`/agent/${agentId ?? data.agentID}/session`, data, {
          signal: controller.signal,
        });
      },
      onSettled: () => {
        controller = null;
      },
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["sessions", agentId] });
      },
    }
  );

  const cancelRequest = () => {
    if (controller) {
      controller.abort();
      console.log("The session creation has been cancelled by user!");
    }
  };

  return { ...mutation, cancelRequest, isPending: mutation.isPending };
};

export const useUpdateSession = (agentId: string) => {
  const queryClient = useQueryClient();
  return useMutation<MainResponse<Session>, Error, UpdateSessionData>({
    mutationFn: ({ id, data }) => put(`/agent/${agentId}/session/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sessions", agentId] });
    },
  });
};

export const useDeleteSession = (agentId: string) => {
  const queryClient = useQueryClient();
  const router = useRouter();
  return useMutation<void, Error, string>({
    mutationFn: (sessionId) => del(`/agent/${agentId}/session/${sessionId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sessions", agentId] });
      router.push(`/agents/${agentId}/chat`);
    },
  });
};

// Extended interface for session options with additional fields
interface SessionOption extends InfiniteSelectOption {
  updated_on: string;
  created_on: string;
}

export const useInfiniteSessions = (agentId: string) => {
  const infiniteConfig: InfiniteSelectConfig = {
    fetchData: async ({
      page,
      page_size,
      search,
    }: {
      page: number;
      page_size: number;
      search?: string;
    }) => {
      // Don't make API call if agentId is undefined
      if (!agentId) {
        return {
          data: [],
          hasMore: false,
          total: 0,
        };
      }

      const response = await get<{
        data: {
          agent_sessions: Array<{
            id: string;
            session_name: string;
            updated_on: string;
            created_on: string;
          }>;
          pagination?: { totalCount: number };
        };
      }>(`/agent/${agentId}/session`, {
        params: {
          page: String(page),
          page_size: String(page_size),
          ...(search ? { search } : {}),
        },
      });

      const hasMore = response.data.agent_sessions.length === page_size;

      return {
        data: response.data.agent_sessions.map((session) => ({
          label: session.session_name,
          value: session.id,
          updated_on: session.updated_on,
          created_on: session.created_on,
        })) as SessionOption[],
        hasMore,
        total: response.data.pagination?.totalCount,
      };
    },
    pageSize: 20,
    searchDebounceMs: 300,
    enableSearch: true,
    loadOnInit: !!agentId,
    queryKey: ["sessions", agentId],
  };

  return useInfiniteSelect(infiniteConfig);
};
