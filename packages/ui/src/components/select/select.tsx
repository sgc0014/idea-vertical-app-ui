import * as SelectPrimitive from "@radix-ui/react-select";
import { Check, ChevronDown, ChevronUp, Loader2 } from "lucide-react";
import * as React from "react";

import { cn } from "../../lib/utils";
import { Label } from "../label";

// Keep the original Select for backward compatibility
const Select = SelectPrimitive.Root;

// Create a wrapper component for infinite functionality
interface InfiniteSelectProps
  extends React.ComponentPropsWithoutRef<typeof SelectPrimitive.Root> {
  infiniteData?: any;
  selectedOption?: {
    label: string;
    value: string;
    icon?: React.ComponentType<{ className?: string }>;
  };
}

const InfiniteSelect = React.forwardRef<
  React.ComponentRef<typeof SelectPrimitive.Root>,
  InfiniteSelectProps
>(({ infiniteData, onOpenChange, ...props }) => {
  const infinite = !!infiniteData;

  // Handle open change to load data when dropdown opens
  const handleOpenChange = React.useCallback(
    (open: boolean) => {
      if (open && infinite && infiniteData) {
        // Reset search term when opening
        if (infiniteData.setSearchTerm) {
          infiniteData.setSearchTerm("");
        }
        // Only load if no data is loaded yet and not currently loading
        if (infiniteData.options.length === 0 && !infiniteData.isLoading) {
          infiniteData.refresh();
        }
      }
      onOpenChange?.(open);
    },
    [infinite, infiniteData, onOpenChange]
  );

  return <SelectPrimitive.Root onOpenChange={handleOpenChange} {...props} />;
});

InfiniteSelect.displayName = "InfiniteSelect";

const SelectGroup = SelectPrimitive.Group;

interface SelectValueProps
  extends React.ComponentPropsWithoutRef<typeof SelectPrimitive.Value> {
  selectedOption?: {
    label: string;
    value: string;
    icon?: React.ComponentType<{ className?: string }>;
  };
}

const SelectValue = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.Value>,
  SelectValueProps
>(({ selectedOption, children, ...props }, ref) => {
  if (selectedOption) {
    const IconComponent = selectedOption.icon;
    return (
      <SelectPrimitive.Value ref={ref} {...props}>
        {IconComponent && (
          <IconComponent className="mr-2 h-4 w-4 text-muted-foreground" />
        )}
        {selectedOption.label}
      </SelectPrimitive.Value>
    );
  }
  return (
    <SelectPrimitive.Value ref={ref} {...props}>
      {children}
    </SelectPrimitive.Value>
  );
});

SelectValue.displayName = SelectPrimitive.Value.displayName;

interface SelectTriggerProps
  extends React.ComponentPropsWithoutRef<typeof SelectPrimitive.Trigger> {
  icon?: React.ComponentType<{ className?: string }>;
  iconClassName?: string;
}

const SelectTrigger = React.forwardRef<
  React.ComponentRef<typeof SelectPrimitive.Trigger>,
  SelectTriggerProps
>(
  (
    { className, children, icon: IconComponent, iconClassName, ...props },
    ref
  ) => (
    <SelectPrimitive.Trigger
      ref={ref}
      className={cn(
        "flex h-10 w-full items-center justify-between rounded-md border border-graySecondary bg-background-second px-3 py-2 text-sm " +
          "ring-offset-background focus:outline-none data-[state=open]:border-primary data-[state=open]:border-[1.5px]" +
          " disabled:cursor-not-allowed disabled:opacity-50 [&>span]:line-clamp-1 text-text",
        "data-[placeholder]:text-gray-400",
        className
      )}
      {...props}
    >
      {children}
      <SelectPrimitive.Icon asChild>
        {IconComponent ? (
          <IconComponent
            className={cn("h-5 w-5 text-gray-900", iconClassName)}
          />
        ) : (
          <ChevronDown className={cn("h-5 w-5 text-gray-900", iconClassName)} />
        )}
      </SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
  )
);
SelectTrigger.displayName = SelectPrimitive.Trigger.displayName;

