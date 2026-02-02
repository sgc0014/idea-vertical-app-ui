"use client";

import React, { type FC, useState, useEffect } from "react";
import { Button } from "@workspace/ui/components/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@workspace/ui/components/popover";
import { Calendar } from "./calendar";
import { DateInput } from "./date-input";
import { Label } from "@workspace/ui/components/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select/select";
import { Switch } from "@workspace/ui/components/switch";
import { cn } from "@/lib/utils";
import {
  Calendar as CalendarIcon,
  Check,
  ChevronDown,
  ChevronUp,
  X,
} from "lucide-react";
import { toast } from "../hooks/use-toast";
import { useTranslation } from "react-i18next";

export interface DateRangePickerProps {
  /** Click handler for applying the updates from DateRangePicker. */
  onUpdate?: (values: { range: DateRange; rangeCompare?: DateRange }) => void;
  /** Initial value for start date */
  initialDateFrom?: Date | string;
  /** Initial value for end date */
  initialDateTo?: Date | string;
  /** Initial value for start date for compare */
  initialCompareFrom?: Date | string;
  /** Initial value for end date for compare */
  initialCompareTo?: Date | string;
  /** Alignment of popover */
  align?: "start" | "center" | "end";
  /** Option for locale */
  locale?: string;
  /** Option for showing compare feature */
  showCompare?: boolean;
  /** Option for showing date input */
  showDateInput?: boolean;
  /** Option for showing presets */
  showPresets?: boolean;
  /** Option for showing className */
  className?: string;
  /** Require both dates to be selected before auto-closing (default: true) */
  requireBothDates?: boolean;
  /** Show clear button to reset dates (default: false) */
  showClearButton?: boolean;
}

const formatDate = (date: Date, locale: string = "en-us"): string => {
  return date
    ? date.toLocaleDateString(locale, {
        month: "short",
        day: "numeric",
      })
    : "";
};

const getDateAdjustedForTimezone = (
  dateInput: Date | string | undefined
): Date | undefined => {
  if (!dateInput) {
    return undefined;
  }

  if (typeof dateInput === "string") {
    // Split the date string to get year, month, and day parts
    const parts = dateInput.split("-").map((part) => parseInt(part, 10));
    // Create a new Date object using the local timezone
    // Note: Month is 0-indexed, so subtract 1 from the month part
    const date = new Date(parts[0], parts[1] - 1, parts[2]);
    return date;
  } else {
    // If dateInput is already a Date object, return it directly
    return dateInput;
  }
};

export interface DateRange {
  from: Date | undefined;
  to: Date | undefined;
}

interface Preset {
  name: string;
  label: string;
}

// Define presets
const PRESETS: Preset[] = [
  { name: "today", label: "Today" },
  { name: "yesterday", label: "Yesterday" },
  { name: "last7", label: "Last 7 days" },
  { name: "last14", label: "Last 14 days" },
  { name: "last30", label: "Last 30 days" },
  { name: "thisWeek", label: "This Week" },
  { name: "lastWeek", label: "Last Week" },
  { name: "thisMonth", label: "This Month" },
  { name: "lastMonth", label: "Last Month" },
];

