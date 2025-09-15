import React, { useState } from "react";
import { ChatList } from "./chatlist";
import { Tooltip } from "@/components/ui/tooltip";
import { Large } from "@/components/ui/typography";
import { cn } from "@/lib/utils";
import { PanelRightOpen } from "lucide-react";

import { Button } from "@/components/ui/button";
import SmallAgentSvg from "@/public/images/smallAgentSvg";

export const AIHubSidebar = () => {
  const [isCollapsed, setIsCollapsed] = useState(false);

  const toggleCollapse = () => {
    setIsCollapsed(!isCollapsed);
  };

  return isCollapsed ? (
    <div className="w-16 h-20 flex items-start justify-center transition-all duration-300 ease-in-out">
      <Button
        variant="ghost"
        size="icon"
        onClick={toggleCollapse}
        className="h-12 w-12 rounded-lg shadow-sm border transition-shadow bg-white dark:bg-background"
      >
        <SmallAgentSvg className="h-4 w-4" />
      </Button>
    </div>
  ) : (
    <div
      className={cn(
        "bg-background-second border border-gray-200 transition-all duration-300 ease-in-out rounded-2xl flex flex-col overflow-hidden h-full w-64"
      )}
    >
      {/* Header */}
      <div
        className={cn(
          "flex items-center justify-between p-4 flex-shrink-0",
          isCollapsed && "justify-center p-2 py-3"
        )}
      >
        {!isCollapsed && (
          <Large className="text-lg font-semibold flex items-center gap-2">
            <SmallAgentSvg /> Agents
          </Large>
        )}
        <Tooltip
          side="right"
          message={<p>{isCollapsed ? "Expand" : "Minimize"}</p>}
        >
          <Button
            variant="ghost"
            size="sm"
            onClick={toggleCollapse}
            className="h-8 w-8 p-0 hover:bg-transparent"
          >
            {isCollapsed ? (
              <SmallAgentSvg className="h-4 w-4" />
            ) : (
              <PanelRightOpen className="h-4 w-4" />
            )}
          </Button>
        </Tooltip>
      </div>

      {/* Content */}
      {!isCollapsed && (
        <div className="flex-1 overflow-y-auto min-h-0">
          <div className={cn("p-2", isCollapsed && "px-1")}>
            <ChatList isCollapsed={isCollapsed} />
          </div>
        </div>
      )}
    </div>
  );
};
