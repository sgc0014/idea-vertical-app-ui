import { cn } from "@/lib/utils";
import { ArrowRight, LineChart, Settings } from "lucide-react";
import { useRouter } from "next/router";
import React from "react";

interface GetStartedCardProps {
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string; size?: number }>;
  onClick: () => void;
  variant?: "primary" | "secondary";
}

const GetStartedCard: React.FC<GetStartedCardProps> = ({
  title,
  description,
  icon: Icon,
  onClick,
  variant = "secondary",
}) => {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex flex-col items-start p-6 rounded-lg border-2 transition-all duration-200 hover:shadow-lg hover:scale-[1.02]",
        variant === "primary"
          ? "bg-primary text-primary-foreground border-primary"
          : "bg-white dark:bg-gray-800 border-blue-200 dark:border-blue-700 text-foreground"
      )}
    >
      <div
        className={cn(
          "mb-4 p-3 rounded-lg",
          variant === "primary"
            ? "bg-white/20"
            : "bg-blue-50 dark:bg-blue-900/20"
        )}
      >
        <Icon
          className={cn(
            variant === "primary"
              ? "text-white"
              : "text-blue-600 dark:text-blue-400"
          )}
          size={24}
        />
      </div>
      <h3
        className={cn(
          "text-lg font-semibold mb-2",
          variant === "primary" ? "text-white" : "dark:text-white text-foreground"
        )}
      >
        {title}
      </h3>
      <p
        className={cn(
          "text-sm text-left",
          variant === "primary"
            ? "text-white/90"
            : "text-gray-600 dark:text-gray-300"
        )}
      >
        {description}
      </p>
    </button>
  );
};

export default function GetStartedSection() {
  const router = useRouter();

  const handleNavigate = (path: string) => {
    router.push(path);
  };

  return (
    <div className="w-full bg-white dark:bg-background rounded-lg p-6 mb-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <h2 className="text-2xl dark:text-white font-bold text-foreground">Get Started</h2>
          <ArrowRight className="text-gray-400" size={20} />
        </div>
      </div>

      {/* Description */}
      <p className="text-gray-600 dark:text-gray-400 mb-6">
        Choose where to begin your demand planning workflow
      </p>

      {/* Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <GetStartedCard
          title="Open Workbench"
          description="View forecasts, analyze SKUs, and make adjustments"
          icon={LineChart}
          onClick={() => handleNavigate("/workbench")}
          variant="primary"
        />
        <GetStartedCard
          title="Configure Sources"
          description="Set up demand sources and data connections"
          icon={Settings}
          onClick={() => handleNavigate("/configure-sources")}
          variant="secondary"
        />
      
      </div>
    </div>
  );
}
