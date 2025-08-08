import React, { forwardRef, HTMLAttributes, ReactElement } from "react";
import { cn } from "@/lib/utils";
import { HandleProps } from "@xyflow/react";

import { BaseHandle } from "@/components/base-handle";

const flexDirections = {
  top: "flex-col",
  right: "flex-row-reverse justify-end",
  bottom: "flex-col-reverse justify-end",
  left: "flex-row",
};

export const LabeledHandle = forwardRef<
  HTMLDivElement,
  HandleProps &
    HTMLAttributes<HTMLDivElement> & {
      header?: ReactElement;
      handleClassName?: string;
      labelClassName?: string;
      noHandle?: boolean;
    }
>(
  (
    { className, noHandle, handleClassName, header, position, ...props },
    ref
  ) => (
    <div
      ref={ref}
      title={typeof header === "string" ? header : undefined}
      className={cn(
        "relative flex items-center",
        flexDirections[position],
        className
      )}
    >
      {header}
      {!noHandle && (
        <BaseHandle
          position={position}
          className={handleClassName}
          {...props}
        />
      )}
    </div>
  )
) as React.ForwardRefExoticComponent<
  HandleProps &
    HTMLAttributes<HTMLDivElement> & {
      header?: ReactElement;
      handleClassName?: string;
      labelClassName?: string;
      noHandle?: boolean;
    } & React.RefAttributes<HTMLDivElement>
>;

LabeledHandle.displayName = "LabeledHandle";
