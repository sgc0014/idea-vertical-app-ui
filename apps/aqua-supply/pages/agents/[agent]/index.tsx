import { ChatSkeleton } from "@/components/agent/chat-skeleton";
import { AIHubSidebar } from "@/components/agent/sidebar/ai-hub-sidebar";
import DashboardLayout from "@/components/layouts/dashboard-layout";
import { useAgentSessionRedirect } from "@/hooks/use-agent-session-redirect";
import { useRouter } from "next/router";
import { ReactElement } from "react";

export default function AgentPage() {
  const router = useRouter();
  const agentId = router.query.agent as string;

  // Use the common hook for session handling and redirect
  useAgentSessionRedirect({ agentId: agentId ?? "" });

  return <ChatSkeleton />;
}

AgentPage.getLayout = function getLayout(page: ReactElement) {
  return (
    <DashboardLayout
      centerChildren={true}
      className="flex flex-col h-screen w-full overflow-hidden min-h-full"
    >
      <div className="flex w-full flex-1 gap-3 overflow-hidden">
        <div className="h-full z-0">
          <AIHubSidebar />
        </div>

        <div className="flex-1 h-full w-full bg-background-second  overflow-hidden rounded-2xl">
          <main className="flex flex-col h-full ">
            <div className="pr-1 rounded-2xl flex-1 flex flex-col overflow-hidden border border-gray-200">
              {page}
            </div>
          </main>
        </div>
      </div>
    </DashboardLayout>
  );
};
