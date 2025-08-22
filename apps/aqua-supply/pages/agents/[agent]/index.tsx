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

  return (
    <div className="h-[90vh]">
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
      <div className="w-full bg-background-second">{page}</div>
    </DashboardLayout>
  );
};
