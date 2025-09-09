import React, { useState, useRef, useEffect } from "react";
import { cn } from "@/lib/utils";
import { ChevronDown, ChevronRight } from "lucide-react";

/**
 * ExpandableCell Component
 *
 * A component that handles text overflow in data table cells by providing
 * expand/collapse functionality. When text exceeds the specified maxLength
 * or overflows the container, an expand button is shown.
 *
 * @example
 * // In DataTable column configuration:
 * {
 *   key: "customer_po",
 *   title: "Customer PO",
 *   type: "text",
 *   expandable: true,
 *   maxLength: 20,
 *   expandButtonSize: "sm"
 * }
 */

interface ExpandableCellProps {
  value: string | number;
  maxLength?: number;
  className?: string;
  showExpandButton?: boolean;
  expandButtonSize?: "sm" | "md" | "lg";
  onExpand?: (isExpanded: boolean) => void;
}

export const ExpandableCell: React.FC<ExpandableCellProps> = ({
  value,
  maxLength = 50,
  className = "",
  showExpandButton = true,
  expandButtonSize = "sm",
  onExpand,
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isOverflowing, setIsOverflowing] = useState(false);
  const textRef = useRef<HTMLSpanElement>(null);

  const stringValue = String(value || "");

  useEffect(() => {
    const checkOverflow = () => {
      if (textRef.current) {
        const element = textRef.current;
        setIsOverflowing(element.scrollWidth > element.clientWidth);
      }
    };

    checkOverflow();
    window.addEventListener("resize", checkOverflow);
    return () => window.removeEventListener("resize", checkOverflow);
  }, [stringValue]);

  const shouldShowExpandButton =
    showExpandButton && (isOverflowing || stringValue.length > maxLength);

  const getButtonSizeClasses = () => {
    switch (expandButtonSize) {
      case "sm":
        return "h-4 w-4";
      case "md":
        return "h-5 w-5";
      case "lg":
        return "h-6 w-6";
      default:
        return "h-4 w-4";
    }
  };

  const handleToggle = () => {
    const newExpanded = !isExpanded;
    setIsExpanded(newExpanded);
    onExpand?.(newExpanded);
  };

  const getDisplayText = () => {
    if (isExpanded || !shouldShowExpandButton) {
      return stringValue;
    }
    return stringValue.length > maxLength
      ? `${stringValue.substring(0, maxLength)}...`
      : stringValue;
  };

  return (
    <div className={cn("flex items-center gap-1 w-full", className)}>
      <span
        ref={textRef}
        className={cn(
          "text-sm text-text flex-1 min-w-0",
          isExpanded ? "whitespace-normal" : "truncate"
        )}
        style={{
          wordBreak: isExpanded ? "break-word" : "normal",
        }}
      >
        {getDisplayText()}
      </span>

      {shouldShowExpandButton && (
        <button
          onClick={handleToggle}
          className={cn(
            "flex-shrink-0 p-0.5 rounded hover:bg-gray-100 transition-colors",
            "focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-1"
          )}
          title={isExpanded ? "Collapse" : "Expand"}
          aria-label={isExpanded ? "Collapse text" : "Expand text"}
        >
          {isExpanded ? (
            <ChevronDown
              className={cn("text-gray-500", getButtonSizeClasses())}
            />
          ) : (
            <ChevronRight
              className={cn("text-gray-500", getButtonSizeClasses())}
            />
          )}
        </button>
      )}
    </div>
  );
};

export default ExpandableCell;
