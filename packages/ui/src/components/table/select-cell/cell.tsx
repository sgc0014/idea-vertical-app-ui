import React from 'react';
import { cn } from "@/lib/utils";
import { Checkbox } from "@/components/checkbox";
import { Row } from "@tanstack/table-core";

const Cell = ({row}: { row: Row<any> }) => {
  return (
    <Checkbox
      checked={row.getIsSelected()}
      onCheckedChange={(value:any) => row.toggleSelected(!!value)}
      aria-label="Select row"
      className={cn("mt-1 opacity-0 group-hover:opacity-100", row.getIsSelected() && "opacity-100")}
    />
  );
};

export default Cell;