"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { useDocumentationPanel } from "../context/documentation-panel-context";
import { DocumentationPanel } from "./documentation-panel";
import { DocumentationPanelToggle } from "./documentation-panel-toggle";
import { Sheet, SheetContent } from "./sheet";
import { useIsMobile } from "../hooks/use-mobile";
import { cn } from "../lib/utils";

export interface ResizableLayoutProps {
  children: React.ReactNode;
  className?: string;
  minMainWidth?: number;
  minPanelWidth?: number;
  maxPanelWidth?: number;
  defaultPanelWidth?: number;
  /** When true, always uses the Sheet (drawer) layout instead of the fixed side panel */
  forceSheet?: boolean;
  documentationData?: {
    data?: unknown;
    isLoading?: boolean;
    error?: Error | null;
  };
}

const DEFAULT_PANEL_WIDTH = 400;
const MIN_PANEL_WIDTH = 300;
const MAX_PANEL_WIDTH = 800;
const MIN_MAIN_WIDTH = 400;

export const ResizableLayout = ({
  children,
  className,
  minMainWidth = MIN_MAIN_WIDTH,
  minPanelWidth = MIN_PANEL_WIDTH,
  maxPanelWidth = MAX_PANEL_WIDTH,
  defaultPanelWidth = DEFAULT_PANEL_WIDTH,
  forceSheet = false,
  documentationData,
}: ResizableLayoutProps) => {
  const { isOpen, isEnabled, closePanel } = useDocumentationPanel();
  const isMobileDetected = useIsMobile({ customBreakpoint: 1024 });
  const isMobile = isMobileDetected || forceSheet;
  const [panelWidth, setPanelWidth] = useState(defaultPanelWidth);
  const [isResizing, setIsResizing] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const resizeStartX = useRef<number>(0);
  const resizeStartWidth = useRef<number>(0);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const stored = localStorage.getItem("documentation_panel_width");
    if (!stored) return;
    const parsed = parseInt(stored, 10);
    if (Number.isFinite(parsed)) {
      setPanelWidth(parsed);
    }
  }, [defaultPanelWidth]);

  // Persist panel width to localStorage
  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem("documentation_panel_width", String(panelWidth));
    }
  }, [panelWidth]);

  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      if (!isOpen || !isEnabled) return;
      e.preventDefault();
      setIsResizing(true);
      resizeStartX.current = e.clientX;
      resizeStartWidth.current = panelWidth;
      document.body.style.cursor = "col-resize";
      document.body.style.userSelect = "none";
    },
    [isOpen, isEnabled, panelWidth]
  );

  const handleMouseMove = useCallback(
    (e: MouseEvent) => {
      if (!isResizing || !isOpen || !isEnabled) return;

      const container = containerRef.current;
      if (!container) return;

      const containerWidth = container.offsetWidth;
      const deltaX = resizeStartX.current - e.clientX; // Inverted for right-side panel
      const newWidth = Math.max(
        minPanelWidth,
        Math.min(maxPanelWidth, resizeStartWidth.current + deltaX)
      );

      // Ensure main content has minimum width
      const mainWidth = containerWidth - newWidth;
      if (mainWidth >= minMainWidth) {
        setPanelWidth(newWidth);
      }
    },
    [isResizing, isOpen, isEnabled, minPanelWidth, maxPanelWidth, minMainWidth]
  );

  const handleMouseUp = useCallback(() => {
    if (isResizing) {
      setIsResizing(false);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    }
  }, [isResizing]);

  useEffect(() => {
    if (isResizing) {
      document.addEventListener("mousemove", handleMouseMove);
      document.addEventListener("mouseup", handleMouseUp);
      return () => {
        document.removeEventListener("mousemove", handleMouseMove);
        document.removeEventListener("mouseup", handleMouseUp);
      };
    }
  }, [isResizing, handleMouseMove, handleMouseUp]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
  }, []);

  const showPanel = isEnabled && isOpen;

  return (
    <>
      {/* Toggle Button - Fixed position on right side */}
      <DocumentationPanelToggle />

      <div
        ref={containerRef}
        className={cn("flex h-full w-full relative", className)}
      >
        {/* Main Content */}
        <div
          className={cn(
            "flex-1 overflow-auto transition-all duration-200",
            showPanel && !isMobile && "pr-0"
          )}
          style={{
            width: "100%",
            paddingRight: showPanel && !isMobile ? `${panelWidth}px` : "0",
          }}
        >
          {children}
        </div>

        {/* Desktop: Resize Handle */}
        {showPanel && !isMobile && (
          <div
            className={cn(
              "w-1 bg-border hover:bg-primary/50 cursor-col-resize transition-colors relative z-10 flex-shrink-0",
              isResizing && "bg-primary"
            )}
            onMouseDown={handleMouseDown}
            style={{
              minWidth: "4px",
            }}
          >
            <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-4" />
          </div>
        )}

        {/* Desktop: Documentation Panel - Fixed position aligned with header */}
        {showPanel && !isMobile && (
          <div
            className="fixed right-0 top-0 bottom-0 flex-shrink-0 bg-background border-l border-border"
            style={{
              width: `${panelWidth}px`,
              zIndex: 40,
              top: 0,
            }}
          >
            <DocumentationPanel
              data={documentationData?.data}
              isLoading={documentationData?.isLoading}
              error={documentationData?.error}
            />
          </div>
        )}

        {/* Mobile: Documentation Panel - Sheet */}
        {isMobile && isEnabled && (
          <Sheet
            open={showPanel}
            onOpenChange={(open) => !open && closePanel()}
          >
            <SheetContent
              side="right"
              className="w-full sm:w-[90vw] sm:max-w-md p-0"
              showCloseButton={false}
            >
              <DocumentationPanel
                data={documentationData?.data}
                isLoading={documentationData?.isLoading}
                error={documentationData?.error}
              />
            </SheetContent>
          </Sheet>
        )}
      </div>
    </>
  );
};
