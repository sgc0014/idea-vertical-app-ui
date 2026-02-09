import {
  useSubmitSupportRequest,
  type SupportRequestPayload,
} from "@/hooks/data-fetching/useAccount";
import { useToast } from "@/hooks/use-toast";
import { cn, getInitials } from "@/lib/utils";
import { decode_auth_token } from "@/utilities/decode_auth_token";
import { SupportDialog } from "@workspace/ui/components/support-dialog";
import { removeAuthTokens } from "@workspace/shared-lib/auth";
import { useAuthToken } from "@/hooks/useAuthToken";
import {
  BarChart3,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Moon,
  Package,
  Sun,
  Ticket,
  type LucideIcon,
} from "lucide-react";
import { useTheme } from "next-themes";
import Link from "next/link";
import { useRouter } from "next/router";
import React from "react";
import LogoSvg from "../../public/images/logoSvg";
import { Avatar, AvatarFallback, AvatarImage } from "../ui/avatar";
import { Button } from "../ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../ui/dropdown-menu";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "../ui/sidebar";
import { Tooltip } from "../ui/tooltip";

// Types
interface NavigationItem {
  path: string;
  label: string;
  icon: LucideIcon;
  external?: boolean;
}

// Configuration
const NAVIGATION_ITEMS: NavigationItem[] = [
  {
    path: "/dashboard",
    label: "Demand Planning",
    icon: BarChart3,
  },

  {
    path:
      process.env.NEXT_PUBLIC_SUPPLY_PLAN_URL ||
      "https://supply-plan.ideaboxai.com/",
    label: "Supply Planning",
    icon: Package,
    external: true,
  },
];

// Reusable styling helper for sidebar menu buttons
const getSidebarMenuButtonClassName = (
  isActive: boolean,
  baseClassName?: string
) => {
  return cn(
    "h-10 rounded-md px-3 transition-all",
    isActive && [
      "!text-white !bg-white/20 border-gray-500 shadow-sm",
      // Override the Tailwind class .data-\[state=open\]\:hover\:bg-sidebar-accent with higher specificity
      "[&[data-state=open]]:hover:!bg-white/20",
      "[&[data-state=open]]:hover:!text-white",
      // Direct override for all hover states
      "hover:!bg-white/20",
      "data-[state=open]:hover:!bg-white/20",
      "data-[state=open]:hover:!text-white",
    ],
    !isActive && "text-white hover:bg-white/10",
    baseClassName
  );
};

