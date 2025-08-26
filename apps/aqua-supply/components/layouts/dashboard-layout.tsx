import { ProjectProvider } from "@/contexts/project-context";
import DashboardHeader from "./dashboard-header";
import { cn } from "@/lib/utils";

export default function DashboardLayout({
  children,
  className,
  centerChildren,
}: {
  children: React.ReactNode;
  centerChildren?: boolean;
  className?: string;
}) {
  return (
    <ProjectProvider>
      <div className={cn("bg-background h-screen flex flex-col", className)}>
        <DashboardHeader />
        <div className="bg-background p-6 pb-0 flex-1 min-h-0">
          <div
            className={cn(
              "h-full flex w-full",
              centerChildren && "container mx-auto"
            )}
          >
            {children}
          </div>
        </div>
      </div>
    </ProjectProvider>
  );
}