/** The DateRangePicker component allows a user to select a range of dates */
export const DateRangePicker: FC<DateRangePickerProps> = ({
  initialDateFrom,
  initialDateTo,
  initialCompareFrom,
  initialCompareTo,
  onUpdate,
  align = "end",
  locale = "en-US",
  showCompare = true,
  showDateInput = true,
  showPresets = true,
  className,
  requireBothDates = true,
  showClearButton = false,
}): React.JSX.Element => {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);

  const [range, setRange] = useState<DateRange>({
    from: getDateAdjustedForTimezone(initialDateFrom),
    to: getDateAdjustedForTimezone(initialDateTo),
  });
  const [rangeCompare, setRangeCompare] = useState<DateRange | undefined>(
    initialCompareFrom
      ? {
          from: new Date(new Date(initialCompareFrom).setHours(0, 0, 0, 0)),
          to: initialCompareTo
            ? new Date(new Date(initialCompareTo).setHours(0, 0, 0, 0))
            : new Date(new Date(initialCompareFrom).setHours(0, 0, 0, 0)),
        }
      : undefined
  );

  // Refs to store the values of range and rangeCompare when the date picker is opened
  const openedRangeRef = React.useRef<DateRange | undefined>(undefined);
  const openedRangeCompareRef = React.useRef<DateRange | undefined>(undefined);

  const [selectedPreset, setSelectedPreset] = useState<string | undefined>(
    undefined
  );

  const [isSmallScreen, setIsSmallScreen] = useState(
    typeof window !== "undefined" ? window.innerWidth < 960 : false
  );

  // Track if we just completed selecting both dates
  const [justCompletedSelection, setJustCompletedSelection] = useState(false);

  //auto close if both range dates are selected
  useEffect(() => {
    if (requireBothDates) {
      // Only close when both dates are selected AND we just completed the selection
      if (range.from && range.to && justCompletedSelection) {
        setIsOpen(false);
        setJustCompletedSelection(false);
      }
    } else {
      // Original behavior: close immediately when both dates are selected
      if (range.from && range.to) {
        setIsOpen(false);
      }
    }
  }, [range, justCompletedSelection, requireBothDates]);

  useEffect(() => {
    const handleResize = (): void => {
      setIsSmallScreen(window.innerWidth < 960);
    };

    window.addEventListener("resize", handleResize);

    // Clean up event listener on unmount
    return () => {
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  const getPresetRange = (presetName: string): DateRange => {
    const preset = PRESETS.find(({ name }) => name === presetName);
    if (!preset) throw new Error(`Unknown date range preset: ${presetName}`);
    const from = new Date();
    const to = new Date();
    const first = from.getDate() - from.getDay();

    switch (preset.name) {
      case "today":
        from.setHours(0, 0, 0, 0);
        to.setHours(23, 59, 59, 999);
        break;
      case "yesterday":
        from.setDate(from.getDate() - 1);
        from.setHours(0, 0, 0, 0);
        to.setDate(to.getDate() - 1);
        to.setHours(23, 59, 59, 999);
        break;
      case "last7":
        from.setDate(from.getDate() - 6);
        from.setHours(0, 0, 0, 0);
        to.setHours(23, 59, 59, 999);
        break;
      case "last14":
        from.setDate(from.getDate() - 13);
        from.setHours(0, 0, 0, 0);
        to.setHours(23, 59, 59, 999);
        break;
      case "last30":
        from.setDate(from.getDate() - 29);
        from.setHours(0, 0, 0, 0);
        to.setHours(23, 59, 59, 999);
        break;
      case "thisWeek":
        from.setDate(first);
        from.setHours(0, 0, 0, 0);
        to.setHours(23, 59, 59, 999);
        break;
      case "lastWeek":
        from.setDate(from.getDate() - 7 - from.getDay());
        to.setDate(to.getDate() - to.getDay() - 1);
        from.setHours(0, 0, 0, 0);
        to.setHours(23, 59, 59, 999);
        break;
      case "thisMonth":
        from.setDate(1);
        from.setHours(0, 0, 0, 0);
        to.setHours(23, 59, 59, 999);
        break;
      case "lastMonth":
        from.setMonth(from.getMonth() - 1);
        from.setDate(1);
        from.setHours(0, 0, 0, 0);
        to.setDate(0);
        to.setHours(23, 59, 59, 999);
        break;
    }

    return { from, to };
  };

  const setPreset = (preset: string): void => {
    const range = getPresetRange(preset);
    setRange(range);
    if (requireBothDates) {
      setJustCompletedSelection(true);
    }
    if (rangeCompare && range.from) {
      const rangeCompare = {
        from: new Date(
          range.from.getFullYear() - 1,
          range.from.getMonth(),
          range.from.getDate()
        ),
        to: range.to
          ? new Date(
              range.to.getFullYear() - 1,
              range.to.getMonth(),
              range.to.getDate()
            )
          : undefined,
      };
      setRangeCompare(rangeCompare);
    }
  };

  const checkPreset = (): void => {
    if (!range.from) return;

    for (const preset of PRESETS) {
      const presetRange = getPresetRange(preset.name);

      const normalizedRangeFrom = new Date(range.from);
      normalizedRangeFrom.setHours(0, 0, 0, 0);
      const normalizedPresetFrom = new Date(
        presetRange.from?.setHours(0, 0, 0, 0) ?? 0
      );

      const normalizedRangeTo = new Date(range.to ?? 0);
      normalizedRangeTo.setHours(0, 0, 0, 0);
      const normalizedPresetTo = new Date(
        presetRange.to?.setHours(0, 0, 0, 0) ?? 0
      );

      if (
        normalizedRangeFrom.getTime() === normalizedPresetFrom.getTime() &&
        normalizedRangeTo.getTime() === normalizedPresetTo.getTime()
      ) {
        setSelectedPreset(preset.name);
        return;
      }
    }

    setSelectedPreset(undefined);
  };

  useEffect(() => {
    checkPreset();
    onUpdate?.({ range, rangeCompare });

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [range]);

  const PresetButton = ({
    preset,
    label,
    isSelected,
  }: {
    preset: string;
    label: string;
    isSelected: boolean;
  }): React.JSX.Element => (
    <Button
      className={cn(isSelected && "pointer-events-none")}
      variant="ghost"
      onClick={() => {
        setPreset(preset);
      }}
    >
      <>
        <span className={cn("pr-2 opacity-0", isSelected && "opacity-70")}>
          <Check size={18} />
        </span>
        {label}
      </>
    </Button>
  );

  useEffect(() => {
    if (isOpen) {
      openedRangeRef.current = range;
      openedRangeCompareRef.current = rangeCompare;
      setJustCompletedSelection(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const handleClear = () => {
    setRange({
      from: undefined,
      to: undefined,
    });
    setRangeCompare(undefined);
    setJustCompletedSelection(false);
    onUpdate?.({
      range: { from: undefined, to: undefined },
      rangeCompare: undefined,
    });
  };

  return (
    <Popover
      modal={true}
      open={isOpen}
      onOpenChange={(open: boolean) => {
        // Only allow closing if both from and to dates are selected
        if (!open && (!range.from || !range.to)) {
          toast({
            title: "Error",
            description: t("Please select a date range"),
            variant: "destructive",
          });
          return; // Prevent closing if range is incomplete
        }
        setIsOpen(open);
      }}
    >
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className={`border-gray-secondary rounded-[6px] bg-transparent md:text-muted-foreground  md:w-[326px] `}
        >
          <div>
            <CalendarIcon className="!w-4 !h-4 text-text" />
          </div>
          <div className=" md:text-left flex-1">
            <div className="">
              <div className="text-sm">{`${range.from ? formatDate(range.from, locale) : t("Start Date")} - ${
                range.to != null ? formatDate(range.to, locale) : t("End Date")
              }`}</div>
            </div>
            {rangeCompare != null && (
              <div className="opacity-60 text-xs -mt-1">
                <>
                  vs.{" "}
                  {rangeCompare.from
                    ? formatDate(rangeCompare.from, locale)
                    : t("Start Date")}
                  {rangeCompare.to != null
                    ? ` - ${formatDate(rangeCompare.to, locale)}`
                    : ""}
                </>
              </div>
            )}
          </div>
          {showClearButton && (range.from || range.to) && (
            <div
              onClick={(e) => {
                e.stopPropagation();
                handleClear();
              }}
              className="pl-1 hover:bg-muted/50 rounded p-0.5 transition-colors"
            >
              <X className="!w-3 !h-3 text-gray-600 hover:text-gray-900" />
            </div>
          )}
          <div className="pl-1 opacity-1 -mr-2 text-gray-900">
            {isOpen ? (
              <ChevronUp className="!w-4 !h-4 text-gray-900" />
            ) : (
              <ChevronDown className="!w-4 !h-4 text-gray-900" />
            )}
          </div>
        </Button>
      </PopoverTrigger>
      <PopoverContent align={align} className="w-auto px-0 py-0">
        <div className="flex">
          <div className="flex">
            <div className="flex flex-col">
              <div className="flex flex-col lg:flex-row gap-2 px-3 justify-end items-center lg:items-start pb-4 lg:pb-0">
                {showCompare && (
                  <div className="flex items-center space-x-2 pr-4 py-1">
                    <Switch
                      defaultChecked={Boolean(rangeCompare)}
                      onCheckedChange={(checked: boolean) => {
                        if (checked) {
                          if (!range.to) {
                            if (range.from) {
                              setRange({
                                from: range.from,
                                to: range.from,
                              });
                            }
                          }
                          if (range.from) {
                            setRangeCompare({
                              from: new Date(
                                range.from.getFullYear(),
                                range.from.getMonth(),
                                range.from.getDate() - 365
                              ),
                              to: range.to
                                ? new Date(
                                    range.to.getFullYear() - 1,
                                    range.to.getMonth(),
                                    range.to.getDate()
                                  )
                                : new Date(
                                    range.from.getFullYear() - 1,
                                    range.from.getMonth(),
                                    range.from.getDate()
                                  ),
                            });
                          } else {
                            setRangeCompare(undefined);
                          }
                        }
                      }}
                      id="compare-mode"
                    />
                    <Label htmlFor="compare-mode">{t("Compare")}</Label>
                  </div>
                )}
                {showDateInput && (
                  <div className="flex flex-col gap-2">
                    <div className="flex gap-2">
                      <DateInput
                        value={range.from}
                        onChange={(date) => {
                          const toDate =
                            range.to == null || date > range.to
                              ? date
                              : range.to;
                          setRange((prevRange) => ({
                            ...prevRange,
                            from: date,
                            to: toDate,
                          }));
                        }}
                      />
                      <div className="py-1">-</div>
                      <DateInput
                        value={range.to}
                        onChange={(date) => {
                          const fromDate =
                            range.from && date < range.from ? date : range.from;
                          setRange((prevRange) => ({
                            ...prevRange,
                            from: fromDate,
                            to: date,
                          }));
                        }}
                      />
                    </div>
                    {rangeCompare != null && (
                      <div className="flex gap-2">
                        <DateInput
                          value={rangeCompare?.from}
                          onChange={(date) => {
                            if (rangeCompare) {
                              const compareToDate =
                                rangeCompare.to == null ||
                                date > rangeCompare.to
                                  ? date
                                  : rangeCompare.to;
                              setRangeCompare((prevRangeCompare) => ({
                                ...prevRangeCompare,
                                from: date,
                                to: compareToDate,
                              }));
                            } else {
                              setRangeCompare({
                                from: date,
                                to: new Date(),
                              });
                            }
                          }}
                        />
                        <div className="py-1">-</div>
                        <DateInput
                          value={rangeCompare?.to}
                          onChange={(date) => {
                            if (rangeCompare && rangeCompare.from) {
                              const compareFromDate =
                                date < rangeCompare.from
                                  ? date
                                  : rangeCompare.from;
                              setRangeCompare({
                                ...rangeCompare,
                                from: compareFromDate,
                                to: date,
                              });
                            }
                          }}
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>
              {isSmallScreen && (
                <Select
                  defaultValue={selectedPreset}
                  onValueChange={(value) => {
                    setPreset(value);
                  }}
                >
                  <SelectTrigger className="w-[185px] mx-auto mb-2">
                    <SelectValue placeholder={t("Select")} />
                  </SelectTrigger>{" "}
                  <SelectContent>
                    {PRESETS.map((preset) => (
                      <SelectItem key={preset.name} value={preset.name}>
                        {t(preset.label)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
              <div>
                <Calendar
                  mode="range"
                  buttonVariant="outline"
                  className={`bg-transparent border-gray-100 border rounded-md shadow-md ${className}`}
                  onSelect={(value: { from?: Date; to?: Date } | undefined) => {
                    setRange((prev): any => {
                      // If both from and to are already selected, treat any new date click as starting a new range
                      if (prev?.from && prev?.to) {
                        setJustCompletedSelection(false);
                        if (
                          value?.from &&
                          value?.from !== prev?.from &&
                          value?.from < prev?.from
                        ) {
                          // If the new date is before the current 'from' date, start a new range
                          return { from: value?.from, to: undefined };
                        }
                        // Start a new range selection with the clicked date as 'from'
                        return { from: value?.to, to: undefined };
                      }

                      // If requireBothDates is enabled and we only have from but no to yet
                      if (requireBothDates && prev?.from && !prev?.to) {
                        // If the new value has a 'to' date, we're completing the range
                        if (value?.to) {
                          setJustCompletedSelection(true);
                          return { from: value?.from, to: value?.to };
                        }
                        // Otherwise keep the current 'from' and don't set 'to' yet
                        return prev;
                      }

                      // For the first click when requireBothDates is enabled
                      if (requireBothDates && !prev?.from && value?.from) {
                        // Only set 'from', explicitly set 'to' to undefined
                        return { from: value?.from, to: undefined };
                      }

                      // Default behavior for non-requireBothDates mode
                      return { from: value?.from, to: value?.to };
                    });
                  }}
                  selected={range}
                  numberOfMonths={isSmallScreen ? 1 : 2}
                  defaultMonth={
                    new Date(
                      new Date().setMonth(
                        new Date().getMonth() - (isSmallScreen ? 0 : 1)
                      )
                    )
                  }
                />
              </div>
            </div>
          </div>
          {showPresets && !isSmallScreen && (
            <div className="flex flex-col items-end gap-1 pr-2 pl-6 pb-6">
              <div className="flex w-full flex-col items-end gap-1 pr-2 pl-6 pb-6">
                {PRESETS.map((preset) => (
                  <PresetButton
                    key={preset.name}
                    preset={preset.name}
                    label={preset.label}
                    isSelected={selectedPreset === preset.name}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
};
