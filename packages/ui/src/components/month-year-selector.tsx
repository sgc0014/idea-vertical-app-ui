import React from "react";
import { Button } from "@workspace/ui/components/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select/select";
import { Calendar, RotateCcw, X } from "lucide-react";

export interface MonthYearSelectorProps {
  selectedMonth?: number;
  selectedYear?: number;
  onMonthChange: (month: number) => void;
  onYearChange: (year: number) => void;
  onClear: () => void;
  onReset: () => void;
  className?: string;
}

const MONTHS = [
  { value: 1, label: "January" },
  { value: 2, label: "February" },
  { value: 3, label: "March" },
  { value: 4, label: "April" },
  { value: 5, label: "May" },
  { value: 6, label: "June" },
  { value: 7, label: "July" },
  { value: 8, label: "August" },
  { value: 9, label: "September" },
  { value: 10, label: "October" },
  { value: 11, label: "November" },
  { value: 12, label: "December" },
];

const generateYearOptions = () => {
  const currentYear = new Date().getFullYear();
  const years = [];

  // Generate years from 5 years ago to current year
  for (let year = currentYear - 5; year <= currentYear; year++) {
    years.push({ value: year, label: year.toString() });
  }

  return years;
};

export default function MonthYearSelector({
  selectedMonth,
  selectedYear,
  onMonthChange,
  onYearChange,
  onClear,
  onReset,
  className = "",
}: MonthYearSelectorProps) {
  const yearOptions = generateYearOptions();
  const hasSelection = selectedMonth && selectedYear;

  return (
    <div
      className={`flex items-center gap-2 ${className}`}
      onMouseDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
    >
      {/* Month Selector */}
      <div className="w-[140px]">
        <Select
          value={selectedMonth?.toString() || ""}
          onValueChange={(value) => onMonthChange(parseInt(value))}
        >
          <SelectTrigger
            className="justify-between font-medium"
            iconClassName="w-4 h-4"
          >
            <div className="flex items-center gap-3">
              <Calendar size={"16px"} />
              <SelectValue
                placeholder="Select Month"
                className="text-gray-500 font-medium text-sm placeholder:text-gray-500"
              />
            </div>
          </SelectTrigger>
          <SelectContent>
            {MONTHS.map((month) => (
              <SelectItem
                key={month.value}
                value={month.value.toString()}
                className="font-medium"
              >
                {month.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Year Selector */}
      <div className="w-[100px]">
        <Select
          value={selectedYear?.toString() || ""}
          onValueChange={(value) => onYearChange(parseInt(value))}
        >
          <SelectTrigger
            className="justify-between font-medium"
            iconClassName="w-4 h-4"
          >
            <SelectValue
              placeholder="Year"
              className="text-gray-500 font-medium text-sm placeholder:text-gray-500"
            />
          </SelectTrigger>
          <SelectContent>
            {yearOptions.map((year) => (
              <SelectItem
                key={year.value}
                value={year.value.toString()}
                className="font-medium"
              >
                {year.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Action Buttons */}
      <div className="flex items-center gap-1">
        {hasSelection && (
          <Button
            size="sm"
            variant="outline"
            onClick={onClear}
            className="h-8 px-2"
            title="Clear selection"
          >
            <X className="h-3 w-3" />
          </Button>
        )}

        <Button
          size="sm"
          variant="outline"
          onClick={onReset}
          className="h-8 px-2"
          title="Reset to current month"
        >
          <RotateCcw className="h-3 w-3" />
        </Button>
      </div>
    </div>
  );
}
