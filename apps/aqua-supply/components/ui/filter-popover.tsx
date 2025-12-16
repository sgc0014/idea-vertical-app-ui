import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { BottomDrawerDialog } from "@workspace/ui/components/bottom-drawer-dialog";
import { cn } from "@/lib/utils";
import { ChevronDown, ChevronUp, Filter, X } from "lucide-react";
import { useState, useEffect } from "react";

interface FilterSection {
  title: string;
  options: { label: string; value: string }[];
  selectedOptions: string[];
  onSelectionChange: (selected: string[]) => void;
  custom?: React.ReactNode;
}

interface FilterPopoverProps {
  sections: FilterSection[];
  onApply: () => void;
  onClear: () => void;
  filterCount?: number;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  hasChanges?: boolean;
}

export function FilterPopover({
  sections,
  onApply,
  onClear,
  filterCount,
  open,
  onOpenChange,
  hasChanges,
}: FilterPopoverProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [expandedSections, setExpandedSections] = useState<
    Record<string, boolean>
  >(
    sections.reduce(
      (acc, section, index) => ({ ...acc, [section.title]: index === 0 }),
      {}
    )
  );
  const [initialSelections, setInitialSelections] = useState<
    Record<string, string[]>
  >({});

  // Mobile detection
  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };

    handleResize();
    window.addEventListener("resize", handleResize);

    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    if (isOpen) {
      const currentSelections = sections.reduce(
        (acc, section) => {
          acc[section.title] = [...section.selectedOptions];
          return acc;
        },
        {} as Record<string, string[]>
      );
      setInitialSelections(currentSelections);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const internalHasChanges = () => {
    let changed = false;
    sections.forEach((section) => {
      const initial = initialSelections[section.title] || [];
      const current = section.selectedOptions;

      if (initial.length !== current.length) {
        changed = true;
        return;
      }

      const hasNewItems = current.some((item) => !initial.includes(item));
      const hasRemovedItems = initial.some((item) => !current.includes(item));

      if (hasNewItems || hasRemovedItems) {
        changed = true;
      }
    });
    return changed;
  };

  const toggleSection = (title: string) => {
    setExpandedSections((prev) => ({ ...prev, [title]: !prev[title] }));
  };

  const totalSelectedFilters =
    typeof filterCount === "number"
      ? filterCount
      : sections.reduce(
          (total, section) => total + section.selectedOptions.length,
          0
        );

  const currentOpen = open ?? isOpen;
  const handleOpenChange = onOpenChange ?? setIsOpen;

  const handleClear = () => {
    onClear();
    handleOpenChange(false);
  };

  const handleApply = () => {
    onApply();
    handleOpenChange(false);
  };

  // Render filter sections content (reusable for both Popover and BottomDrawerDialog)
  const renderFilterSections = () => (
    <div className="space-y-0 p-2">
      {totalSelectedFilters > 0 && (
        <Button
          variant="ghost"
          size="sm"
          onClick={handleClear}
          className="px-2 h-8 underline hover:bg-transparent hover:text-primary text-text w-full justify-start"
        >
          Clear all
        </Button>
      )}
      {sections.map((section, index) => (
        <div
          key={section.title}
          className={cn("space-y-2", index !== 0 && "border-t pt-2")}
        >
          <div
            className="flex cursor-pointer items-center justify-between px-2 py-1 text-sm font-medium"
            onClick={() => toggleSection(section.title)}
          >
            <span>
              {section.title}
              {section.selectedOptions.length > 0 &&
                ` (${section.selectedOptions.length})`}
            </span>
            {expandedSections[section.title] ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </div>
          {expandedSections[section.title] && (
            <div
              className="space-y-1 overflow-y-auto px-2"
              style={{ maxHeight: "200px" }}
            >
              {section.custom
                ? section.custom
                : section.options.map((option) => (
                    <label
                      key={option.value}
                      className="flex cursor-pointer items-center space-x-2 rounded-sm py-1.5 text-sm"
                    >
                      <Checkbox
                        checked={section.selectedOptions.includes(option.value)}
                        onCheckedChange={(checked) => {
                          const newSelected = checked
                            ? [...section.selectedOptions, option.value]
                            : section.selectedOptions.filter(
                                (o) => o !== option.value
                              );
                          section.onSelectionChange(newSelected);
                        }}
                      />
                      <span>{option.label}</span>
                    </label>
                  ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );

  // Trigger button (reusable for both Popover and BottomDrawerDialog)
  const triggerButton = (
    <Button
      variant="outline"
      size="sm"
      className={cn(
        "h-10 p-4 border bg-background-second transition-all duration-200 relative",
        currentOpen && !isMobile
          ? "w-[220px] rounded-lg border-primary justify-start"
          : "w-fit justify-center"
      )}
    >
      <div
        className={`flex ${currentOpen && !isMobile ? "items-start" : "items-center"}`}
      >
        {!currentOpen && <Filter className="mr-2 h-3 w-3" />}
        <span>
          Filters {totalSelectedFilters > 0 && `(${totalSelectedFilters})`}
        </span>
      </div>
      {currentOpen && !isMobile && (
        <Button
          variant="ghost"
          size="sm"
          className="h-6 w-6 p-0 absolute right-1 hover:bg-transparent"
          onClick={(e) => {
            e.stopPropagation();
            handleOpenChange(false);
          }}
        >
          <X className="h-3 w-3" />
        </Button>
      )}
    </Button>
  );

  // Mobile: Use BottomDrawerDialog
  if (isMobile) {
    return (
      <BottomDrawerDialog
        open={currentOpen}
        onOpenChange={handleOpenChange}
        trigger={triggerButton}
        title="Filters"
        disableDismiss
        footer={
          <Button
            size="sm"
            className="h-8 w-full"
            onClick={handleApply}
            disabled={
              hasChanges === undefined ? !internalHasChanges() : !hasChanges
            }
          >
            Apply
          </Button>
        }
        contentClassName="p-0"
      >
        {renderFilterSections()}
      </BottomDrawerDialog>
    );
  }

  // Tablet/Desktop: Use Popover
  return (
    <Popover open={currentOpen} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>{triggerButton}</PopoverTrigger>
      <PopoverContent className="w-[220px] p-0" align="start">
        {renderFilterSections()}
        <div className="border-t p-2">
          <Button
            size="sm"
            className="h-8 w-full"
            onClick={handleApply}
            disabled={
              hasChanges === undefined ? !internalHasChanges() : !hasChanges
            }
          >
            Apply
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
