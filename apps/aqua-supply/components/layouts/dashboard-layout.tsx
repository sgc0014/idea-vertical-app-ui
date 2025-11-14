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
      <div className={cn("min-h-screen bg-background", className)}>
        <div className="sticky top-0 z-50 bg-background border-b border-border">
          <DashboardHeader />
        </div>
        <div className="bg-background md:p-8 p-4 min-h-0">
          <div
            className={cn(
              "h-full flex w-full",
              centerChildren && "w-[95%] max-w-[1584px] mx-auto"
            )}
          >
            {children}
          </div>
        </div>
      </div>
    </ProjectProvider>
  );
}
