import {
  useAccountDetails,
  useSubmitSupportRequest,
  type SupportRequestPayload,
} from "@/hooks/data-fetching/useAccount";
import { useToast } from "@/hooks/use-toast";
import { getInitials } from "@/lib/utils";
import { decode_auth_token } from "@/utilities/decode_auth_token";
import {
  AlertTriangle,
  BarChart3,
  Brain,
  LogOut,
  Moon,
  Settings,
  Sun,
  Ticket,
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
import { Tooltip } from "../ui/tooltip";
import { SupportDialog } from "@workspace/ui/components/support-dialog";

// Types
interface NavigationItem {
  path: string;
  label: string;
  icon: React.ComponentType<{ size?: number }>;
}

// Configuration
const NAVIGATION_ITEMS: NavigationItem[] = [
  {
    path: "/dashboard",
    label: "Dashboard",
    icon: BarChart3,
  },
  {
    path: "/alerts",
    label: "Alert Management",
    icon: AlertTriangle,
  },
  {
    path: "/agents",
    label: "AI Hub",
    icon: Brain,
  },
];

const NavigationButton: React.FC<{
  item: NavigationItem;
  isActive: boolean;
  onClick: () => void;
}> = ({ item, isActive, onClick }) => {
  const Icon = item.icon;
  return (
    <Button variant={isActive ? "default" : "ghost"} onClick={onClick}>
      <Icon size={16} />
      <span>{item.label}</span>
    </Button>
  );
};

const BrandingSection: React.FC = () => (
  <div className="flex items-center space-x-3">
    <Link href="/dashboard/">
      <div className="flex items-center gap-2">
        <LogoSvg />
      </div>
    </Link>
    <div>
      <h1 className="text-xl font-bold bg-gradient-ocean bg-clip-text text-transparent">
        Aqua AI Command Center
      </h1>
      <p className="text-xs text-gray-400">AI-Powered Operations</p>
    </div>
  </div>
);

const NavigationSection: React.FC<{
  activePath: string;
  onNavigate: (path: string) => void;
}> = ({ activePath, onNavigate }) => (
  <div className="flex items-center space-x-6">
    {NAVIGATION_ITEMS.map((item) => (
      <NavigationButton
        key={item.path}
        item={item}
        isActive={activePath.includes(item.path)}
        onClick={() => onNavigate(item.path)}
      />
    ))}
  </div>
);

const UserDropdown: React.FC = () => {
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const { data: accountData } = useAccountDetails();
  const { toast } = useToast();
  const [isHelpDialogOpen, setIsHelpDialogOpen] = React.useState(false);
  const [userDetails, setUserDetails] = React.useState<{
    name: string;
    email: string;
    tenant: string;
  } | null>(null);

  React.useEffect(() => {
    const user = decode_auth_token();
    setUserDetails(user);
  }, []);

  const username =
    accountData?.data?.username || accountData?.data?.email || "";

  const supportRequestMutation = useSubmitSupportRequest();

  const handleSupportSubmit = React.useCallback(
    async (payload: SupportRequestPayload) => {
      await supportRequestMutation.mutateAsync(payload);
    },
    [supportRequestMutation]
  );

  return (
    <>
      <SupportDialog
        isOpen={isHelpDialogOpen}
        onOpenChange={setIsHelpDialogOpen}
        applicationName={"Demand Forecasting"}
        username={username}
        onSubmit={handleSupportSubmit}
        onToast={toast}
      />
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            className="relative flex items-center gap-2 px-3 py-2 hover:bg-gray-100 dark:hover:bg-gray-800"
          >
            <Avatar className="h-8 w-8 rounded-sm bg-primary border">
              <AvatarImage
                src={accountData?.data?.profile_image_url || undefined}
              />
              <AvatarFallback className="h-8 w-8 rounded-sm text-xs">
                {getInitials(
                  accountData?.data?.full_name || userDetails?.name || ""
                )}
              </AvatarFallback>
            </Avatar>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent side="bottom" align="end" className="mb-2">
          {theme === "light" ? (
            <DropdownMenuItem
              className="flex justify-between w-56"
              onClick={() => setTheme("dark")}
            >
              <div className="flex items-center gap-2">
                <Sun width={16} height={16} />
                Light Mode
              </div>
              <Tooltip message={<p>Enable dark mode</p>}>
                <Button
                  size="icon_small"
                  variant="icon"
                  className="bg-transparent"
                >
                  <span className="sr-only">Toggle theme</span>
                  <Moon />
                </Button>
              </Tooltip>
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem
              className="flex justify-between w-56"
              onClick={() => setTheme("light")}
            >
              <div className="flex items-center gap-2">
                <Moon width={16} height={16} />
                Dark Mode
              </div>
              <Tooltip message={<p>Enable light mode</p>}>
                <Button
                  size="icon_small"
                  variant="icon"
                  className="bg-transparent"
                >
                  <Sun />
                  <span className="sr-only">Toggle theme</span>
                </Button>
              </Tooltip>
            </DropdownMenuItem>
          )}

          <DropdownMenuItem
            className="flex justify-between w-56"
            onClick={() => {
              router.push("/settings/account");
            }}
          >
            <div className="flex items-center gap-2">
              <Settings width={16} height={16} />
              Settings
            </div>
          </DropdownMenuItem>

          <DropdownMenuItem
            className="flex justify-between w-56 cursor-pointer"
            onSelect={() => setIsHelpDialogOpen(true)}
          >
            <div className="flex items-center gap-2">
              <Ticket width={16} height={16} />
              Help
            </div>
          </DropdownMenuItem>

          <DropdownMenuItem
            onClick={async () => {
              // Clear all caches before logout
              const { clearCubeCache } = await import(
                "@workspace/ui/lib/api/cubeApi"
              );
              const { useDashboardStore } = await import(
                "@workspace/ui/context/dashboard-context"
              );
              const queryClient = (await import("@/lib/query-client")).default;

              clearCubeCache();
              useDashboardStore.getState().resetDashboardStore();
              queryClient.clear(); // Clear React Query cache

              // Clear auth and redirect
              document.cookie =
                "auth_token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";
              localStorage.removeItem("selected_project_id");
              router.push(`/auth/login/?realm=${userDetails?.tenant}`);
            }}
          >
            <LogOut width={16} height={16} />
            Sign Out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
};

const UtilitiesSection: React.FC = () => (
  <div className="flex items-center space-x-4">
    <UserDropdown />
  </div>
);

// Main Component
export default function DashboardHeader() {
  const router = useRouter();
  const activePath = router.pathname;

  const handleNavigation = (path: string) => {
    router.push(path);
  };

  return (
    <header className="bg-background-second shadow-sm relative border-b border-gray-200 px-6 py-4 z-20">
      <div className="flex items-center justify-between container mx-auto">
        <BrandingSection />
        <NavigationSection
          activePath={activePath}
          onNavigate={handleNavigation}
        />
        <UtilitiesSection />
      </div>
    </header>
  );
}