const UserDropdown: React.FC<{ isCollapsed: boolean }> = ({ isCollapsed }) => {
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const { toast } = useToast();
  const [isHelpDialogOpen, setIsHelpDialogOpen] = React.useState(false);
  const [mounted, setMounted] = React.useState(false);
  const [userDetails, setUserDetails] = React.useState<{
    name: string;
    email: string;
    tenant: string;
    profile_image_url?: string;
  } | null>(null);

  // Watch for token changes to re-decode user details
  const authToken = useAuthToken();

  React.useEffect(() => {
    setMounted(true);
    const user = decode_auth_token();
    setUserDetails(user);
  }, [authToken]); // Re-run when token changes

  const user = userDetails;
  const username = user?.email || user?.name || "Demo User";

  const supportRequestMutation = useSubmitSupportRequest();

  const handleSupportSubmit = React.useCallback(
    async (payload: SupportRequestPayload) => {
      await supportRequestMutation.mutateAsync(payload);
    },
    [supportRequestMutation]
  );

  const userInitials = getInitials(user?.name || "");

  const handleLogout = React.useCallback(async () => {
    // Clear all caches before logout
    const { clearCubeCache } = await import("@workspace/ui/lib/api/cubeApi");
    const { useDashboardStore } = await import(
      "@workspace/ui/context/dashboard-context"
    );
    const queryClient = (await import("@/lib/query-client")).default;

    clearCubeCache();
    useDashboardStore.getState().resetDashboardStore();
    queryClient.clear(); // Clear React Query cache

    // Clear all auth tokens (access token and refresh token)
    removeAuthTokens();
    localStorage.removeItem("selected_project_id");
    router.push(`/auth/login/?realm=${user?.tenant}`);
  }, [router, user?.tenant]);

  // Shared dropdown menu items
  const dropdownMenuItems = (
    <>
      {mounted && theme === "light" ? (
        <DropdownMenuItem
          className="flex justify-between w-56"
          onClick={() => setTheme("dark")}
        >
          <div className="flex items-center gap-2">
            <Sun width={16} height={16} />
            Light Mode
          </div>
          <Tooltip message={<p>Enable dark mode</p>}>
            <Button size="icon_small" variant="icon" className="bg-transparent">
              <span className="sr-only">Toggle theme</span>
              <Moon />
            </Button>
          </Tooltip>
        </DropdownMenuItem>
      ) : mounted && theme === "dark" ? (
        <DropdownMenuItem
          className="flex justify-between w-56"
          onClick={() => setTheme("light")}
        >
          <div className="flex items-center gap-2">
            <Moon width={16} height={16} />
            Dark Mode
          </div>
          <Tooltip message={<p>Enable light mode</p>}>
            <Button size="icon_small" variant="icon" className="bg-transparent">
              <Sun />
              <span className="sr-only">Toggle theme</span>
            </Button>
          </Tooltip>
        </DropdownMenuItem>
      ) : null}

      <DropdownMenuItem
        className="flex justify-between w-56 cursor-pointer"
        onSelect={() => setIsHelpDialogOpen(true)}
      >
        <div className="flex items-center gap-2">
          <Ticket width={16} height={16} />
          Help
        </div>
      </DropdownMenuItem>
      <DropdownMenuItem onClick={handleLogout}>
        <LogOut width={16} height={16} />
        Sign Out
      </DropdownMenuItem>
    </>
  );

  return (
    <>
      <SupportDialog
        isOpen={isHelpDialogOpen}
        onOpenChange={setIsHelpDialogOpen}
        applicationName={"Demand Planner"}
        username={username}
        onSubmit={handleSupportSubmit}
        onToast={toast}
      />
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          {isCollapsed ? (
            <Button
              variant="ghost"
              className="translate-x-[-4px] relative h-10 w-10 rounded-md hover:bg-white/10"
            >
              <Avatar className="h-8 w-8 rounded-sm bg-primary border">
                <AvatarImage src={user?.profile_image_url || undefined} />
                <AvatarFallback className="h-8 w-8 rounded-sm text-xs">
                  {userInitials}
                </AvatarFallback>
              </Avatar>
            </Button>
          ) : (
            <Button
              variant="ghost"
              className="relative w-full justify-start gap-2 px-2 py-2 hover:bg-white/10 text-white"
            >
              <Avatar className="h-8 w-8 rounded-sm bg-primary border">
                <AvatarImage src={user?.profile_image_url || undefined} />
                <AvatarFallback className="h-8 w-8 rounded-sm text-xs">
                  {userInitials}
                </AvatarFallback>
              </Avatar>
              <div className="flex flex-col items-start min-w-0 flex-1">
                <span className="text-sm font-medium truncate w-full text-white">
                  {user?.name || "User"}
                </span>
                <span className="text-xs text-white/70 truncate w-full">
                  {user?.email || ""}
                </span>
              </div>
            </Button>
          )}
        </DropdownMenuTrigger>
        <DropdownMenuContent
          side={isCollapsed ? "right" : "top"}
          align="end"
          className="mb-2"
        >
          {dropdownMenuItems}
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
};

const CollapseButton = ({
  toggleSidebar,
  isCollapsed,
}: {
  toggleSidebar: () => void;
  isCollapsed: boolean;
}) => {
  return (
    <Tooltip
      message={<p>{isCollapsed ? "Expand sidebar" : "Collapse sidebar"}</p>}
    >
      <Button
        variant="ghost"
        className={cn(
          isCollapsed && "left-[-4px] translate-y-[-16px] ",
          !isCollapsed && "right-[-28px] top-1/2 -translate-y-1/2",
          "absolute w-8 h-8  rounded-full bg-fade-gradient hover:bg-fade-gradient text-white p-0"
        )}
        onClick={(e) => {
          e.preventDefault();
          toggleSidebar();
        }}
      >
        {isCollapsed ? (
          <ChevronRight className="h-4 w-4 text-white hover:text-white" />
        ) : (
          <ChevronLeft className="h-4 w-4 text-white hover:text-white" />
        )}
        <span className="sr-only">
          {isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
        </span>
      </Button>
    </Tooltip>
  );
};

export function DashboardSidebar() {
  const router = useRouter();
  const activePath = router.pathname;
  const { state, toggleSidebar, isMobile, setOpenMobile } = useSidebar();
  const isCollapsed = state === "collapsed";

  // Close drawer on mobile when navigating
  const handleNavigation = (path: string) => {
    if (isMobile) {
      setOpenMobile(false);
    }
    router.push(path);
  };

  return (
    <Sidebar
      collapsible="icon"
      side="left"
      className="[&_[data-sidebar=sidebar]]:bg-sidebar-gradient bg-clip-text [&_[data-sidebar=sidebar]]:border-r [&_[data-sidebar=sidebar]]:border-[#2a2f4a]"
    >
      <SidebarHeader className=" px-4 py-4">
        <SidebarMenu>
          <SidebarMenuItem>
            <div className="relative w-full">
              <SidebarMenuButton
                asChild
                size="lg"
                className="relative h-auto p-0 hover:bg-transparent data-[state=open]:bg-transparent"
              >
                <Link
                  href="/dashboard/"
                  className="flex items-center gap-3"
                  onClick={(e) => {
                    if (isMobile) {
                      e.preventDefault();
                      handleNavigation("/dashboard");
                    }
                  }}
                >
                  {!isCollapsed && (
                    <div className="flex-shrink-0">
                      <LogoSvg />
                    </div>
                  )}
                  {!isCollapsed && (
                    <div className="flex flex-col">
                      <h2 className="text-sm font-semibold text-white leading-tight">
                        Aqua AI
                      </h2>
                      <p className="text-xs text-white/70 leading-tight mt-0.5">
                        AI-Powered Operations
                      </p>
                    </div>
                  )}
                </Link>
              </SidebarMenuButton>
              {!isCollapsed && (
                <CollapseButton
                  toggleSidebar={toggleSidebar}
                  isCollapsed={isCollapsed}
                />
              )}
            </div>
          </SidebarMenuItem>
        </SidebarMenu>
        {isCollapsed && (
          <SidebarMenu>
            <SidebarMenuItem className="flex items-center justify-center">
              <CollapseButton
                toggleSidebar={toggleSidebar}
                isCollapsed={isCollapsed}
              />
            </SidebarMenuItem>
          </SidebarMenu>
        )}
      </SidebarHeader>

      <SidebarContent className="px-3 py-4">
        <SidebarMenu className="space-y-1">
          {NAVIGATION_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = !item.external && activePath.includes(item.path);
            const isExternal = item.external || false;

            return (
              <SidebarMenuItem key={item.path}>
                <SidebarMenuButton
                  asChild
                  isActive={isActive}
                  tooltip={isCollapsed ? item.label : undefined}
                  className={getSidebarMenuButtonClassName(isActive)}
                >
                  {isExternal ? (
                    <a
                      href={item.path}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-3"
                      onClick={() => {
                        if (isMobile) {
                          setOpenMobile(false);
                        }
                      }}
                    >
                      <Icon
                        size={18}
                        className={cn(
                          "transition-colors flex-shrink-0",
                          isActive ? "text-white" : "text-white"
                        )}
                      />
                      {!isCollapsed && (
                        <span className="text-sm font-medium text-white">
                          {item.label}
                        </span>
                      )}
                    </a>
                  ) : (
                    <Link
                      href={item.path}
                      className="flex items-center gap-3"
                      onClick={(e) => {
                        e.preventDefault();
                        handleNavigation(item.path);
                      }}
                    >
                      <Icon
                        size={18}
                        className={cn(
                          "transition-colors flex-shrink-0",
                          isActive ? "text-white" : "text-white"
                        )}
                      />
                      {!isCollapsed && (
                        <span className="text-sm font-medium text-white">
                          {item.label}
                        </span>
                      )}
                    </Link>
                  )}
                </SidebarMenuButton>
              </SidebarMenuItem>
            );
          })}
        </SidebarMenu>
      </SidebarContent>

      <SidebarFooter className="border-t border-[#2a2f4a] px-3 py-4">
        <UserDropdown isCollapsed={isCollapsed} />
      </SidebarFooter>
    </Sidebar>
  );
}