const SelectScrollUpButton = React.forwardRef<
  React.ComponentRef<typeof SelectPrimitive.ScrollUpButton>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.ScrollUpButton>
>(({ className, ...props }, ref) => (
  <SelectPrimitive.ScrollUpButton
    ref={ref}
    className={cn(
      "flex cursor-default items-center justify-center py-1 bg-background-second",
      className
    )}
    {...props}
  >
    <ChevronUp className="h-4 w-4" />
  </SelectPrimitive.ScrollUpButton>
));
SelectScrollUpButton.displayName = SelectPrimitive.ScrollUpButton.displayName;

const SelectScrollDownButton = React.forwardRef<
  React.ComponentRef<typeof SelectPrimitive.ScrollDownButton>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.ScrollDownButton>
>(({ className, ...props }, ref) => (
  <SelectPrimitive.ScrollDownButton
    ref={ref}
    className={cn(
      "flex cursor-default items-center justify-center py-1 bg-background-second",
      className
    )}
    {...props}
  >
    <ChevronDown className="h-4 w-4" />
  </SelectPrimitive.ScrollDownButton>
));
SelectScrollDownButton.displayName =
  SelectPrimitive.ScrollDownButton.displayName;

interface SelectContentProps
  extends React.ComponentPropsWithoutRef<typeof SelectPrimitive.Content> {
  infiniteData?: any;
  selectedOption?: {
    label: string;
    value: string;
    icon?: React.ComponentType<{ className?: string }>;
  };
}

const SelectContent = React.forwardRef<
  React.ComponentRef<typeof SelectPrimitive.Content>,
  SelectContentProps
>(
  (
    { className, children, position = "popper", infiniteData, ...props },
    ref
  ) => {
    const contentRef = React.useRef<HTMLDivElement>(null);
    const infinite = !!infiniteData;

    // Test scroll functionality
    React.useEffect(() => {
      if (infinite && infiniteData && contentRef.current) {
        // Viewport is ready for infinite scrolling
      }
    }, [infinite, infiniteData]);

    // Infinite scroll handler
    const handleContentScroll = React.useCallback(
      (event: React.UIEvent<HTMLDivElement>) => {
        if (!infinite || !infiniteData) return;

        const target = event.currentTarget;
        const { scrollTop, scrollHeight, clientHeight } = target;
        const distanceFromBottom = scrollHeight - scrollTop - clientHeight;

        // Check if we're near the bottom (within 100px for better detection)
        if (
          distanceFromBottom < 100 &&
          infiniteData.hasMore &&
          !infiniteData.isLoadingMore
        ) {
          infiniteData.loadMore();
        }
      },
      [infinite, infiniteData]
    );

    return (
      <SelectPrimitive.Portal>
        <SelectPrimitive.Content
          ref={ref}
          className={cn(
            "relative p-1 bg-background-second z-50 max-h-72 min-w-[8rem] overflow-hidden rounded-md border text-text border-gray-300 shadow-[0_2px_3px_rgba(0,0,0,0.35)] " +
              "data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 " +
              "data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 " +
              "data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2",
            position === "popper" &&
              "data-[side=bottom]:translate-y-1 data-[side=left]:-translate-x-1 data-[side=right]:translate-x-1 data-[side=top]:-translate-y-1",
            className
          )}
          position={position}
          {...props}
        >
          <SelectScrollUpButton />
          <SelectPrimitive.Viewport
            ref={contentRef}
            onScroll={handleContentScroll}
            className={cn(
              "bg-background-second max-h-64 overflow-y-auto",
              position === "popper" &&
                "w-full min-w-[var(--radix-select-trigger-width)]"
            )}
            style={{ maxHeight: "256px" }}
          >
            {children}
            {infinite && infiniteData?.isLoadingMore && (
              <div className="flex justify-center py-2">
                <Loader2 className="h-4 w-4 animate-spin text-gray-500" />
              </div>
            )}
          </SelectPrimitive.Viewport>
          <SelectScrollDownButton />
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    );
  }
);
SelectContent.displayName = SelectPrimitive.Content.displayName;

