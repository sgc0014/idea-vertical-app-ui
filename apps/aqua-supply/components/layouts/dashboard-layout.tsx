import { ProjectProvider } from "@/contexts/project-context";
import DashboardHeader from "./dashboard-header";
import { cn } from "@/lib/utils";

export default function DashboardLayout({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <ProjectProvider>
      <div className={cn(className)}>
        <DashboardHeader />
        <div className="overflow-y-auto max-h-[90vh] flex w-full">
          {children}
        </div>
      </div>
    </ProjectProvider>
  );
}
