import React, { ReactNode } from "react";
import { X } from "lucide-react";
import { Button } from "@workspace/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogTrigger,
} from "@workspace/ui/components/dialog";

export interface BottomDrawerDialogProps {
  /** Whether the dialog is open */
  open: boolean;
  /** Callback when dialog open state changes */
  onOpenChange: (open: boolean) => void;
  /** Trigger button/content to open the dialog */
  trigger: ReactNode;
  /** Title displayed in the header */
  title?: string;
  /** Main content of the drawer */
  children: ReactNode;
  /** Footer content (e.g., action buttons) */
  footer?: ReactNode;
  /** Maximum height of the drawer (default: 85vh) */
  maxHeight?: string;
  /** Whether to show the drag handle indicator at the top */
  showDragHandle?: boolean;
  /** Custom className for the dialog content */
  className?: string;
  /** Custom className for the content area */
  contentClassName?: string;
  /** Whether to show the close button in header */
  showCloseButton?: boolean;
  /** Custom header content (overrides default header if provided) */
  header?: ReactNode;
  /** When true, prevent closing via outside click or Escape key */
  disableDismiss?: boolean;
}

/**
 * A reusable bottom drawer dialog component for mobile responsive design.
 * Slides up from the bottom of the screen with smooth animations.
 *
 * @example
 * ```tsx
 * <BottomDrawerDialog
 *   open={isOpen}
 *   onOpenChange={setIsOpen}
 *   trigger={<Button>Open Filters</Button>}
 *   title="Filters"
 *   footer={
 *     <>
 *       <Button onClick={handleConfirm}>Apply</Button>
 *       <Button variant="outline" onClick={handleReset}>Reset</Button>
 *     </>
 *   }
 * >
 *   <div>Your content here</div>
 * </BottomDrawerDialog>
 * ```
 */
export const BottomDrawerDialog: React.FC<BottomDrawerDialogProps> = ({
  open,
  onOpenChange,
  trigger,
  title,
  children,
  footer,
  maxHeight = "85vh",
  showDragHandle = true,
  className,
  contentClassName,
  showCloseButton = true,
  header,
  disableDismiss = false,
}) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent
        className={`!fixed !bottom-0 !left-0 !right-0 !top-auto !translate-y-0 !translate-x-0 rounded-t-2xl rounded-b-none w-full max-w-none p-0 flex flex-col border-t border-l border-r border-b-0 overflow-visible data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom ${className || ""}`}
        style={{ maxHeight }}
        hasClose={false}
        onInteractOutside={
          disableDismiss ? (event) => event.preventDefault() : undefined
        }
        onEscapeKeyDown={
          disableDismiss ? (event) => event.preventDefault() : undefined
        }
      >
        <div
          className="flex flex-col h-full overflow-visible"
          style={{ maxHeight }}
        >
          {/* Drag handle indicator */}
          {showDragHandle && (
            <div className="flex justify-center pt-2 pb-1">
              <div className="w-12 h-1.5 bg-muted-foreground/30 rounded-full" />
            </div>
          )}

          {/* Header */}
          {header ? (
            header
          ) : title ? (
            <div className="flex items-center justify-between px-4 pt-2 pb-3 border-b border-border">
              <span className="font-semibold text-text">{title}</span>
              {showCloseButton && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => onOpenChange(false)}
                  className="h-8 w-8"
                >
                  <X className="h-4 w-4" />
                </Button>
              )}
            </div>
          ) : showCloseButton ? (
            <div className="flex items-center justify-end px-4 pt-2 pb-3 border-b border-border">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => onOpenChange(false)}
                className="h-8 w-8"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          ) : null}

          {/* Content */}
          <div className="flex-1 overflow-visible px-4 py-4">
            <div className={`h-full overflow-y-auto ${contentClassName || ""}`}>
              {children}
            </div>
          </div>

          {/* Footer */}
          {footer && (
            <div className="flex gap-2 px-4 pb-4 pt-3 border-t border-border bg-background-second">
              {footer}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default BottomDrawerDialog;