const SelectLabel = React.forwardRef<
  React.ComponentRef<typeof SelectPrimitive.Label>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Label>
>(({ className, ...props }, ref) => (
  <SelectPrimitive.Label
    ref={ref}
    className={cn("py-1.5 pl-8 pr-2 text-sm font-semibold", className)}
    {...props}
  />
));
SelectLabel.displayName = SelectPrimitive.Label.displayName;

interface SelectItemProps
  extends React.ComponentPropsWithoutRef<typeof SelectPrimitive.Item> {
  icon?: React.ComponentType<{ className?: string }>;
  iconClassName?: string;
}

const SelectItem = React.forwardRef<
  React.ComponentRef<typeof SelectPrimitive.Item>,
  SelectItemProps
>(({ className, children, icon: IconComponent, iconClassName, ...props }, ref) => (
  <SelectPrimitive.Item
    ref={ref}
    className={cn(
      "relative flex w-full cursor-default select-none items-center rounded-sm py-1.5 px-2 my-1 " +
        "text-sm outline-none focus:bg-gray-100 dark:focus:bg-gray-50 focus:cursor-pointer focus:text-accent-foreground" +
        " data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
      className
    )}
    {...props}
  >
    {IconComponent && (
      <IconComponent className={cn("mr-2 h-4 w-4 text-muted-foreground", iconClassName)} />
    )}
    <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
    <span className="absolute right-2 flex h-3.5 w-3.5 items-center justify-center">
      <SelectPrimitive.ItemIndicator>
        <Check className="h-4 w-4 text-primary" />
      </SelectPrimitive.ItemIndicator>
    </span>
  </SelectPrimitive.Item>
));
SelectItem.displayName = SelectPrimitive.Item.displayName;

const SelectSeparator = React.forwardRef<
  React.ComponentRef<typeof SelectPrimitive.Separator>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Separator>
>(({ className, ...props }, ref) => (
  <SelectPrimitive.Separator
    ref={ref}
    className={cn("-mx-1 my-1 h-px bg-muted", className)}
    {...props}
  />
));
SelectSeparator.displayName = SelectPrimitive.Separator.displayName;

export {
  Select,
  InfiniteSelect,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectScrollDownButton,
  SelectScrollUpButton,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
  SelectWithLabel,
};

interface SelectWithLabelProps
  extends React.ComponentPropsWithoutRef<typeof SelectPrimitive.Root> {
  label: string;
  className?: string;
  infiniteData?: any;
  selectedOption?: {
    label: string;
    value: string;
    icon?: React.ComponentType<{ className?: string }>;
  };
}

const SelectWithLabel = ({
  className,
  label,
  value,
  onValueChange,
  children,
  infiniteData,
  selectedOption,
  ...props
}: SelectWithLabelProps) => {
  const id = React.useId();

  return (
    <div className={cn("relative w-full", className)}>
      <Label
        htmlFor={id}
        className={cn(
          "absolute left-2.5 transition-all duration-150 ease-out pointer-events-none text-sm h-5 font-normal",
          "px-1 !py-0 !m-0 z-50",
          "bg-background-second ",
          "-top-2.5",
          props.disabled && "opacity-100",
          "text-gray-500 "
        )}
      >
        {label}
      </Label>
      {infiniteData ? (
        <InfiniteSelect
          value={value}
          onValueChange={onValueChange}
          infiniteData={infiniteData}
          selectedOption={selectedOption}
          {...props}
        >
          {children}
        </InfiniteSelect>
      ) : (
        <SelectPrimitive.Root
          value={value}
          onValueChange={onValueChange}
          {...props}
        >
          {children}
        </SelectPrimitive.Root>
      )}
    </div>
  );
};
SelectWithLabel.displayName = "SelectWithLabel";
