import React, { useMemo } from "react";
import { useTheme } from "next-themes";
import { cn } from "@/lib/utils";
import { CheckCircle, AlertTriangle, Clock, AlertCircle } from "lucide-react";

export interface MetricItem {
  label: string;
  value: string | number;
  unit?: string;
  color?: string;
  isAnomaly?: boolean;
}

export interface AnomalyItem {
  message: string;
  severity: "low" | "medium" | "high" | "critical";
  type: "warning" | "error" | "info";
}

export type ProcessStatus =
  | "completed"
  | "in-progress"
  | "pending"
  | "warning"
  | "error"
  | "skipped";

export interface AdvancedMetricsConfig {
  // Basic configuration
  title: string;
  subtitle?: string;
  lotNumber?: string;

  // Status configuration
  status: ProcessStatus;
  statusText?: string;

  // Metrics configuration
  metrics: MetricItem[];

  // Anomalies configuration
  anomalies?: AnomalyItem[];

  // Styling configuration
  size?: "sm" | "md" | "lg" | "xl";
  variant?: "default" | "outlined" | "filled";
  colorScheme?: "auto" | "green" | "blue" | "orange" | "red" | "gray";

  // Layout configuration
  showHeader?: boolean;
  showFooter?: boolean;
  footerText?: string;
  footerTimestamp?: string;

  // Interactive configuration
  clickable?: boolean;
  hoverable?: boolean;

  // Custom styling
  backgroundColor?: string;
  borderColor?: string;
  borderRadius?: number;
  padding?: string;
  margin?: string;
  width?: string;
  height?: string;

  // Animation
  animateOnLoad?: boolean;
  animationDuration?: number;
}

export interface AdvancedMetricsChartProps {
  config: AdvancedMetricsConfig;
  className?: string;
  style?: React.CSSProperties;
  onClick?: (config: AdvancedMetricsConfig) => void;
  loading?: boolean;
}

// Skeleton loader component for advanced metrics
const AdvancedMetricsSkeleton: React.FC<{ config: AdvancedMetricsConfig }> = ({
  config,
}) => {
  const size = config.size || "md";

  const sizeClasses = {
    sm: {
      container: "p-3",
      title: "h-4",
      subtitle: "h-3",
      metric: "h-3",
      status: "h-6",
    },
    md: {
      container: "p-4",
      title: "h-5",
      subtitle: "h-4",
      metric: "h-4",
      status: "h-8",
    },
    lg: {
      container: "p-6",
      title: "h-6",
      subtitle: "h-5",
      metric: "h-5",
      status: "h-10",
    },
    xl: {
      container: "p-8",
      title: "h-7",
      subtitle: "h-6",
      metric: "h-6",
      status: "h-12",
    },
  };

  return (
    <div
      className={cn(
        "relative rounded-lg transition-all duration-200 overflow-hidden w-full h-full",
        sizeClasses[size].container,
        "bg-background"
      )}
    >
      {/* Header Skeleton */}
      {config.showHeader !== false && (
        <div className="mb-4">
          <div
            className={cn(
              "bg-muted rounded animate-pulse mb-2",
              sizeClasses[size].title,
              "w-2/3"
            )}
          />
          <div
            className={cn(
              "bg-muted rounded animate-pulse",
              sizeClasses[size].subtitle,
              "w-1/2"
            )}
          />
        </div>
      )}

      {/* Status Skeleton */}
      <div className="mb-4">
        <div
          className={cn(
            "bg-muted rounded animate-pulse mb-2",
            sizeClasses[size].status,
            "w-1/4"
          )}
        />
        <div
          className={cn(
            "bg-muted rounded animate-pulse",
            sizeClasses[size].subtitle,
            "w-1/3"
          )}
        />
      </div>

      {/* Metrics Skeleton */}
      <div className="space-y-3 mb-4">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="flex justify-between items-center">
            <div
              className={cn(
                "bg-muted rounded animate-pulse",
                sizeClasses[size].metric,
                "w-1/3"
              )}
            />
            <div
              className={cn(
                "bg-muted rounded animate-pulse",
                sizeClasses[size].metric,
                "w-1/4"
              )}
            />
          </div>
        ))}
      </div>

      {/* Anomalies Skeleton */}
      {config.anomalies && config.anomalies.length > 0 && (
        <div className="mb-4">
          <div
            className={cn(
              "bg-muted rounded animate-pulse mb-2",
              sizeClasses[size].subtitle,
              "w-1/4"
            )}
          />
          <div className="space-y-2">
            {[...Array(2)].map((_, i) => (
              <div
                key={i}
                className={cn(
                  "bg-muted rounded animate-pulse",
                  sizeClasses[size].metric,
                  "w-full"
                )}
              />
            ))}
          </div>
        </div>
      )}

      {/* Footer Skeleton */}
      {config.showFooter && (
        <div className="pt-4 border-t border-border">
          <div
            className={cn(
              "bg-muted rounded animate-pulse",
              sizeClasses[size].subtitle,
              "w-1/2"
            )}
          />
        </div>
      )}
    </div>
  );
};

