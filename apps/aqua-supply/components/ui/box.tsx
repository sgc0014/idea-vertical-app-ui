import { Slot } from "@radix-ui/react-slot";
import { ElementType, HTMLAttributes } from "react";

interface BoxProps extends HTMLAttributes<HTMLElement> {
  asChild?: boolean;
}

export function Box({ asChild, ...props }: BoxProps) {
  const Comp: ElementType = asChild ? Slot : "div";
  return <Comp {...props} />;
}
