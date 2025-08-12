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
} from "@workspace/ui/components/sidebar";
import { Tooltip } from "@workspace/ui/components/tooltip";
import { Large } from "@workspace/ui/components/typography";
import { cn } from "@/lib/utils";

export const AIHubSidebar = () => {
  return (
    <SidebarProvider className="w-fit">
      <AIHub />
    </SidebarProvider>
  );
};
const AIHub = () => {
  const { state, isMobile } = useSidebar();
  const isCollapsed = !isMobile && state === "collapsed";

  return (
    <Sidebar collapsible="icon" className="left-auto z-0 h-full">
      <SidebarHeader className={cn("mt-20", isCollapsed && "pt-4")}>
        <div className="flex justify-between">
          {!isCollapsed && <Large>Agents</Large>}
          <Tooltip
            side="right"
            message={<p>{isCollapsed ? "Expand" : "Minimize"}</p>}
          >
            <SidebarTrigger className="mt-0.5" />
          </Tooltip>
        </div>
        <SidebarMenu>
          <SidebarMenuItem
            className={cn(isCollapsed && "flex items-center justify-center")}
          ></SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent className="p-2">
        <ChatList />
      </SidebarContent>
    </Sidebar>
  );
};
