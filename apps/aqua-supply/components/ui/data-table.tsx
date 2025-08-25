import { Button } from "@/components/ui/button";
import DeleteDialog from "@/components/ui/deleteDialog";
import SearchComponent from "@/components/ui/search-component";
import { Skeleton } from "@/components/ui/skeleton";
import { FilterPopover } from "@/components/ui/filter-popover";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table/table";

import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  SortingState,
  useReactTable,
} from "@tanstack/react-table";
import { Row } from "@tanstack/table-core";
import { ChevronLeft, ChevronRight, Trash2 } from "lucide-react";
import React from "react";

// eslint-disable-next-line
export type ColumnMeta<TData> = {
  style?: React.CSSProperties;
};

interface DataTableFilterSection {
  title: string;
  options: { label: string; value: string }[];
  selectedOptions: string[];
  onSelectionChange: (selected: string[]) => void;
}

interface DataTableProps<TData> {
  columns: ColumnDef<TData, any>[];
  data: TData[];
  isLoading?: boolean;
  searchPlaceholder?: string;
  tableContentName?: string;
  meta?: { onSelectionChange?: (selectedRows: TData[]) => void };
  handleDelete?: (ids: string[]) => Promise<void>;
  isDeleting?: boolean;
  getRowId?: (row: TData) => string;
  isDeleteDisabled?: (row: TData) => boolean;
  action?: React.ReactNode;
  filterSections?: DataTableFilterSection[];
  onApplyFilters?: () => void;
  onClearFilters?: () => void;
  serverSidePaginationEnabled?: boolean;
  pagination?: {
    pageCount: number;
    currentPage: number;
    onPageChange: (page: number) => void;
  };
  searchEnabled?: boolean;
  onSearchChange?: (search: string) => void;
  searchQuery?: string;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  onSortingChange?: (sortBy: string, sortOrder: "asc" | "desc") => void;
  filterCount?: number;
  filterPopoverOpen?: boolean;
  setFilterPopoverOpen?: (open: boolean) => void;
  metaContent?: React.ReactNode;
  hasChanges?: boolean;
}

