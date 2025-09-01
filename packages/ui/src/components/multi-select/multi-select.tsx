import * as React from "react";
import { X, Check, ChevronsUpDown } from "lucide-react";
import { Badge } from "../badge";
import { Button } from "../button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
} from "../command";
import { Popover, PopoverContent, PopoverTrigger } from "../popover";
import { cn } from "../../lib/utils";

export interface Option {
  value: string;
  label: string;
}

export interface MultiSelectProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  options: Option[];
  value: string[];
  onValueChange: (values: string[]) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  emptySelectionMessage?: string;
}

export const MultiSelect = React.forwardRef<
  HTMLButtonElement,
  MultiSelectProps
>(
  (
    {
      options,
      value,
      onValueChange,
      placeholder = "Select options",
      className,
      searchPlaceholder = "Search...",
      emptySelectionMessage = "No options found.",
      ...props
    },
    ref
  ) => {
    const [open, setOpen] = React.useState(false);

    const handleUnselect = (optionValue: string) => {
      onValueChange(value.filter((item) => item !== optionValue));
    };

    const handleSelect = (optionValue: string) => {
      if (value.includes(optionValue)) {
        onValueChange(value.filter((item) => item !== optionValue));
      } else {
        onValueChange([...value, optionValue]);
      }
    };

    return (
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            ref={ref}
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className={cn(
              "w-full justify-between min-h-[2.5rem] h-auto",
              className
            )}
            {...props}
          >
            <div className="flex gap-1 flex-wrap max-h-24 overflow-y-auto">
              {value.length === 0 && (
                <span className="text-muted-foreground">{placeholder}</span>
              )}
              {value.map((optionValue) => (
                <Badge
                  key={optionValue}
                  variant="secondary"
                  className="mr-1 mb-1 font-normal"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleUnselect(optionValue);
                  }}
                >
                  {
                    options.find((option) => option.value === optionValue)
                      ?.label
                  }
                  <button
                    className="ml-1 ring-offset-background rounded-full outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        handleUnselect(optionValue);
                      }
                    }}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                    }}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      handleUnselect(optionValue);
                    }}
                  >
                    <X className="h-3 w-3 text-muted-foreground hover:text-foreground" />
                  </button>
                </Badge>
              ))}
            </div>
            <ChevronsUpDown className="h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-full p-0">
          <Command>
            <CommandInput placeholder={searchPlaceholder} />
            <CommandEmpty>{emptySelectionMessage}</CommandEmpty>
            <CommandGroup className="max-h-64 overflow-auto">
              {options.map((option) => (
                <CommandItem
                  key={option.value}
                  onSelect={() => handleSelect(option.value)}
                  className="cursor-pointer"
                >
                  <Check
                    className={cn(
                      "mr-2 h-4 w-4",
                      value.includes(option.value) ? "opacity-100" : "opacity-0"
                    )}
                  />
                  {option.label}
                </CommandItem>
              ))}
            </CommandGroup>
          </Command>
        </PopoverContent>
      </Popover>
    );
  }
);

MultiSelect.displayName = "MultiSelect";
