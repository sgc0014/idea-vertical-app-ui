"use client";

import React from "react";
import { Info } from "lucide-react";
import { cn } from "@/lib/utils";
import { useDocumentationPanel } from "@workspace/ui/context/documentation-panel-context";

export interface InfoIconProps {
  infoTag?: string;
  className?: string;
  size?: number;
  onClick?: (e: React.MouseEvent) => void;
}

/**
 * Common info icon component for dashboard widgets
 * Displays an info icon that opens the documentation panel and scrolls to the relevant section
 */
export const InfoIcon: React.FC<InfoIconProps> = ({
  infoTag,
  className,
  size = 16,
  onClick,
}) => {
  const { scrollToSection } = useDocumentationPanel();

  if (!infoTag) {
    return null;
  }

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent triggering parent click handlers
    if (onClick) {
      onClick(e);
    }
    scrollToSection(infoTag);
  };

  return (
    <button
      onClick={handleClick}
      className={cn(
        "flex-shrink-0 text-muted-foreground hover:text-primary transition-colors",
        "focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 rounded",
        className
      )}
      aria-label="View documentation"
      title="View documentation"
      type="button"
    >
      <Info style={{ width: size, height: size }} />
    </button>
  );
};

