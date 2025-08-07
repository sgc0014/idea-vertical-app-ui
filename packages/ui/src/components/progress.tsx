import { cn } from "@/lib/utils";
import * as React from "react";

interface ProgressProps extends React.HTMLAttributes<HTMLDivElement> {
  value: number;
  max?: number;
  showValue?: boolean;
  size?: "sm" | "md" | "lg";
  variant?: "default" | "success" | "error";
}

const Progress = React.forwardRef<HTMLDivElement, ProgressProps>(
  ({ className, value, max = 100, showValue = false, size = "md", variant = "default", ...props }, ref) => {
    const percentage = Math.min(Math.max((value / max) * 100, 0), 100);

    const variantStyles = {
      default: "bg-primary",
      success: "bg-green-500",
      error: "bg-red-500"
    };

    const sizeStyles = {
      sm: "h-1",
      md: "h-2",
      lg: "h-3"
    };

    return (
      <div ref={ref} className={cn("relative w-full overflow-hidden rounded-full bg-gray-200", sizeStyles[size], className)} {...props}>
        <div
          className={cn("h-full w-full flex-1 transition-all", variantStyles[variant])}
          style={{ transform: `translateX(-${100 - percentage}%)` }}
        />
        {showValue && (
          <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-xs font-medium">{Math.round(percentage)}%</span>
        )}
      </div>
    );
  }
);

Progress.displayName = "Progress";

export { Progress };
