import { ChevronLeft } from "lucide-react";
import React from "react";
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarRail,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { Box } from "@/components/ui/box";
import { SidebarProvider } from "@/components/ui/sidebar";
import { Small } from "@/components/ui/typography";
import { Agent } from "@/hooks/data-fetching/useAgent";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { useRouter } from "next/router";
import LogoSvg from "../public/images/logoSvg";
import AccountSvg from "../public/images/accountSvg";
import SecuritySvg from "../public/images/securitySvg";
import { Skeleton } from "./ui/skeleton";
import { Tooltip } from "./ui/tooltip";
import ProjectSelector from "./projects-selector";
import { useProjectContext } from "@/contexts/project-context";
import { useAuth } from "@/contexts/oauth-context";
import ObservabilitySvg from "../public/images/observabilitySvg";

export function AgentsSidebar() {
  return (
    <SidebarProvider defaultOpen={false} className="w-fit">
      <SidebarComponent />
    </SidebarProvider>
  );
}

export function SidebarComponent({
  ...props
}: React.ComponentProps<typeof Sidebar>) {
  const { state, setOpen } = useSidebar();
  const isCollapsed = state === "collapsed";
  const isExpanded = state === "expanded";

  const [isSettingsMode, setIsSettingsMode] = React.useState(false);

  const router = useRouter();
  const { isAdmin } = useAuth();

  // Use project context instead of local state
  const { currentProjectId, setCurrentProjectId } = useProjectContext();

  // Check URL for settings state
  React.useEffect(() => {
    setIsSettingsMode(router.pathname.includes("/settings"));
  }, [router.pathname]);

  const renderSettingsMenu = (isAdmin: boolean) => (
    <>
      <SidebarMenuItem
        className={cn(isCollapsed && "flex items-center justify-center")}
      >
        <Link href="/settings/account">
          <Tooltip side="right" message={<p>Account</p>} render={isCollapsed}>
            <SidebarMenuButton
              size="default"
              className={cn(
                "h-10 p-2 rounded-md justify-start items-center gap-2 inline-flex leading-6",
                router.pathname.includes("/settings/account") &&
                  "bg-background-active"
              )}
            >
              <div className={cn(isCollapsed && "ml-[-2px]")}>
                <AccountSvg className="text-text" />
              </div>
              <Small>Account</Small>
            </SidebarMenuButton>
          </Tooltip>
        </Link>
      </SidebarMenuItem>
      {isAdmin && (
        <SidebarMenuItem
          className={cn(isCollapsed && "flex items-center justify-center")}
        >
          <Link href="/settings/security">
            <Tooltip
              side="right"
              message={<p>Security</p>}
              render={isCollapsed}
            >
              <SidebarMenuButton
                size="default"
                className={cn(
                  "h-10 p-2 rounded-md justify-start items-center gap-2 inline-flex leading-6",
                  router.pathname.includes("/settings/security") &&
                    "bg-background-active"
                )}
              >
                <div className={cn(isCollapsed && "ml-[-2px]")}>
                  <SecuritySvg className="text-text" />
                </div>
                <Small>Security</Small>
              </SidebarMenuButton>
            </Tooltip>
          </Link>
        </SidebarMenuItem>
      )}
      {isAdmin && (
        <SidebarMenuItem
          className={cn(isCollapsed && "flex items-center justify-center")}
        >
          <Link href="/settings/observability">
            <Tooltip
              side="right"
              message={<p>Observability</p>}
              render={isCollapsed}
            >
              <SidebarMenuButton
                size="default"
                className={cn(
                  "h-10 p-2 rounded-md justify-start items-center gap-2 inline-flex leading-6",
                  router.pathname.includes("/settings/observability") &&
                    "bg-background-active"
                )}
              >
                <div className={cn(isCollapsed && "ml-[-2px]")}>
                  <ObservabilitySvg className="text-text" />
                </div>
                <Small>Observability</Small>
              </SidebarMenuButton>
            </Tooltip>
          </Link>
        </SidebarMenuItem>
      )}
      <div className="border-t mt-2 pt-2">
        <SidebarMenuItem
          className={cn(isCollapsed && "flex items-center justify-center")}
        >
          <Link href="/dashboard/">
            <Tooltip
              side="right"
              message={<p>Back to dashboard</p>}
              render={isCollapsed}
            >
              <SidebarMenuButton
                size="default"
                className="h-10 p-2 rounded-md justify-start items-center gap-2 inline-flex leading-6"
                onClick={() => setIsSettingsMode(false)}
              >
                <div className={cn(isCollapsed && "ml-[-2px]")}>
                  <ChevronLeft className="h-5 w-5" />
                </div>
                <Small>Back to dashboard</Small>
              </SidebarMenuButton>
            </Tooltip>
          </Link>
        </SidebarMenuItem>
      </div>
    </>
  );

  return (
    <Sidebar collapsible="icon" {...props} className="left-auto">
      <SidebarHeader className={cn("mt-20", isCollapsed && "pt-4")}>
        <SidebarMenu>
          <SidebarMenuItem
            className={cn(isCollapsed && "flex items-center justify-center")}
          >
            <SidebarMenuButton
              asChild
              size="lg"
              className="relative data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground "
            >
              <Box>
                <Link href="/dashboard/agents">
                  <div className="flex items-center gap-2">
                    <LogoSvg />
                    <div>
                      <h2 className="font-semibold">IdeaboxAI</h2>
                      <p className="text-sm text-gray-500">Enterprise</p>
                    </div>
                  </div>
                </Link>
                {isExpanded && (
                  <Tooltip message={<p>Minimize</p>}>
                    <SidebarTrigger className="absolute right-0 top-[10px] hover:bg-transparent" />
                  </Tooltip>
                )}
              </Box>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
        <SidebarMenu>
          <SidebarMenuItem
            className={cn(
              isCollapsed && "flex items-center justify-center mt-2.5"
            )}
          >
            {isCollapsed && (
              <Tooltip side="right" message={<p>Expand</p>}>
                <SidebarTrigger />
              </Tooltip>
            )}
          </SidebarMenuItem>
        </SidebarMenu>
        {/* Only show ProjectSelector if not in settings mode */}
        {!isSettingsMode && (
          <ProjectSelector
            isCollapsed={isCollapsed}
            setOpen={setOpen}
            currentProjectId={currentProjectId}
            setCurrentProjectId={setCurrentProjectId}
          />
        )}
      </SidebarHeader>
      <SidebarContent className="p-2">
        <SidebarMenu className={cn(isCollapsed && "space-y-2")}>
          {renderSettingsMenu(isAdmin)}
        </SidebarMenu>
      </SidebarContent>

      <SidebarRail />
    </Sidebar>
  );
}

export function AgentsList({ agents }: { agents: Agent[] | undefined }) {
  const router = useRouter();
  const currentAgentId = router.query.agent as string;

  if (!agents?.length) {
    return (
      <div className="space-y-2">
        <Skeleton className="h-8 w-full bg-gray-300" />
        <Skeleton className="h-8 w-full bg-gray-300" />
      </div>
    );
  }
  return (
    <SidebarMenuSub>
      {agents?.map((agent) => (
        <SidebarMenuItem key={agent.id}>
          <SidebarMenuButton
            asChild
            className={cn(
              "w-full h-auto",
              currentAgentId === agent.id &&
                "bg-gray-300 hover:bg-gray-300 dark:bg-primary/30 hover:dark:bg-primary/40"
            )}
          >
            <Link href={`/dashboard/agents/${agent.id}/chat`}>
              <Small>{agent.name}</Small>
            </Link>
          </SidebarMenuButton>
        </SidebarMenuItem>
      ))}
    </SidebarMenuSub>
  );
}
