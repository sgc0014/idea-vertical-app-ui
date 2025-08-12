import { Breadcrumbs } from "@/components/breadcrumbs";
import { ChatSidebar } from "@/components/chat-sidebar";
import { useGetAgent, useGetAgentConfig } from "@/hooks/data-fetching/useAgent";
import { Settings2 } from "lucide-react";
import { useRouter } from "next/router";
import SharePopover from "../SharePopover";
import { Button } from "../ui/button";
import { Header } from "../ui/header";

export default function AgentChatLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { chat_id: sessionId } = router.query;

  const { data: agentResponse, isLoading } = useGetAgent(
    router.query.agent as string
  );

  useGetAgentConfig(router.query.agent as string);

  const agent = agentResponse?.data;

  const breadcrumbs = (
    <Breadcrumbs
      routes={[
        {
          name: "Agents",
          href: "/dashboard/agents",
        },
        {
          name: agent?.name || "",
          href: `/dashboard/agents/${agent?.id}`,
          isLoading,
        },
      ]}
    />
  );

  const actions = (
    <div className="flex items-center gap-2">
      {sessionId && <SharePopover />}
      <Button
        variant="outline"
        className="bg-background-first"
        disabled={agent?.config?.is_ideaboxai_template_agent}
        onClick={() => {
          if (agent?.id) {
            router.push(`/dashboard/agents/${agent?.id}`);
          }
        }}
      >
        <Settings2 size={20} />
        Edit
      </Button>
    </div>
  );

  return (
    <div className="flex flex-col h-screen w-full overflow-hidden">
      {/* Header - Full width with higher z-index */}
      <div className="z-20 relative">
        <Header start={breadcrumbs} end={actions} />
      </div>

      {/* Main content area that includes the sidebar */}
      <div className="flex w-full flex-1 overflow-hidden">
        {/* Sidebar */}
        <div className="h-full z-0">
          <ChatSidebar />
        </div>

        {/* Main content area */}
        <div className="flex-1 h-full w-full overflow-hidden bg-background-second">
          <main className="flex flex-col h-full overflow-hidden">
            <div className="pr-1 rounded-xl flex-1 flex flex-col overflow-hidden">
              {children}
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}
