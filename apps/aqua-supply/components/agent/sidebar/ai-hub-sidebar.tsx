import React from "react";
import { ChatList } from "./chatlist";
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { Tooltip } from "@/components/ui/tooltip";
import { Large } from "@/components/ui/typography";
import { cn } from "@/lib/utils";

export const AIHubSidebar = () => {
  return (
    <SidebarProvider className="w-fit bg-background">
      <AIHub />
    </SidebarProvider>
  );
};
const AIHub = () => {
  const { state, isMobile } = useSidebar();
  const isCollapsed = !isMobile && state === "collapsed";

  return (
    <Sidebar
      collapsible="icon"
      className="left-auto z-0 h-full border border-gray-300"
    >
      <SidebarHeader className={cn("mt-20 mb-2", isCollapsed && "pt-4")}>
        <div className="flex justify-between">
          {!isCollapsed && <Large className="ml-4">Agents</Large>}
          <Tooltip
            side="right"
            message={<p>{isCollapsed ? "Expand" : "Minimize"}</p>}
          >
            <SidebarTrigger className="mt-0.5" />
          </Tooltip>
        </div>
      </SidebarHeader>

      <SidebarContent className="p-2 pt-0">
        <ChatList />
      </SidebarContent>
    </Sidebar>
  );
};
