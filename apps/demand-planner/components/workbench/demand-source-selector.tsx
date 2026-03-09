import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  useDemandSourcesInfinite,
  useGetDemandSource,
} from "@/hooks/data-fetching/useDemandSources";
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
import Loader from "@workspace/ui/components/loader";
import { InfoIcon } from "@workspace/ui/components/dashboard/info-icon";

interface DemandSourceSelectorProps {
  selectedSourceId: string;
  onSourceChange: (sourceId: string) => void;
  label?: string;
  className?: string;
  disabled?: boolean;
  infoTag?: string;
}

export default function DemandSourceSelector({
  selectedSourceId,
  onSourceChange,
  label = "Demand Source",
  className,
  disabled = false,
  infoTag,
}: DemandSourceSelectorProps) {
  const [open, setOpen] = useState(false);

  const {
    data,
    isLoading: isLoadingDemandSources,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useDemandSourcesInfinite({
    enabled: open,
    pageSize: 10,
  });

  const demandSources = useMemo(() => {
    if (!data?.pages) return [];
    return data.pages.flatMap((p) => p.data.builders ?? []);
  }, [data?.pages]);

  const selectedSourceFromList = demandSources.find(
    (source) => source.id === selectedSourceId,
  );
  const { data: selectedSourceResponse } = useGetDemandSource(
    selectedSourceId && !selectedSourceFromList ? selectedSourceId : null,
  );
  const selectedSource =
    selectedSourceFromList ?? selectedSourceResponse?.data ?? null;

  const handleListScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    const nearBottom =
      el.scrollHeight - el.scrollTop - el.clientHeight < 80;
    if (nearBottom && hasNextPage && !isFetchingNextPage) {
      fetchNextPage();
    }
  };

  return (
    <div className={cn("space-y-2", className)}>
      <div className="flex whitespace-nowrap items-center mr-2 gap-2 text-sm font-medium text-gray-700 dark:text-gray-300">
        <Database className="h-4 w-4 text-gray-500 dark:text-gray-400" />
        {label}:
        <InfoIcon infoTag={infoTag} size={12} />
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
                  ? selectedSource.display_name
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
            <CommandList
              className="max-h-[300px] overflow-y-auto"
              onScroll={handleListScroll}
            >
              <CommandEmpty className="flex items-center justify-center gap-2 py-2 text-sm text-gray-500">
                {isLoadingDemandSources
                  ? <Loader size={14} />
                  : demandSources.length === 0
                    ? "No demand sources available"
                    : "No sources found."}
              </CommandEmpty>
              <CommandGroup>
                {demandSources
                  .filter((source) => source.id && source.id.trim() !== "")
                  .map((source) => (
                    <CommandItem
                      key={source.id}
                      value={source.display_name}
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
                      {source.display_name}
                    </CommandItem>
                  ))}
              </CommandGroup>
              {isFetchingNextPage && (
                <div className="flex items-center justify-center gap-2 py-2 text-sm text-gray-500">
                  <Loader size={14} />
                </div>
              )}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </div>
  );
}
