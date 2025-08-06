import * as TooltipPrimitive from "@radix-ui/react-tooltip";
import * as React from "react";

// Custom tooltip component that uses a different structure to avoid affecting child elements
export function HoverTooltip({
  children,
  message,
  show,
  side = "bottom",
}: {
  children: React.ReactNode;
  message: React.ReactNode;
  show?: boolean;
  side?: "top" | "right" | "bottom" | "left";
}) {
  if (!show) return <>{children}</>;

  return (
    <TooltipPrimitive.Provider delayDuration={200}>
      <TooltipPrimitive.Root>
        <div className="relative">
          {children}
          <TooltipPrimitive.Trigger asChild>
            <div
              className="absolute inset-0 cursor-help z-10"
              onClick={(e) => e.preventDefault()}
            >
              {/* Invisible overlay */}
            </div>
          </TooltipPrimitive.Trigger>
          <TooltipPrimitive.Portal>
            <TooltipPrimitive.Content
              sideOffset={5}
              side={side}
              className="z-[99999] text-white bg-primary rounded p-2 text-xs shadow-md animate-in fade-in-50 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95"
            >
              {message}
              <TooltipPrimitive.Arrow
                className="fill-primary"
                width={12}
                height={6}
              />
            </TooltipPrimitive.Content>
          </TooltipPrimitive.Portal>
        </div>
      </TooltipPrimitive.Root>
    </TooltipPrimitive.Provider>
  );
}
