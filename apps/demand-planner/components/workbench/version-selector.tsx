import React from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tooltip } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import type { ForecastVersion } from "./forecasting-table";
import { InfoIcon } from "@workspace/ui/components/dashboard/info-icon";

interface VersionSelectorProps {
  versions?: ForecastVersion[];
  selectedVersion?: number;
  onVersionChange?: (version: number) => void;
  label?: string;
  className?: string;
  selectWidth?: string;
  showLabel?: boolean;
  infoTag?: string;
}

export default function VersionSelector({
  versions,
  selectedVersion,
  onVersionChange,
  label = "Version",
  className,
  selectWidth = "w-full",
  showLabel = true,
  infoTag,
}: VersionSelectorProps) {
  if (!versions || versions.length === 0) {
    return null;
  }

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      {showLabel && (
        <div className="flex items-center gap-1">
          <label className="text-xs font-semibold text-gray-700 dark:text-gray-300">
            {label}
          </label>
          <InfoIcon infoTag={infoTag} size={12} />
        </div>
      )}
      <Tooltip message="Select forecast version to view">
        <div className={selectWidth}>
          <Select
            value={selectedVersion?.toString() ?? "1"}
            onValueChange={(value) => {
              onVersionChange?.(parseInt(value, 10));
            }}
          >
            <SelectTrigger className={cn("h-8 text-xs", selectWidth)}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {versions.map((version) => (
                <SelectItem
                  key={version.version}
                  value={version.version.toString()}
                >
                  v{version.version}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </Tooltip>
    </div>
  );
}
