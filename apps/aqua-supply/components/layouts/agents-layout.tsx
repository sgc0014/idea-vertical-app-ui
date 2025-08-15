import { AgentsSidebar } from "@/components/agents-sidebar";
import { ProjectProvider } from "@/contexts/project-context";

export default function AgentsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div>
      <div className="min-h-screen flex w-full ">
        <ProjectProvider>
          <AgentsSidebar />
          {children}
        </ProjectProvider>
      </div>
    </div>
  );
}
