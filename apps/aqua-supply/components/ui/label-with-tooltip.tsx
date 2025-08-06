import { Label } from "@/components/ui/label";
import { Tooltip } from "@/components/ui/tooltip";
import { InfoIcon } from "lucide-react";

interface LabelWithTooltipProps {
  label: string;
  tooltip: string;
  required?: boolean;
}

export function LabelWithTooltip({ label, tooltip, required }: LabelWithTooltipProps) {
  return (
    <div className="flex items-center gap-2">
      <Label>
        {label}
        {required && <span className="text-destructive">*</span>}
      </Label>
      <Tooltip side="right" message={<p>{tooltip}</p>} >
        <InfoIcon className="h-4 w-4 text-gray-500" />
      </Tooltip>
    </div>
  );
} 