import {
  useCreateSession,
  useGetSessions,
} from "@/hooks/data-fetching/useSession";
import { useRouter } from "next/router";
import { useEffect } from "react";

interface UseAgentSessionRedirectProps {
  agentId: string;
  isLoading?: boolean;
}

export const useAgentSessionRedirect = ({
  agentId,
  isLoading = false,
}: UseAgentSessionRedirectProps) => {
  const router = useRouter();
  const { data, isLoading: isLoadingSessions } = useGetSessions(agentId);
  const { mutateAsync: createSessionAPI } = useCreateSession();

  const sessionId = data?.data.agent_sessions?.[0]?.id;

  useEffect(() => {
    async function createSession() {
      const res = await createSessionAPI({
        agentID: agentId,
        // For creating new session, session name
        session_name: "hello",
      });
      router.replace(`/agents/${agentId}/chat/${res.data.id}`);
    }

    if (!isLoading && !isLoadingSessions) {
      if (sessionId) {
        router.replace(`/agents/${agentId}/chat/${sessionId}`);
      } else {
        createSession();
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId, isLoading, isLoadingSessions, agentId]);

  return {
    sessionId,
    isLoading: isLoading || isLoadingSessions,
  };
};
