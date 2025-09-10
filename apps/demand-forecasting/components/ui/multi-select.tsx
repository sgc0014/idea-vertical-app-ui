// src/components/multi-select.tsx

import { cva, type VariantProps } from "class-variance-authority";
import {
  CheckIcon,
  ChevronDown,
  Loader2,
  Plus,
  WandSparkles,
  XIcon,
} from "lucide-react";
import * as React from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { useEffect } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  useInfiniteMultiSelect,
  InfiniteMultiSelectConfig,
  UseInfiniteMultiSelectReturn,
} from "@/hooks/use-infinite-multi-select";
import { Label } from "@/components/ui/label";

/**
 * Variants for the multi-select component to handle different styles.
 * Uses class-variance-authority (cva) to define different styles based on "variant" prop.
 */
const multiSelectVariants = cva("m-1 transition-colors duration-200", {
  variants: {
    variant: {
      default: "bg-gray-100 text-foreground hover:bg-gray-100/80",
      secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/80",
      destructive:
        "bg-destructive text-destructive-foreground hover:bg-destructive/80",
      inverted: "inverted",
    },
  },
  defaultVariants: {
    variant: "default",
  },
});

/**
 * Props for MultiSelect component
 */
interface MultiSelectProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof multiSelectVariants> {
  /**
   * The selection mode of the component.
   * 'single' - Only one option can be selected at a time
   * 'multiple' - Multiple options can be selected
   * Optional, defaults to 'multiple'.
   */
  mode?: "single" | "multiple";

  /**
   * Configuration for the create new option.
   * When provided, adds a create new option at the top of the dropdown.
   */
  createOption?: {
    /** The label to display for the create option */
    label: string;
    /** Callback function when create option is selected */
    onCreate: (inputValue: string) => Promise<void>;
    /** Whether to show the create option only when search value is not in existing options */
    showOnlyForNewValues?: boolean;
  };
  isLoading?: boolean;
  options?: {
    label: string;
    value: string;
    icon?: React.ComponentType<{ className?: string }>;
    imageUrl?: string;
  }[];

  /**
   * Callback function triggered when the selected values change.
   * Receives an array of the new selected values.
   */
  onValueChange: (value: string[]) => void;

  /** The default selected values when the component mounts. */
  defaultValue?: string[];

  /**
   * Placeholder text to be displayed when no values are selected.
   * Optional, defaults to "Select options".
   */
  placeholder?: string;

  /**
   * Animation duration in seconds for the visual effects (e.g., bouncing badges).
   * Optional, defaults to 0 (no animation).
   */
  animation?: number;

  /**
   * Maximum number of items to display. Extra selected items will be summarized.
   * Optional, defaults to 3.
   */
  maxCount?: number;

  /**
   * The modality of the popover. When set to true, interaction with outside elements
   * will be disabled and only popover content will be visible to screen readers.
   * Optional, defaults to false.
   */
  modalPopover?: boolean;

  /**
   *Popover content Side shows in which position the popover content will be displayed relative to the trigger.
   * Optional, defaults to undefined.
   */
  popoverContentSide?: "top" | "right" | "bottom" | "left" | undefined;

  /**
   * If true, renders the multi-select component as a child of another component.
   * Optional, defaults to false.
   */
  asChild?: boolean;

  /**
   * Additional class names to apply custom styles to the multi-select component.
   * Optional, can be used to add custom styles.
   */
  className?: string;

  /**
   * The value of the multi-select component.
   * Optional, defaults to an empty array.
   */
  value?: string[];

  showAvatars?: boolean;
  infiniteConfig?: InfiniteMultiSelectConfig;
  infiniteData?: UseInfiniteMultiSelectReturn;
  selectedOption?: {
    label: string;
    value: string;
    icon?: React.ComponentType<{ className?: string }>;
    imageUrl?: string;
  };
  selectedValues?: {
    label: string;
    value: string;
    icon?: React.ComponentType<{ className?: string }>;
    imageUrl?: string;
  }[];
  hideClearAllIcon?: boolean;
  popoverContainer?: HTMLElement | null;

  /**
   * Optional label text to display above the multi-select component.
   * When provided, renders a floating label above the component.
   */
  label?: string;
}

export const MultiSelect = React.forwardRef<
  HTMLButtonElement,
  MultiSelectProps
