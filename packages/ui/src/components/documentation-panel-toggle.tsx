"use client";

import React from "react";
import { Button } from "./button";
import { useDocumentationPanel } from "../context/documentation-panel-context";
import { BookOpen, ChevronRight } from "lucide-react";
import { cn } from "../lib/utils";

export interface DocumentationPanelToggleProps {
  className?: string;
}

/**
 * Toggle button for the documentation panel
 * Appears on the right side of the screen when panel is enabled
 * Adjusts position when panel is open to avoid overlap
 */
export const DocumentationPanelToggle = ({
  className,
}: DocumentationPanelToggleProps) => {
  const { isEnabled, isOpen, togglePanel } = useDocumentationPanel();

  // Don't render if panel is not enabled
  if (!isEnabled) {
    return null;
  }

  return (
    <div
      className={cn(
        "fixed top-1/2 -translate-y-1/2 z-50 transition-all duration-200",
        isOpen ? "right-[420px]" : "right-4",
        className
      )}
    >
      <Button
        variant="outline"
        size="icon"
        onClick={togglePanel}
        className={cn(
          "h-10 w-10 rounded-full shadow-lg",
          "bg-background hover:bg-background-hover",
          "border-2 transition-all",
          isOpen 
            ? "border-primary bg-primary/5 hover:bg-primary/10" 
            : "border-border hover:border-primary/50"
        )}
        aria-label={isOpen ? "Close documentation panel" : "Open documentation panel"}
        title={isOpen ? "Close documentation" : "Open documentation"}
      >
        {isOpen ? (
          <ChevronRight className="h-5 w-5 text-primary" />
        ) : (
          <BookOpen className="h-5 w-5" />
        )}
      </Button>
    </div>
  );
};

