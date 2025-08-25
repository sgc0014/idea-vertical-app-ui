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
      <div className={cn("bg-background ", className)}>
        <DashboardHeader />
        <div className="bg-background-second">
          <div
            className={cn(
              " max-h-[90vh] flex w-full ",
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
