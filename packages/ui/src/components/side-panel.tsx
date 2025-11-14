import { Button } from "./button";
import { cn } from "../lib/utils";
import { X } from "lucide-react";
import { useEffect } from "react";

type Position = "left" | "right" | "top" | "bottom";

interface SidePanelProps {
  isOpen: boolean;
  onClose: () => void;
  position?: Position;
  width?: string;
  height?: string;
  showBackdrop?: boolean;
  title?: string;
  headerContent?: React.ReactNode;
  className?: string;
  children?: React.ReactNode;
  hideCloseButton?: boolean;
  contentClassName?: string;
  titleClassName?: string;
  roundedBorders?: boolean;
  footerContent?: React.ReactNode;
}

export function SidePanel({
  isOpen,
  onClose,
  position = "right",
  width = "400px",
  height = "100vh",
  showBackdrop = true,
  title,
  headerContent,
  className,
  children,
  hideCloseButton = true,
  contentClassName,
  titleClassName,
  roundedBorders = true,
  footerContent,
}: SidePanelProps) {
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isOpen]);

  const getTransformStyle = (pos: Position) => {
    switch (pos) {
      case "left":
        return isOpen ? "translate-x-0" : "-translate-x-full";
      case "right":
        return isOpen ? "translate-x-0" : "translate-x-full";
      case "top":
        return isOpen ? "translate-y-0" : "-translate-y-full";
      case "bottom":
        return isOpen ? "translate-y-0" : "translate-y-full";
    }
  };

  return (
    <>
      {/* Backdrop Layer - Always present but opacity changes based on showBackdrop */}
      {isOpen && (
        <div
          className={cn(
            "fixed inset-0 z-40",
            showBackdrop ? "bg-black/20" : "bg-transparent"
          )}
          onClick={onClose}
          data-testid="side-panel-backdrop"
        />
      )}

      {/* Panel Layer */}
      <div
        className={cn(
          "fixed z-50",
          position === "left" && "left-0 top-0 bottom-0",
          position === "right" && "right-0 top-0 bottom-0",
          position === "top" && "top-0 left-0 right-0",
          position === "bottom" && "bottom-0 left-0 right-0",
          !isOpen && "pointer-events-none"
        )}
      >
        <div
          style={{
            width: position === "top" || position === "bottom" ? "100%" : width,
            height:
              position === "left" || position === "right" ? height : height,
            boxShadow:
              position === "right" ? "-4px 0px 4px 0px #0000001A" : undefined,
          }}
          className={cn(
            "bg-background-first",
            "transition-transform duration-300",
            "border",
            position === "right" && "border-l",
            position === "left" && "border-r",
            position === "top" && "border-b",
            position === "bottom" && "border-t",
            roundedBorders && [
              "shadow-lg",
              position === "right" && "rounded-l-lg",
              position === "left" && "rounded-r-lg",
              position === "top" && "rounded-b-lg",
              position === "bottom" && "rounded-t-lg",
            ],
            getTransformStyle(position),
            className
          )}
        >
          {(title || headerContent) && (
            <div className="flex items-center w-full justify-between p-4">
              {title && (
                <h2 className={cn("text-lg font-semibold", titleClassName)}>
                  {title}
                </h2>
              )}
              {headerContent}
              {!hideCloseButton && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={onClose}
                  className="hover:bg-background-hover"
                >
                  <X className="h-4 w-4" />
                </Button>
              )}
            </div>
          )}

          <div
            className={cn(
              "h-[calc(100%-${footerContent ? '115px' : '65px'})] overflow-y-auto",
              contentClassName
            )}
          >
            {children}
          </div>
          {footerContent && (
            <div className="absolute w-full bottom-0 border-t p-4 bg-background-first">
              {footerContent}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
