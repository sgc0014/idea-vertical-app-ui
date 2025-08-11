import { ProjectProvider } from "@/contexts/project-context";
import DashboardHeader from "./dashboard-header";
import { cn } from "@/lib/utils";

export default function DashboardLayout({
  children,
  centerChildren = false,
}: {
  children: React.ReactNode;
  centerChildren?: boolean;
}) {
  return (
    <div className="bg-background ">
      <ProjectProvider>
        <DashboardHeader />
        <div className="bg-background py-8">
          <div
            className={cn(
              " max-h-[90vh] flex w-full ",
              centerChildren && "container mx-auto"
            )}
          >
            {children}
          </div>
        </div>
      </ProjectProvider>
    </div>
  );
}
