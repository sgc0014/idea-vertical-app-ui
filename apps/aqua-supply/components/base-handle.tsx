import { forwardRef } from "react";
import { Handle, HandleProps } from "@xyflow/react";

import { cn } from "@/lib/utils";

export type BaseHandleProps = HandleProps;

export const BaseHandle = forwardRef<HTMLDivElement, BaseHandleProps>(
  ({ className, children, ...props }, ref) => {
    return (
      <Handle
        ref={ref}
        {...props}
        className={cn(
          "h-[11px] w-[11px] opacity-0 rounded-ful transition ",
          className
        )}
        {...props}
      >
        {children}
      </Handle>
    );
  }
) as React.ForwardRefExoticComponent<
  BaseHandleProps & React.RefAttributes<HTMLDivElement>
>;

BaseHandle.displayName = "BaseHandle";