export function DataTable<TData>({
  columns,
  data,
  isLoading,
  searchPlaceholder = "Search",
  tableContentName = "",
  meta,
  handleDelete = async () => {},
  isDeleting,
  getRowId = () => "",
  isDeleteDisabled = () => false,
  action,
  filterSections,
  onApplyFilters,
  onClearFilters,
  serverSidePaginationEnabled = false,
  pagination,
  searchEnabled = true,
  onSearchChange,
  searchQuery,
  sortBy,
  sortOrder,
  onSortingChange,
  filterCount,
  filterPopoverOpen,
  setFilterPopoverOpen,
  metaContent,
  hasChanges,
}: DataTableProps<TData> & {
  filterCount?: number;
  filterPopoverOpen?: boolean;
  setFilterPopoverOpen?: (open: boolean) => void;
}) {
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [globalFilter, setGlobalFilter] = React.useState(searchQuery || "");
  const [rowSelection, setRowSelection] = React.useState({});
  const [isDeleteDialogOpen, setDeleteDialogOpen] = React.useState(false);
  const [tableData, setTableData] = React.useState(data);

  React.useEffect(() => {
    setTableData(data);
  }, [data]);

  React.useEffect(() => {
    setGlobalFilter(searchQuery || "");
  }, [searchQuery]);

  React.useEffect(() => {
    if (typeof sortBy === "string" && sortBy && sortOrder) {
      setSorting([{ id: sortBy, desc: sortOrder === "desc" }]);
    } else {
      setSorting([]);
    }
  }, [sortBy, sortOrder]);

  // When user sorts a column, call onSortingChange
  const handleSortingChange = (
    updater: SortingState | ((old: SortingState) => SortingState)
  ) => {
    const nextSorting =
      typeof updater === "function" ? updater(sorting) : updater;
    setSorting(nextSorting);
    if (onSortingChange && nextSorting.length > 0 && nextSorting[0].id) {
      onSortingChange(nextSorting[0].id, nextSorting[0].desc ? "desc" : "asc");
    } else if (onSortingChange) {
      onSortingChange("", "asc");
    }
  };

  // Debounced search for server-side search
  React.useEffect(() => {
    if (onSearchChange) {
      const timeoutId = setTimeout(() => {
        onSearchChange(globalFilter);
      }, 300);

      return () => clearTimeout(timeoutId);
    }
  }, [globalFilter, onSearchChange]);

  const table = useReactTable({
    data: tableData,
    columns,
    onSortingChange: handleSortingChange,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: serverSidePaginationEnabled
      ? undefined
      : getFilteredRowModel(),
    onRowSelectionChange: setRowSelection,
    onGlobalFilterChange: setGlobalFilter,
    state: {
      sorting,
      globalFilter: serverSidePaginationEnabled ? "" : globalFilter,
      rowSelection,
    },
    meta,
    manualPagination: serverSidePaginationEnabled,
    pageCount: serverSidePaginationEnabled ? pagination?.pageCount : undefined,
  });

  const rowModels = table.getSelectedRowModel().rows;

  const selectedRows = React.useMemo(() => {
    return rowModels.map((row: Row<TData>) => row.original);
  }, [rowModels]);

  React.useEffect(() => {
    meta?.onSelectionChange?.(selectedRows);
  }, [selectedRows, meta]);

  const isAnyRowDeleteDisabled = selectedRows.some(isDeleteDisabled);

  return (
    <div className="bg-background-second rounded-lg p-4">
      <div className="flex items-center justify-between w-full mb-2">
        {searchEnabled && (
          <div className="flex items-center flex-1 gap-4">
            <div className="flex items-center justify-between  gap-4 flex-1">
              <SearchComponent
                className="max-w-xl w-full"
                placeholder={searchPlaceholder}
                value={globalFilter}
                onChange={setGlobalFilter}
              />
              {filterSections && (
                <FilterPopover
                  sections={filterSections}
                  onApply={onApplyFilters || (() => {})}
                  onClear={onClearFilters || (() => {})}
                  filterCount={filterCount}
                  open={filterPopoverOpen}
                  onOpenChange={setFilterPopoverOpen}
                  hasChanges={hasChanges}
                />
              )}
            </div>
          </div>
        )}
        {action && <div className="flex items-center gap-2">{action}</div>}
        {selectedRows.length !== 0 && (
          <>
            <Button
              variant="outline"
              disabled={isAnyRowDeleteDisabled}
              className="text-error ml-2"
              onClick={() => setDeleteDialogOpen(true)}
            >
              <Trash2 />
              Delete
            </Button>
            <DeleteDialog
              tableContentName={tableContentName}
              handleDelete={() => {
                handleDelete(selectedRows.map((row) => getRowId(row))).then(
                  () => {
                    table.setRowSelection({});
                    setDeleteDialogOpen(false);
                  }
                );
              }}
              isDeleteDialogOpen={isDeleteDialogOpen}
              setIsDeleteDialogOpen={setDeleteDialogOpen}
              isDeleting={isDeleting}
            />
          </>
        )}
      </div>
      {metaContent && <div className="my-4">{metaContent}</div>}
      <div className="mt-10">
        <Table className="border-b bg-background-second rounded-lg">
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow
                className="group"
                key={headerGroup.id}
                data-state={table.getIsAllPageRowsSelected() && "selectedAll"}
              >
                {headerGroup.headers.map((header) => (
                  <TableHead
                    key={header.id}
                    style={
                      (header.column.columnDef.meta as ColumnMeta<TData>)?.style
                    }
                  >
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                          header.column.columnDef.header,
                          header.getContext()
                        )}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 12 }).map((_, index) => (
                <TableRow key={index}>
                  {columns.map((_, cellIndex) => (
                    <TableCell key={cellIndex}>
                      <Skeleton className="h-6 w-full" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow
                  className="group"
                  key={row.id}
                  data-state={row.getIsSelected() && "selected"}
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell
                      key={cell.id}
                      style={
                        (cell.column.columnDef.meta as ColumnMeta<TData>)?.style
                      }
                    >
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext()
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className="h-24 text-center text-text"
                >
                  No results.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      {serverSidePaginationEnabled ? (
        <div className="flex items-center justify-end space-x-2 py-4">
          <Button
            className="hover:bg-transparent"
            variant="ghost"
            size="sm"
            onClick={() => pagination?.onPageChange(pagination.currentPage - 1)}
            disabled={pagination?.currentPage === 1}
          >
            <ChevronLeft className="text-text" />
            Previous
          </Button>
          <div className="border border-input bg-background-first py-1 px-3.5 rounded text-text">
            {pagination?.currentPage}
          </div>
          <Button
            className="hover:bg-transparent"
            variant="ghost"
            size="sm"
            onClick={() => pagination?.onPageChange(pagination.currentPage + 1)}
            disabled={pagination?.currentPage === pagination?.pageCount}
          >
            Next
            <ChevronRight className="text-text" />
          </Button>
        </div>
      ) : (
        <div className="flex items-center justify-end space-x-2 py-4">
          <Button
            className="hover:bg-transparent"
            variant="ghost"
            size="sm"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
          >
            <ChevronLeft className="text-text" />
            Previous
          </Button>
          <div className="border border-input bg-background-first py-1 px-3.5 rounded text-text">{`${
            table.getState().pagination.pageIndex + 1
          }`}</div>
          <Button
            className="hover:bg-transparent"
            variant="ghost"
            size="sm"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
          >
            Next
            <ChevronRight className="text-text" />
          </Button>
        </div>
      )}
    </div>
  );
}
