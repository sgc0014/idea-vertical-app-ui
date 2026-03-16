import { useSidebar } from "../ui/sidebar";
import { cn } from "@/lib/utils";
import { useRouter } from "next/router";
import React from "react";
import {
  AlertTriangle,
  BarChart3,
  Brain,
  Menu,
  type LucideIcon,
} from "lucide-react";
import { Button } from "../ui/button";
import { useTranslation } from "@workspace/ui/hooks/use-translation";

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

// Minimal header component - just shows current page title and sidebar trigger
export default function DashboardHeader() {
  const { t } = useTranslation();
  const router = useRouter();
  const activePath = router.pathname;
  const { isMobile, toggleSidebar } = useSidebar();

  const currentPageLabel =
    NAVIGATION_ITEMS.find((el) => activePath.includes(el.path))?.label ||
    "Dashboard";

  // Desktop: just render page name
  if (!isMobile) {
    return (
      <div className="flex items-center gap-2 pl-10 pb-2 pt-6">
        <h1 className={cn("text-sm font-semibold", "text-primary")}>
          Production Operations Command Center
        </h1>
        <span className="text-sm text-gray-400">{"/"}</span>
        <h1 className={cn("text-sm font-semibold", " ")}>
          {t(currentPageLabel)}
        </h1>
      </div>
    );
  }

  // Mobile: render full header with sidebar toggle
  return (
    <header className="sticky top-0 z-50 bg-background border-b border-border h-14 flex items-center px-4 md:px-6">
      <div className="flex items-center gap-4 w-full">
        <Button
          variant="icon_ghost"
          size="icon"
          onClick={toggleSidebar}
          className="md:hidden"
        >
          <Menu className="h-5 w-5" />
          <span className="sr-only">Open menu</span>
        </Button>
        <h1
          className={cn(
            "text-lg font-semibold",
            "bg-gradient-ocean bg-clip-text text-transparent",
          )}
        >
          {t(currentPageLabel)}
        </h1>
      </div>
    </header>
  );
}
