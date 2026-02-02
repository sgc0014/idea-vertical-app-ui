import { ProjectProvider } from "@/contexts/project-context";
import DashboardHeader from "./dashboard-header";
import { DashboardSidebar } from "./dashboard-sidebar";
import { SidebarProvider, SidebarInset } from "../ui/sidebar";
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
      <SidebarProvider defaultOpen={true}>
        <div
          className={cn("min-h-screen bg-background flex w-full", className)}
        >
          <DashboardSidebar />
          <SidebarInset className="max-w-full overflow-x-hidden">
            <DashboardHeader />
            <div className="bg-background  min-h-0">
              <div
                className={cn(
                  "h-full flex w-full",
                  centerChildren && "w-[95%] max-w-[1584px] mx-auto"
                )}
              >
                {children}
              </div>
            </div>
          </SidebarInset>
        </div>
      </SidebarProvider>
    </ProjectProvider>
  );
}
