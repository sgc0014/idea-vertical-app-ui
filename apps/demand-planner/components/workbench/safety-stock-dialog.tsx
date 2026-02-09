import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Package, ChevronUp, ChevronDown, Check } from "lucide-react";

interface SafetyStockDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  week: string;
  currentValue: number;
  onSave: (value: number) => void;
}

export default function SafetyStockDialog({
  open,
  onOpenChange,
  week,
  currentValue,
  onSave,
}: SafetyStockDialogProps) {
  const [value, setValue] = useState(currentValue.toString());
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) {
      setValue(currentValue.toString());
      setError("");
    }
  }, [open, currentValue]);

  const numericValue = parseInt(value) || 0;
  const isValid = !isNaN(numericValue) && numericValue >= 0;

  const handleIncrement = () => {
    const newValue = numericValue + 1;
    setValue(newValue.toString());
  };

  const handleDecrement = () => {
    const newValue = Math.max(0, numericValue - 1);
    setValue(newValue.toString());
  };

  const handleSave = () => {
    if (!isValid) {
      setError("Please enter a valid non-negative number.");
      return;
    }
    onSave(numericValue);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="sm" className="max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <Package className="h-5 w-5 text-gray-500" />
            <DialogTitle>Edit Safety Stock - {week}</DialogTitle>
          </div>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Current Value Display */}
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600 dark:text-gray-400">
                Current Safety Stock:
              </span>
              <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                {currentValue.toLocaleString()}
              </span>
            </div>
          </div>

          {/* New Value Input */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
              New Safety Stock Value
            </label>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="icon"
                onClick={handleDecrement}
                className="h-10 w-10"
                disabled={numericValue <= 0}
              >
                <ChevronDown className="h-4 w-4" />
              </Button>
              <Input
                type="number"
                min="0"
                value={value}
                onChange={(e) => {
                  const inputValue = e.target.value;
                  setValue(inputValue);
                  if (
                    inputValue &&
                    (isNaN(Number(inputValue)) || Number(inputValue) < 0)
                  ) {
                    setError("Please enter a valid non-negative number.");
                  } else {
                    setError("");
                  }
                }}
                className="text-center font-semibold text-lg"
                placeholder="Enter value"
              />
              <Button
                variant="outline"
                size="icon"
                onClick={handleIncrement}
                className="h-10 w-10"
              >
                <ChevronUp className="h-4 w-4" />
              </Button>
            </div>
            {numericValue > 0 && (
              <div className="text-sm text-gray-500 dark:text-gray-400 text-center">
                {numericValue.toLocaleString()} units
              </div>
            )}
          </div>

          {error && (
            <div className="text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 p-2 rounded">
              {error}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            disabled={!isValid}
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            <Check className="h-4 w-4 mr-2" />
            OK
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
