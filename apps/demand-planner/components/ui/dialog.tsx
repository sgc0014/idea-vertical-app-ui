import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { Inter } from "next/font/google";
import * as React from "react";

import { cn } from "@/lib/utils";
const inter = Inter({ subsets: ["latin"] });

const Dialog = DialogPrimitive.Root;

const DialogTrigger = DialogPrimitive.Trigger;

const DialogPortal = DialogPrimitive.Portal;

const DialogClose = DialogPrimitive.Close;

const DialogOverlay = React.forwardRef<
  React.ComponentRef<typeof DialogPrimitive.Overlay>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Overlay>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Overlay
    ref={ref}
    className={cn(
      "fixed inset-0 z-50 bg-black/40  data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0" +
        "data-[state=open]:fade-in-0",
      className
    )}
    {...props}
  />
));
DialogOverlay.displayName = DialogPrimitive.Overlay.displayName;

const sizeMap = {
  sm: "w-[83vw] max-w-[450px] rounded-[12px]",
  md: "w-[83vw] max-w-[680px] rounded-[12px]",
  lg: "w-[83vw] max-w-[1200px] max-h-[89vh] rounded-[12px] overflow",
};

type DialogSize = keyof typeof sizeMap;

const DialogContent = React.forwardRef<
  React.ComponentRef<typeof DialogPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content> & {
    hasClose?: boolean;
    size?: DialogSize;
    /** When false, prevents closing the dialog when clicking outside. Default: true */
    closeOnClickOutside?: boolean;
  }
>(
  (
    {
      className,
      children,
      hasClose = true,
      size = "md",
      closeOnClickOutside = true,
      ...props
    },
    ref
  ) => (
    <DialogPortal>
      <DialogOverlay />
      <DialogPrimitive.Content
        aria-describedby={undefined}
        ref={ref}
        onPointerDownOutside={
          !closeOnClickOutside ? (e) => e.preventDefault() : undefined
        }
        onInteractOutside={
          !closeOnClickOutside ? (e) => e.preventDefault() : undefined
        }
        className={cn(
          "fixed left-[50%] overflow-y-auto  w-full top-[50%] z-50  translate-x-[-50%] translate-y-[-50%] gap-4 border bg-background-second p-6  shadow-lg duration-200" +
            " data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 " +
            "data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[state=closed]:slide-out-to-left-1/2 data-[state=closed]:slide-out-to-top-[48%]" +
            " data-[state=open]:slide-in-from-left-1/2 data-[state=open]:slide-in-from-top-[48%] sm:rounded-lg flex flex-col",
          inter.className,
          size ? sizeMap[size] : " max-w-lg",
          className
        )}
        {...props}
      >
        {children}
        {hasClose && (
          <DialogPrimitive.Close
            className="absolute right-4 top-4 rounded-sm  ring-offset-background transition-opacity hover:opacity-100
       focus:outline-none hover:text-primary focus:ring-2 focus:ring-primary hover:bg-background-hover focus:ring-offset-2 disabled:pointer-events-none data-[state=open]:bg-accent text-text"
          >
            <X className="h-4 w-4" />
            <span className="sr-only">Close</span>
          </DialogPrimitive.Close>
        )}
      </DialogPrimitive.Content>
    </DialogPortal>
  )
);
DialogContent.displayName = DialogPrimitive.Content.displayName;

const DialogHeader = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn(
      "flex flex-col space-y-1.5 text-center sm:text-left text-text",
      inter.className,
      className
    )}
    {...props}
  />
);
DialogHeader.displayName = "DialogHeader";

const DialogFooter = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn(
      "sticky bottom-0 w-full z-[51] flex justify-center bg-background-second py-5 flex-col-reverse sm:flex-row  sm:space-x-2",
      inter.className,
      className
    )}
    {...props}
  />
);
DialogFooter.displayName = "DialogFooter";

const DialogTitle = React.forwardRef<
  React.ComponentRef<typeof DialogPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Title
    ref={ref}
    className={cn(
      "text-lg  text-text font-semibold leading-none tracking-tight",
      className
    )}
    {...props}
  />
));
DialogTitle.displayName = DialogPrimitive.Title.displayName;

const DialogDescription = React.forwardRef<
  React.ComponentRef<typeof DialogPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Description
    ref={ref}
    className={cn("text-sm text-muted-foreground", inter.className, className)}
    {...props}
  />
));
DialogDescription.displayName = DialogPrimitive.Description.displayName;

export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
};
