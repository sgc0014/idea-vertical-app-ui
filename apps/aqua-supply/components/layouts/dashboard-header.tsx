import {
  useAccountDetails,
  useSubmitSupportRequest,
  type SupportRequestPayload,
} from "@/hooks/data-fetching/useAccount";
import { useToast } from "@/hooks/use-toast";
import { cn, getInitials } from "@/lib/utils";
import { decode_auth_token } from "@/utilities/decode_auth_token";
import {
  AlertTriangle,
  BarChart3,
  Brain,
  LogOut,
  Menu,
  Moon,
  Settings,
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
import { Sheet, SheetContent, SheetTrigger } from "../ui/sheet";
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
  icon: LucideIcon;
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
  layout?: "desktop" | "mobile";
  className?: string;
}> = ({ item, isActive, onClick, layout = "desktop", className }) => {
  const Icon = item.icon;
  const gradientId = React.useId();
  const gradientTextClass = "bg-gradient-ocean bg-clip-text text-transparent";
  const isMobileLayout = layout === "mobile";
  return (
    <Button
      variant={"ghost"}
      onClick={onClick}
      className={cn(
        "gap-2",
        isMobileLayout
          ? "w-full justify-start px-4 py-4 text-base font-medium rounded-none "
          : undefined,
        className
      )}
    >
      <Icon
        size={isMobileLayout ? 18 : 16}
        className={cn(
          "transition-colors",
          isActive ? undefined : "text-gray-400"
        )}
        color={isActive ? `url(#${gradientId})` : undefined}
      >
        {isActive && (
          <defs>
            <linearGradient
              id={gradientId}
              x1="0"
              y1="0"
              x2="16"
              y2="16"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="hsl(236 84% 57%)" />
              <stop offset="88%" stopColor="hsl(193 99% 55%)" />
            </linearGradient>
          </defs>
        )}
      </Icon>
      <span
        className={cn(
          "transition-colors",
          isMobileLayout ? "text-base font-medium" : "text-sm font-medium",
          isActive ? gradientTextClass : "text-gray-400"
        )}
      >
        {item.label}
      </span>
    </Button>
  );
};

const BrandingSection: React.FC = () => (
  <div className="md:flex hidden items-center space-x-3">
    <Link href="/dashboard/">
      <div className="flex items-center gap-2">
        <LogoSvg />
      </div>
    </Link>
    <div className="hidden lg:block">
      <h1 className="text-text text-sm font-semibold ">Aqua AI</h1>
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

const MobileNavigation: React.FC<{
  activePath: string;
  onNavigate: (path: string) => void;
}> = ({ activePath, onNavigate }) => {
  const [open, setOpen] = React.useState(false);

  const handleNavigate = (path: string) => {
    onNavigate(path);
    setOpen(false);
  };

  return (
    <div className="md:hidden flex items-center gap-2">
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <Button variant="outline" size="icon" aria-label="Open navigation">
            <Menu className="h-5 w-5" />
          </Button>
        </SheetTrigger>
        <SheetContent
          side="left"
          showCloseButton={false}
          className="w-[280px] bg-background p-0"
        >
          <div className="flex items-center justify-between px-6 py-4 ">
            <Link href="/dashboard/">
              <div className="flex items-center gap-2">
                <LogoSvg />
                <div>
                  <h2 className="text-base font-semibold text-text">Aqua AI</h2>
                  <p className="text-xs text-muted-foreground">
                    AI-Powered Operations
                  </p>
                </div>
              </div>
            </Link>
          </div>
          <nav className="py-2">
            {NAVIGATION_ITEMS.map((item) => (
              <NavigationButton
                key={item.path}
                item={item}
                layout="mobile"
                isActive={activePath.includes(item.path)}
                onClick={() => handleNavigate(item.path)}
              />
            ))}
          </nav>
        </SheetContent>
      </Sheet>
      <div>
        {/*Current Page */}
        <span
          className={cn(
            "transition-colors",
            "bg-gradient-ocean bg-clip-text text-transparent font-semibold text-md"
          )}
        >
          {NAVIGATION_ITEMS.find((el) => activePath.includes(el.path))?.label ||
            "Dashboard"}
        </span>
      </div>
    </div>
  );
};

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

  const applicationName = React.useMemo(() => {
    if (
      typeof window !== "undefined" &&
      window?.location?.hostname?.includes("demand")
    ) {
      return "Demand Forecasting";
    }
    return "Aqua Supply Chain";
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
        applicationName={applicationName}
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
              router.push(`/auth/login`);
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
    <header className="bg-background-second shadow-sm relative border-b border-gray-200 px-4 sm:px-6 lg:px-8 py-4 z-20">
      <div className="flex items-center justify-between w-[95%] max-w-[1584px] mx-auto gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <MobileNavigation
            activePath={activePath}
            onNavigate={handleNavigation}
          />
          <BrandingSection />
        </div>
        <div className="hidden md:flex flex-1 justify-center">
          <NavigationSection
            activePath={activePath}
            onNavigate={handleNavigation}
          />
        </div>
        <UtilitiesSection />
      </div>
    </header>
  );
}
