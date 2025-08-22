import { ChatSkeleton } from "@/components/agent/chat-skeleton";
import { AIHubSidebar } from "@/components/agent/sidebar/ai-hub-sidebar";
import DashboardLayout from "@/components/layouts/dashboard-layout";
import { useGetAgents } from "@/hooks/data-fetching/useAgent";
import { useAgentSessionRedirect } from "@/hooks/use-agent-session-redirect";
import { ReactElement } from "react";

const AIHub = () => {
  const { data: agentResponse, isLoading } = useGetAgents({
    page: 1,
    pageSize: 20,
    // Static ID for demo purpose
    project_id: "586c18d2-9684-4c0c-9055-6fe3a93991c5",
  });

  const agentId = agentResponse?.data.agents?.[0]?.id ?? "";

  // Use the common hook for session handling and redirect
  useAgentSessionRedirect({ agentId, isLoading });

  return <ChatSkeleton />;
};

AIHub.getLayout = function getLayout(page: ReactElement) {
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

export default AIHub;
