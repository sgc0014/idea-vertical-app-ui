import { AIHubSidebar } from "@/components/agent/sidebar/ai-hub-sidebar";
import DashboardLayout from "@/components/layouts/dashboard-layout";
import { ProjectProvider } from "@/contexts/project-context";
import { ReactElement } from "react";

const AIHub = () => {
  return (
    <div className="flex flex-col gap-7 items-center justify-center h-full">
      <div className="text-center space-y-4">
        <h2 className="text-2xl font-semibold">Start a conversation</h2>
        <p className="text-gray-500">Select a agent to begin chatting.</p>
      </div>
    </div>
  );
};

AIHub.getLayout = function getLayout(page: ReactElement) {
  return (
    <DashboardLayout>
      <ProjectProvider>
        <div className="overflow-hidden">
          <div className="h-full z-0 overflow-hidden ">
            <AIHubSidebar />
          </div>
        </div>
        <div className="w-full">{page}</div>
      </ProjectProvider>
    </DashboardLayout>
  );
};

export default AIHub;
