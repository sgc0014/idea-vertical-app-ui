import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useDemandSources } from "@/hooks/data-fetching/useDemandSources";
import { Database, ChevronDown, Check } from "lucide-react";
import { useMemo, useState } from "react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";

interface DemandSourceSelectorProps {
  selectedSourceId: string;
  onSourceChange: (sourceId: string) => void;
  label?: string;
  className?: string;
  disabled?: boolean;
}

export default function DemandSourceSelector({
  selectedSourceId,
  onSourceChange,
  label = "Demand Source",
  className,
  disabled = false,
}: DemandSourceSelectorProps) {
  const [open, setOpen] = useState(false);
  const { data: demandSourcesResponse, isLoading: isLoadingDemandSources } =
    useDemandSources();

  // Extract demand sources from response - handle both array and single object
  const demandSources = useMemo(() => {
    if (!demandSourcesResponse?.data) return [];
    const data = demandSourcesResponse.data;
    return Array.isArray(data) ? data : [data];
  }, [demandSourcesResponse]);

  // Get selected source name
  const selectedSource = demandSources.find(
    (source) => source.id === selectedSourceId,
  );

  return (
    <div className={cn("space-y-2", className)}>
      <div className="flex whitespace-nowrap items-center mr-2 gap-2 text-sm font-medium text-gray-700 dark:text-gray-300">
        <Database className="h-4 w-4 text-gray-500 dark:text-gray-400" />
        {label}:
      </div>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className="w-full justify-between h-9 border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700/50"
            disabled={isLoadingDemandSources || disabled}
          >
            <span className="truncate">
              {isLoadingDemandSources
                ? "Loading..."
                : selectedSource
                  ? selectedSource.name
                  : demandSources.length === 0
                    ? "No sources"
                    : "Select source..."}
            </span>
            <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[200px] p-0" align="end">
          <Command>
            <CommandInput placeholder="Search sources..." />
            <CommandList>
              <CommandEmpty>
                {demandSources.length === 0
                  ? "No demand sources available"
                  : "No sources found."}
              </CommandEmpty>
              <CommandGroup>
                {demandSources
                  .filter((source) => source.id && source.id.trim() !== "")
                  .map((source) => (
                    <CommandItem
                      key={source.id}
                      value={source.name}
                      onSelect={() => {
                        onSourceChange(source.id);
                        setOpen(false);
                      }}
                    >
                      <Check
                        className={cn(
                          "mr-2 h-4 w-4",
                          selectedSourceId === source.id
                            ? "opacity-100"
                            : "opacity-0",
                        )}
                      />
                      {source.name}
                    </CommandItem>
                  ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </div>
  );
}
