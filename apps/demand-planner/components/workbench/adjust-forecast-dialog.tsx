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
import { Textarea } from "@/components/ui/textarea";
import { Pencil, ChevronUp, ChevronDown, Check } from "lucide-react";
import { cn } from "@/lib/utils";

interface AdjustForecastDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  week: string;
  systemForecast: number;
  currentAdjustment: number;
  onSave: (adjustment: number, justification: string) => void;
}

export default function AdjustForecastDialog({
  open,
  onOpenChange,
  week,
  systemForecast,
  currentAdjustment,
  onSave,
}: AdjustForecastDialogProps) {
  const [adjustment, setAdjustment] = useState(currentAdjustment.toString());
  const [justification, setJustification] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) {
      setAdjustment(currentAdjustment.toString());
      setJustification("");
      setError("");
    }
  }, [open, currentAdjustment]);

  const adjustmentValue = parseInt(adjustment) || 0;
  const overrideLimit = Math.round(systemForecast * 0.1);
  const adjustmentPercent =
    systemForecast > 0
      ? ((adjustmentValue / systemForecast) * 100).toFixed(1)
      : "0.0";
  const isWithinLimit = Math.abs(adjustmentValue) <= overrideLimit;
  const canSave = justification.trim().length > 0 && isWithinLimit;

  const handleIncrement = () => {
    const newValue = adjustmentValue + 1;
    setAdjustment(newValue.toString());
  };

  const handleDecrement = () => {
    const newValue = adjustmentValue - 1;
    setAdjustment(newValue.toString());
  };

  const handleSave = () => {
    if (!canSave) {
      setError(
        "Please provide a justification and ensure adjustment is within limit."
      );
      return;
    }
    onSave(adjustmentValue, justification.trim());
    onOpenChange(false);
  };

  const adjustmentDisplay =
    adjustmentValue >= 0 ? `+${adjustmentValue}` : adjustmentValue.toString();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="sm" className="max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <Pencil className="h-5 w-5 text-gray-500" />
            <DialogTitle>Adjust Forecast - {week}</DialogTitle>
          </div>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Forecast Information */}
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600 dark:text-gray-400">
                System Forecast:
              </span>
              <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                {systemForecast.toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600 dark:text-gray-400">
                Current Adjustment:
              </span>
              <span className="text-sm font-semibold text-green-600 dark:text-green-400">
                {currentAdjustment >= 0
                  ? `+${currentAdjustment}`
                  : currentAdjustment}
              </span>
            </div>
          </div>

          {/* New Adjustment Input */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
              New Adjustment
            </label>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="icon"
                onClick={handleDecrement}
                className="h-10 w-10"
              >
                <ChevronDown className="h-4 w-4" />
              </Button>
              <Input
                type="number"
                value={adjustment}
                onChange={(e) => setAdjustment(e.target.value)}
                className="text-center font-semibold text-lg"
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
            {adjustmentValue !== 0 && (
              <div className="text-sm text-gray-500 dark:text-gray-400 text-center">
                {adjustmentDisplay} ({adjustmentPercent}%)
              </div>
            )}
          </div>

          {/* Override Limit */}
          <div className="space-y-2">
            <div className="text-sm text-gray-600 dark:text-gray-400">
              Override Limit: ±10% (±{overrideLimit.toLocaleString()} units)
            </div>
            <div
              className={cn(
                "flex items-center gap-2 text-sm",
                isWithinLimit
                  ? "text-green-600 dark:text-green-400"
                  : "text-red-600 dark:text-red-400"
              )}
            >
              {isWithinLimit ? (
                <>
                  <Check className="h-4 w-4" />
                  <span>
                    Your adjustment: {adjustmentPercent}% (within limit)
                  </span>
                </>
              ) : (
                <span>
                  Your adjustment: {adjustmentPercent}% (exceeds limit)
                </span>
              )}
            </div>
          </div>

          {/* Justification */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Justification <span className="text-red-500">*</span>
            </label>
            <Textarea
              placeholder="Provide a reason for this adjustment..."
              value={justification}
              onChange={(e) => setJustification(e.target.value)}
              className="min-h-[100px] resize-none"
              required
            />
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
            disabled={!canSave}
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            <Check className="h-4 w-4 " />
            OK
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