export const AdvancedMetricsChart: React.FC<AdvancedMetricsChartProps> = ({
  config,
  className,
  style,
  onClick,
  loading = false,
}) => {
  const { theme } = useTheme();

  // Show skeleton while loading
  if (loading) {
    return <AdvancedMetricsSkeleton config={config} />;
  }

  // Default configuration
  const defaultConfig: Partial<AdvancedMetricsConfig> = {
    size: "md",
    variant: "default",
    colorScheme: "auto",
    showHeader: true,
    showFooter: true,
    clickable: false,
    hoverable: true,
    animateOnLoad: true,
    animationDuration: 300,
  };

  // Merge config with defaults
  const finalConfig = { ...defaultConfig, ...config };

  // Status configuration
  const statusConfig = useMemo(() => {
    const statusMap = {
      completed: {
        icon: CheckCircle,
        color: "text-green-600",
        bgColor: "bg-green-50",
        borderColor: "border-green-200",
        dotColor: "bg-green-500",
      },
      "in-progress": {
        icon: Clock,
        color: "text-blue-600",
        bgColor: "bg-blue-50",
        borderColor: "border-blue-200",
        dotColor: "bg-blue-500",
      },
      pending: {
        icon: Clock,
        color: "text-gray-600",
        bgColor: "bg-gray-50",
        borderColor: "border-gray-200",
        dotColor: "bg-gray-500",
      },
      warning: {
        icon: AlertTriangle,
        color: "text-orange-600",
        bgColor: "bg-orange-50",
        borderColor: "border-orange-200",
        dotColor: "bg-orange-500",
      },
      error: {
        icon: AlertCircle,
        color: "text-red-600",
        bgColor: "bg-red-50",
        borderColor: "border-red-200",
        dotColor: "bg-red-500",
      },
      skipped: {
        icon: AlertTriangle,
        color: "text-orange-600",
        bgColor: "bg-orange-50",
        borderColor: "border-orange-200",
        dotColor: "bg-orange-500",
      },
    };

    return statusMap[finalConfig.status] || statusMap.pending;
  }, [finalConfig.status]);

  // Size classes
  const sizeClasses = {
    sm: {
      container: "p-3",
      title: "text-sm",
      subtitle: "text-xs",
      metricLabel: "text-xs",
      metricValue: "text-lg",
      anomaly: "text-xs",
    },
    md: {
      container: "p-4",
      title: "text-base",
      subtitle: "text-sm",
      metricLabel: "text-sm",
      metricValue: "text-xl",
      anomaly: "text-sm",
    },
    lg: {
      container: "p-6",
      title: "text-lg",
      subtitle: "text-base",
      metricLabel: "text-base",
      metricValue: "text-2xl",
      anomaly: "text-base",
    },
    xl: {
      container: "p-8",
      title: "text-xl",
      subtitle: "text-lg",
      metricLabel: "text-lg",
      metricValue: "text-3xl",
      anomaly: "text-lg",
    },
  };

  // Color scheme mapping
  const colorSchemeMap = {
    green: {
      bg: "bg-green-50",
      border: "border-green-200",
      text: "text-green-800",
    },
    blue: {
      bg: "bg-blue-50",
      border: "border-blue-200",
      text: "text-blue-800",
    },
    orange: {
      bg: "bg-orange-50",
      border: "border-orange-200",
      text: "text-orange-800",
    },
    red: {
      bg: "bg-red-50",
      border: "border-red-200",
      text: "text-red-800",
    },
    gray: {
      bg: "bg-gray-50",
      border: "border-gray-200",
      text: "text-gray-800",
    },
  };

  // Get color scheme based on status or custom setting
  const getColorScheme = () => {
    if (finalConfig.colorScheme === "auto") {
      switch (finalConfig.status) {
        case "completed":
          return colorSchemeMap.green;
        case "in-progress":
          return colorSchemeMap.blue;
        case "warning":
        case "skipped":
          return colorSchemeMap.orange;
        case "error":
          return colorSchemeMap.red;
        default:
          return colorSchemeMap.gray;
      }
    }
    return colorSchemeMap[finalConfig.colorScheme || "gray"];
  };

  const colorScheme = getColorScheme();

  // Animation styles
  const animationStyles = finalConfig.animateOnLoad
    ? {
        animation: `slideInUp ${finalConfig.animationDuration}ms ease-out`,
      }
    : {};

  const StatusIcon = statusConfig.icon;

  return (
    <div
      className={cn(
        "relative rounded-lg overflow-hidden border transition-all duration-200",
        sizeClasses[finalConfig.size || "md"].container,
        colorScheme.bg,
        colorScheme.border,
        finalConfig.hoverable && "hover:shadow-md hover:scale-[1.02]",
        finalConfig.clickable && "cursor-pointer",
        className
      )}
      style={{
        backgroundColor: finalConfig.backgroundColor || undefined,
        borderColor: finalConfig.borderColor || undefined,
        borderRadius: finalConfig.borderRadius
          ? `${finalConfig.borderRadius}px`
          : undefined,
        padding: finalConfig.padding,
        margin: finalConfig.margin,
        width: finalConfig.width,
        height: finalConfig.height,
        ...animationStyles,
        ...style,
      }}
      onClick={() => finalConfig.clickable && onClick?.(finalConfig)}
    >
      {/* Header */}
      {finalConfig.showHeader && (
        <div className="flex items-start justify-between mb-4">
          <div className="flex-1">
            <h3
              className={cn(
                "font-semibold text-gray-900",
                sizeClasses[finalConfig.size || "md"].title
              )}
            >
              {finalConfig.title}
            </h3>
            {finalConfig.lotNumber && (
              <p className="text-sm text-gray-600 mt-1">
                Lot: {finalConfig.lotNumber}
              </p>
            )}
          </div>

          {/* Status Indicator */}
          <div className="flex items-center gap-2">
            <div
              className={cn("w-2 h-2 rounded-full", statusConfig.dotColor)}
            />
            <StatusIcon className={cn("w-4 h-4", statusConfig.color)} />
          </div>
        </div>
      )}

      {/* Metrics Grid */}
      <div className="grid grid-cols-2 gap-4 mb-4">
        {finalConfig.metrics.map((metric, index) => (
          <div key={index} className="space-y-1">
            <div
              className={cn(
                "text-gray-600 font-medium",
                sizeClasses[finalConfig.size || "md"].metricLabel
              )}
            >
              {metric.label}
            </div>
            <div
              className={cn(
                "font-bold",
                sizeClasses[finalConfig.size || "md"].metricValue,
                metric.color || "text-gray-900",
                metric.isAnomaly && "text-red-600"
              )}
            >
              {metric.value}
              {metric.unit && (
                <span className="text-sm font-normal text-gray-500 ml-1">
                  {metric.unit}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Anomalies */}
      {finalConfig.anomalies && finalConfig.anomalies.length > 0 && (
        <div className="space-y-2 mb-4">
          {finalConfig.anomalies.map((anomaly, index) => (
            <div
              key={index}
              className={cn(
                "p-2 rounded-md text-red-700 bg-red-100 border border-red-200",
                sizeClasses[finalConfig.size || "md"].anomaly
              )}
            >
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{anomaly.message}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Footer */}
      {finalConfig.showFooter &&
        (finalConfig.footerText || finalConfig.footerTimestamp) && (
          <div className="pt-4 border-t border-gray-200">
            <div className="flex items-center justify-between text-xs text-gray-500">
              {finalConfig.footerText && <span>{finalConfig.footerText}</span>}
              {finalConfig.footerTimestamp && (
                <span>{finalConfig.footerTimestamp}</span>
              )}
            </div>
          </div>
        )}

      {/* Animation keyframes */}
      <style jsx>{`
        @keyframes slideInUp {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </div>
  );
};

export default AdvancedMetricsChart;
