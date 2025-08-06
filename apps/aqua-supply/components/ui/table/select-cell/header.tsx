import React from 'react';
import { cn } from "@/lib/utils";
import { Checkbox } from "@/components/ui/checkbox";
import { Table } from "@tanstack/table-core";

const Header = ({table}: {table: Table<any>}) => {
  return (
    <Checkbox
      className={cn("mt-1 opacity-0 group-hover:opacity-100", table.getIsAllPageRowsSelected() && "opacity-100")}
      checked={table.getIsAllPageRowsSelected() || (table.getIsSomePageRowsSelected() && "indeterminate")}
      onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
      aria-label="Select all"
    />
  );
};

export default Header;