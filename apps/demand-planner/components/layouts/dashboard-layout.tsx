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
    <SidebarProvider defaultOpen={true}>
      <div className={cn("min-h-screen bg-background flex w-full", className)}>
        <DashboardSidebar />
        <SidebarInset className="max-w-full ">
          <div className="bg-background min-h-0">
            <div
              className={cn(
                "h-full flex w-full p-4",
                centerChildren && " max-w-[1584px] mx-auto"
              )}
            >
              {children}
            </div>
          </div>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}
