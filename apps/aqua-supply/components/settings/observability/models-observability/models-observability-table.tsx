import { ColumnDef } from '@tanstack/react-table';
import { ArrowUpDown } from 'lucide-react';
import { DataTable } from '@/components/ui/data-table';
import { Button } from '@/components/ui/button';
import { ModelObservability } from '@/hooks/data-fetching/useModelsObservability';

export const columns: ColumnDef<ModelObservability>[] = [
  {
    accessorKey: 'name',
    header: ({ column }) => (
      <Button
        className="pl-0 hover:bg-transparent text-text"
        variant="ghost"
        onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
      >
        LLMs
        <ArrowUpDown className="ml-2 h-4 w-4" />
      </Button>
    ),
    cell: ({ row }) => (
      <span className="font-medium text-text max-w-[200px] truncate">{row.original.name}</span>
    ),
    size: 200,
  },
  {
    accessorKey: 'inputTokens',
    header: () => <span className="text-text">Input Tokens</span>,
    cell: ({ row }) => (
      <span className="font-medium text-text">{row.original.inputTokens.toLocaleString()}</span>
    ),
    size: 120,
  },
  {
    accessorKey: 'outputTokens',
    header: () => <span className="text-text">Output Tokens</span>,
    cell: ({ row }) => (
      <span className="font-medium text-text">{row.original.outputTokens.toLocaleString()}</span>
    ),
    size: 120,
  },
  {
    accessorKey: 'totalCost',
    header: () => <span className="text-text">Total Cost</span>,
    cell: ({ row }) => (
      <span className="font-bold text-text">${row.original.totalCost.toFixed(2)}</span>
    ),
    size: 120,
  },
];

export function ModelsTable({
  models,
  isLoading,
  searchQuery,
  onSearchChange,
  sortBy,
  sortOrder,
  onSortingChange,
  filterSections,
  onApplyFilters,
  onClearFilters,
  filterCount,
  filterPopoverOpen,
  setFilterPopoverOpen,
  metaContent,
  hasChanges,
}: {
  models: ModelObservability[];
  isLoading?: boolean;
  searchQuery?: string;
  onSearchChange?: (search: string) => void;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  onSortingChange?: (sortBy: string, sortOrder: 'asc' | 'desc') => void;
  filterSections?: any;
  onApplyFilters?: () => void;
  onClearFilters?: () => void;
  filterCount?: number;
  filterPopoverOpen?: boolean;
  setFilterPopoverOpen?: (open: boolean) => void;
  metaContent?: React.ReactNode;
  hasChanges?: boolean;
}) {
  return (
    <div>
      <DataTable<ModelObservability>
        columns={columns}
        data={models}
        isLoading={isLoading}
        searchPlaceholder="Search for model"
        tableContentName="Model"
        getRowId={row => row.id}
        meta={undefined}
        serverSidePaginationEnabled={false}
        searchQuery={searchQuery}
        onSearchChange={onSearchChange}
        sortBy={sortBy}
        sortOrder={sortOrder}
        onSortingChange={onSortingChange}
        filterSections={filterSections}
        onApplyFilters={onApplyFilters}
        onClearFilters={onClearFilters}
        filterCount={filterCount}
        filterPopoverOpen={filterPopoverOpen}
        setFilterPopoverOpen={setFilterPopoverOpen}
        metaContent={metaContent}
        hasChanges={hasChanges}
      />
    </div>
  );
}
