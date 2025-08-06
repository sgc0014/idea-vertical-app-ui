import { ColumnDef } from '@tanstack/react-table';
import { ArrowUpDown } from 'lucide-react';
import { DataTable } from '@/components/ui/data-table';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { Avatar } from '@/components/ui/avatar';
import { Small } from '@/components/ui/typography';
import MultiAgentSvg from '../../../../../public/images/multiAgentSvg';
import SmallAgentSvg from '../../../../../public/images/smallAgentSvg';
import { AgentObservability } from '@/hooks/data-fetching/useAgentsObservability';

const AgentNameCell = ({ row }: { row: any }) => {
  const agent = row.original;
  return (
    <div className="flex items-center gap-3">
      <div>
        {agent.isMultiAgent ? (
          <MultiAgentSvg width={16} height={16} />
        ) : (
          <SmallAgentSvg width={16} height={12} />
        )}
      </div>
      <Link href="#">
        <div className="font-medium hover:underline hover:text-primary text-text max-w-[200px] truncate">
          {agent.name}
        </div>
      </Link>
    </div>
  );
};

export const columns: ColumnDef<AgentObservability>[] = [
  {
    accessorKey: 'name',
    header: ({ column }) => (
      <Button
        className="pl-0 hover:bg-transparent text-text"
        variant="ghost"
        onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
      >
        Agent
        <ArrowUpDown className="ml-2 h-4 w-4" />
      </Button>
    ),
    cell: ({ row }) => <AgentNameCell row={row} />,
    size: 200,
  },
  {
    accessorKey: 'createdBy',
    header: () => <span className="text-text">Created By</span>,
    cell: ({ row }) => {
      const displayName = row.original.createdBy || 'User';
      const initials = displayName
        .split(' ')
        .map((name: string) => name.charAt(0))
        .join('')
        .toUpperCase()
        .slice(0, 2);
      return (
        <div className="flex items-center justify-start gap-2">
          <Avatar className="h-6 w-6 rounded-full bg-gray-200 text-gray-900 text-xs font-medium flex items-center justify-center">
            {initials}
          </Avatar>
          <Small className="truncate text-text">{displayName}</Small>
        </div>
      );
    },
    size: 160,
  },
  {
    accessorKey: 'visibility',
    header: () => <span className="text-text">Visibility</span>,
    cell: ({ row }) => <span className="capitalize text-text">{row.original.visibility}</span>,
    size: 120,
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
    accessorKey: 'cost',
    header: () => <span className="text-text">Cost</span>,
    cell: ({ row }) => <span className="font-bold text-text">${row.original.cost.toFixed(2)}</span>,
    size: 100,
  },
];

export function AgentsTable({
  agents,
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
  agents: AgentObservability[];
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
      <DataTable<AgentObservability>
        columns={columns}
        data={agents}
        isLoading={isLoading}
        searchPlaceholder="Search for agent"
        tableContentName="Agent"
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
