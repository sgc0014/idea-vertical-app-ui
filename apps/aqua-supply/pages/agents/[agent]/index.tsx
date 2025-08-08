import { AIHubSidebar } from "@/components/agent/sidebar/ai-hub-sidebar";
import DashboardLayout from "@/components/layouts/dashboard-layout";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useCreateSession,
  useGetSessions,
} from "@/hooks/data-fetching/useSession";
import { useRouter } from "next/router";
import { ReactElement, useEffect } from "react";

const ChatSkeleton = () => {
  return (
    <div className="flex flex-col h-full overflow-hidden pb-6 w-full justify-center ">
      <div className={"flex-1 overflow-y-auto mb-4 scroll-contain"}>
        <div className="max-w-3xl xl:max-w-[800px] 2xl:max-w-6xl mx-auto p-5 px-0">
          <div className="flex flex-col gap-7">
            {[1, 2, 3].map((index) => (
              <div key={index} className="flex flex-col gap-4">
                <div className="flex gap-4 items-start">
                  <Skeleton className="h-8 w-8 rounded-full" />
                  <div className="space-y-2 flex-1">
                    <Skeleton className="h-4 w-24" />
                    <div className="space-y-2">
                      <Skeleton className="h-4 w-3/4" />
                      <Skeleton className="h-4 w-1/2" />
                    </div>
                  </div>
                </div>
                <div className="flex gap-4 items-start">
                  <Skeleton className="h-8 w-8 rounded-full" />
                  <div className="space-y-2 flex-1">
                    <Skeleton className="h-4 w-24" />
                    <div className="space-y-2">
                      <Skeleton className="h-4 w-2/3" />
                      <Skeleton className="h-4 w-3/4" />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="">
        <div className="max-w-3xl w-[90%] xl:max-w-[800px] 2xl:max-w-6xl mx-auto"></div>
      </div>
    </div>
  );
};

export default function AgentPage() {
  const router = useRouter();
  const agentId = router.query.agent as string;
  const { data, isLoading } = useGetSessions(agentId ?? "");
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
    if (!isLoading) {
      if (sessionId) {
        router.replace(`/agents/${agentId}/chat/${sessionId}`);
      } else {
        createSession();
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId, isLoading]);
  return (
    <div>
      <ChatSkeleton />
    </div>
  );
}

AgentPage.getLayout = function getLayout(page: ReactElement) {
  return (
    <DashboardLayout>
      <div className="overflow-hidden">
        <div className="h-full z-0 overflow-hidden">
          <AIHubSidebar />
        </div>
      </div>
      <div className="w-full">{page}</div>
    </DashboardLayout>
  );
};
