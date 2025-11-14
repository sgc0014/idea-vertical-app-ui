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
    <DashboardLayout
      centerChildren={true}
      className="flex flex-col h-screen w-full overflow-hidden min-h-full"
    >
      <div className="flex w-full flex-1 gap-3 overflow-hidden">
        <div className=" hidden lg:block h-full z-0">
          <AIHubSidebar />
        </div>

        <div className="flex-1 h-full w-full bg-background-second overflow-hidden rounded-2xl">
          <main className="flex flex-col h-full ">
            <div className="rounded-2xl flex-1 flex flex-col overflow-hidden">
              {page}
            </div>
          </main>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default AIHub;