>(
  (
    {
      options: optionsProp,
      onValueChange,
      variant,
      defaultValue = [],
      placeholder = "Select options",
      animation = 0,
      modalPopover = false,
      mode = "multiple",
      createOption,
      className,
      value,
      showAvatars = false,
      isLoading = false,
      infiniteConfig,
      infiniteData,
      selectedOption,
      hideClearAllIcon = false,
      popoverContainer,
      popoverContentSide,
      label,
      ...props
    },
    ref
  ) => {
    // Infinite mode
    const infinite = !!infiniteConfig || !!infiniteData;

    // Always call the hook to avoid conditional hook calls
    const infiniteHookResult = useInfiniteMultiSelect(
      infiniteConfig || {
        fetchData: async () => ({ data: [], hasMore: false }),
      }
    );

    const {
      options: infiniteOptions,
      hasMore,
      isLoading: infiniteLoading,
      isLoadingMore,
      searchTerm,
      setSearchTerm,
      loadMore,
    } = infinite
      ? infiniteData ||
        infiniteHookResult || {
          options: [],
          hasMore: false,
          isLoading: false,
          isLoadingMore: false,
          searchTerm: "",
          setSearchTerm: () => {},
          loadMore: async () => {},
        }
      : {
          options: optionsProp || [],
          hasMore: false,
          isLoading: false,
          isLoadingMore: false,
          searchTerm: "",
          setSearchTerm: () => {},
          loadMore: async () => {},
        };
    const options = infinite ? infiniteOptions : optionsProp || [];

    // Validate that options are provided when not using infinite mode
    if (!infinite && !optionsProp) {
      console.warn(
        "MultiSelect: options prop is required when not using infiniteConfig"
      );
    }

    const [selectedValues, setSelectedValues] =
      React.useState<string[]>(defaultValue);
    const [isPopoverOpen, setIsPopoverOpen] = React.useState(false);
    const [isAnimating, setIsAnimating] = React.useState(false);
    const [searchValue, setSearchValue] = React.useState("");

    const selectedValuesProp: {
      label: string;
      value: string;
      icon?: React.ComponentType<{ className?: string }>;
      imageUrl?: string;
    }[] = props.selectedValues ?? [];

    // Infinite scroll handler
    const listRef = React.useRef<HTMLDivElement>(null);
    const handleListScroll = React.useCallback(() => {
      if (!listRef.current || !infinite) return;
      const { scrollTop, scrollHeight, clientHeight } = listRef.current;
      if (
        scrollHeight - scrollTop - clientHeight < 40 &&
        hasMore &&
        !isLoadingMore
      ) {
        loadMore();
      }
    }, [hasMore, isLoadingMore, loadMore, infinite]);

    const handleInputKeyDown = (
      event: React.KeyboardEvent<HTMLInputElement>
    ) => {
      if (event.key === "Enter") {
        setIsPopoverOpen(true);
      } else if (event.key === "Backspace" && !event.currentTarget.value) {
        const newSelectedValues = [...selectedValues];
        newSelectedValues.pop();
        setSelectedValues(newSelectedValues);
        onValueChange(newSelectedValues);
      }
    };

    const toggleOption = (option: string) => {
      let newSelectedValues: string[];
      if (mode === "single") {
        newSelectedValues = selectedValues.includes(option) ? [] : [option];
        setIsPopoverOpen(false);
      } else {
        newSelectedValues = selectedValues.includes(option)
          ? selectedValues.filter((value) => value !== option)
          : [...selectedValues, option];
      }
      setSelectedValues(newSelectedValues);
      onValueChange(newSelectedValues);
    };

    useEffect(() => {
      setSelectedValues(value || []);
    }, [value]);

    const handleClear = () => {
      setSelectedValues([]);
      onValueChange([]);
    };
    function useDisableScrollIntoView() {
      useEffect(() => {
        //popoverContainer is used while rendering multi select in dialog but command item used in multi select is causing scroll into view which result in dialog scrolling so ovveride scroll into view for such case
        if (!popoverContainer) {
          return;
        }
        const original = HTMLElement.prototype.scrollIntoView;

        HTMLElement.prototype.scrollIntoView = function () {
          // prevent auto scroll completely
          // console.log("scrollIntoView prevented", this);
        };

        return () => {
          HTMLElement.prototype.scrollIntoView = original; // restore on cleanup
        };
      }, []);
    }
    useDisableScrollIntoView();
    const handleTogglePopover = () => {
      const newOpenState = !isPopoverOpen;
      setIsPopoverOpen(newOpenState);

      // Load data when opening the dropdown if no options are loaded yet
      if (newOpenState && infinite && options.length === 0 && !isLoading) {
        // Reset search term when opening
        if (setSearchTerm) {
          setSearchTerm("");
        }
        loadMore();
      }
    };

    const id = React.useId();

    const multiSelectContent = (
      <Popover
        open={isPopoverOpen}
        onOpenChange={setIsPopoverOpen}
        modal={modalPopover}
      >
        <PopoverTrigger asChild>
          <Button
            ref={ref}
            {...props}
            onClick={handleTogglePopover}
            className={cn(
              "flex w-full p-2 rounded-md border min-h-10 max-h-32 h-auto items-start justify-between bg-inherit hover:bg-inherit [&_svg]:pointer-events-auto focus:outline-none focus:border-primary focus:border-[1.5px] data-[state=open]:border-primary data-[state=open]:border-[1.5px] relative",
              className
            )}
          >
            {selectedValues.length > 0 ? (
              <div className="flex justify-between items-start w-full">
                <div className="flex-1 pr-10 overflow-y-auto max-h-28 scrollbar-thin scrollbar-thumb-gray-300 hover:scrollbar-thumb-gray-400">
                  {mode === "single" ? (
                    <div className="flex font-normal items-center text-sm  mx-3 text-text">
                      {(() => {
                        // Use selectedOption if provided, otherwise find in options
                        const option =
                          selectedOption ||
                          options.find((o) => o.value === selectedValues[0]);
                        const IconComponent = option?.icon;
                        return (
                          <>
                            {showAvatars ? (
                              <Avatar className="h-5 w-5 mr-2">
                                <AvatarImage src={option?.imageUrl} />
                                <AvatarFallback>
                                  {option?.label.charAt(0)}
                                </AvatarFallback>
                              </Avatar>
                            ) : (
                              IconComponent && (
                                <IconComponent className="h-4 w-4 mr-2 text-muted-foreground" />
                              )
                            )}
                            {option?.label}
                          </>
                        );
                      })()}
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-1">
                      {selectedValues.map((value) => {
                        const option =
                          options.find((o: any) => o.value === value) ||
                          selectedValuesProp.find(
                            (o: any) => o.value === value
                          );
                        const IconComponent = option?.icon;
                        return (
                          <Badge
                            key={value}
                            className={cn(
                              isAnimating
                                ? "animate-bounce"
                                : "rounded-md py-1",
                              multiSelectVariants({ variant }),
                              "!text-gray-700 flex items-center"
                            )}
                            style={{ animationDuration: `${animation}s` }}
                          >
                            {showAvatars ? (
                              <Avatar className="h-4 w-4 mr-2">
                                <AvatarImage src={option?.imageUrl} />
                                <AvatarFallback>
                                  {option?.label?.charAt(0)}
                                </AvatarFallback>
                              </Avatar>
                            ) : (
                              IconComponent && (
                                <IconComponent className="h-4 w-4 mr-2" />
                              )
                            )}
                            {option?.label || value}
                            <XIcon
                              className="ml-2 h-3 w-3 cursor-pointer"
                              onClick={(event) => {
                                event.stopPropagation();
                                toggleOption(value);
                              }}
                            />
                          </Badge>
                        );
                      })}
                    </div>
                  )}
                </div>
                <div className="flex items-center justify-between">
                  {mode === "multiple" && !hideClearAllIcon && (
                    <>
                      <XIcon
                        className="h-4 mx-2 cursor-pointer text-muted-foreground"
                        onClick={(event) => {
                          event.stopPropagation();
                          handleClear();
                        }}
                      />
                      <Separator
                        orientation="vertical"
                        className="flex min-h-6 h-full"
                      />
                    </>
                  )}
                  <ChevronDown className="h-4 mx-2 cursor-pointer text-muted-foreground" />
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between w-full mx-auto">
                <span className="text-sm text-muted-foreground mx-3">
                  {placeholder}
                </span>
                {isLoading ? (
                  <Loader2 className="h-4 w-4 ml-2 animate-spin text-gray-500" />
                ) : (
                  <ChevronDown className="h-4 cursor-pointer text-muted-foreground mx-2" />
                )}
              </div>
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent
          className="w-[var(--radix-popover-trigger-width)] p-0 z-50"
          align="start"
          onEscapeKeyDown={() => setIsPopoverOpen(false)}
          side={popoverContentSide}
          container={popoverContainer}
        >
          <Command shouldFilter={!infinite}>
            <CommandInput
              placeholder="Search or type to create..."
              onKeyDown={handleInputKeyDown}
              value={infinite ? searchTerm : searchValue}
              onValueChange={infinite ? setSearchTerm : setSearchValue}
            />
            <CommandList
              onScroll={handleListScroll}
              style={{ maxHeight: 300, overflowY: "auto" }}
            >
              <CommandEmpty>No results found.</CommandEmpty>
              <CommandGroup>
                {createOption &&
                  (() => {
                    // Check if we should show the create option
                    const shouldShowCreateOption =
                      !createOption.showOnlyForNewValues ||
                      (searchValue.trim() &&
                        !options.some(
                          (option) =>
                            option.label.toLowerCase() ===
                              searchValue.toLowerCase() ||
                            option.value.toLowerCase() ===
                              searchValue.toLowerCase()
                        ) &&
                        !selectedValues.some(
                          (value) =>
                            value.toLowerCase() === searchValue.toLowerCase()
                        ));

                    if (!shouldShowCreateOption) return null;

                    return (
                      <CommandItem
                        key="create-new"
                        onSelect={() => {
                          createOption.onCreate(searchValue.trim()).then(() => {
                            setSearchValue("");
                            setIsPopoverOpen(false);
                          });
                        }}
                        className="cursor-pointer text-text border-b border-gray-200"
                      >
                        <div className="flex items-center gap-2 text-text">
                          <Plus className="h-4 w-4" />
                          <span>{`Create "${searchValue.trim()}"`}</span>
                        </div>
                      </CommandItem>
                    );
                  })()}
                {options.map((option) => {
                  const isSelected = selectedValues.includes(option.value);
                  return (
                    <CommandItem
                      key={option.value}
                      onSelect={() => toggleOption(option.value)}
                      className="cursor-pointer text-text"
                      tabIndex={-1}
                    >
                      {showAvatars ? (
                        <Avatar className="h-5 w-5 mr-2">
                          <AvatarImage src={option?.imageUrl} />
                          <AvatarFallback>
                            {option?.label.charAt(0)}
                          </AvatarFallback>
                        </Avatar>
                      ) : (
                        option.icon && (
                          <option.icon className="mr-2 h-4 w-4 text-muted-foreground" />
                        )
                      )}
                      <span className="text-text">{option.label}</span>
                      <div
                        className={cn(
                          "ml-auto flex h-4 w-4 items-center justify-center rounded-sm",
                          isSelected ? "text-primary" : "opacity-0"
                        )}
                      >
                        <CheckIcon className="h-4 w-4" />
                      </div>
                    </CommandItem>
                  );
                })}
                {infinite && (infiniteLoading || isLoadingMore) && (
                  <div className="flex justify-center py-2">
                    <Loader2 className="h-4 w-4 animate-spin text-gray-500" />
                  </div>
                )}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
        {animation > 0 && selectedValues.length > 0 && (
          <WandSparkles
            className={cn(
              "cursor-pointer my-2 text-foreground bg-background w-3 h-3",
              isAnimating ? "" : "text-muted-foreground"
            )}
            onClick={() => setIsAnimating(!isAnimating)}
          />
        )}
      </Popover>
    );

    // If label is provided, wrap with label container
    if (label) {
      return (
        <div className={cn("relative w-full", className)}>
          <Label
            htmlFor={id}
            className={cn(
              "absolute left-2.5 transition-all duration-150 ease-out pointer-events-none text-sm h-5 font-normal",
              "px-1 !py-0 !m-0 z-50",
              "bg-background-second",
              "-top-2.5",
              props.disabled && "opacity-100",
              "text-gray-500"
            )}
          >
            {label}
          </Label>
          {multiSelectContent}
        </div>
      );
    }

    // Return the multi-select content directly if no label
    return multiSelectContent;
  }
);

MultiSelect.displayName = "MultiSelect";
