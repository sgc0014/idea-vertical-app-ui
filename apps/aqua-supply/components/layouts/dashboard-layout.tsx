import { ProjectProvider } from "@/contexts/project-context";
import DashboardHeader from "./dashboard-header";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div>
      <ProjectProvider>
        <DashboardHeader />
        <div className="overflow-y-auto max-h-[90vh] flex w-full">
          {children}
        </div>
      </ProjectProvider>
    </div>
  );
}
