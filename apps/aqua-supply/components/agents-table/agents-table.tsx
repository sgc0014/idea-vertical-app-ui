import { ColumnDef } from '@tanstack/react-table';
import { ArrowUpDown } from 'lucide-react';
import { DataTable } from '../ui/data-table';

import ActionsCell from '@/components/agents-table/ActionsCell';
import { Button } from '@/components/ui/button';
import Cell from '@/components/ui/table/select-cell/cell';
import Header from '@/components/ui/table/select-cell/header';
import { Agent, useBulkDeleteAgent } from '@/hooks/data-fetching/useAgent';
import { toast } from '@/hooks/use-toast';
import Link from 'next/link';
import SmallAgentSvg from '../../public/images/smallAgentSvg';
import MultiAgentSvg from '../../public/images/multiAgentSvg';
import { Avatar } from '@/components/ui/avatar';
import { Small } from '@/components/ui/typography';
import DescriptionCard from '@/components/ui/table/description-card';
import { useState, useRef } from 'react';
import { Row } from '@tanstack/table-core';
import { fixedWidth } from '@/components/ui/table';

// Custom component for agent name with description hover
const AgentNameCell = ({ row }: { row: Row<Agent> }) => {
  const [showFullDescription, setShowFullDescription] = useState(false);
  const nameRef = useRef<HTMLDivElement>(null);
  const agent = row.original;
  const isMultiAgent = agent.is_multi_agent;

  return (
    <div className="relative">
      <div className="flex items-center gap-3">
        <div>
          {isMultiAgent ? <MultiAgentSvg size={16} /> : <SmallAgentSvg width={16} height={12} />}
        </div>
        <Link href={`/dashboard/agents/${agent.id}/chat`}>
          <div
            className="font-medium hover:underline hover:text-primary text-gray-900 max-w-[200px] truncate"
            ref={nameRef}
            onMouseEnter={() => setShowFullDescription(true)}
            onMouseLeave={() => setShowFullDescription(false)}
          >
            {agent.name}
          </div>
        </Link>
      </div>
      {showFullDescription && (
        <DescriptionCard
          content={
            <>
              <div className="font-medium">{agent.name}</div>
              <div>{agent.description}</div>
            </>
          }
        />
      )}
    </div>
  );
};

export const columns: ColumnDef<Agent>[] = [
  {
    id: 'select',
    header: ({ table }) => <Header table={table} />,
    cell: ({ row }) => <Cell row={row} />,
    enableSorting: false,
    enableHiding: false,
    size: 50,
    meta: fixedWidth(50),
  },
  {
    accessorKey: 'name',
    header: ({ column }) => {
      return (
        <Button
          className="pl-0 hover:bg-transparent"
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
        >
          Name
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      );
    },
    cell: ({ row }) => <AgentNameCell row={row} />,
    size: 200,
    meta: fixedWidth(200),
  },
  {
    accessorKey: 'visibility',
    header: () => {
      return <span className="text-text">Visibility</span>;
    },
    cell: ({ row }) => {
      return <span className="capitalize text-text">{row.original.visibility}</span>;
    },
    size: 200,
    meta: fixedWidth(200),
  },
  {
    accessorKey: 'created_by_display_name',
    header: () => {
      return <span className="text-text">Created By</span>;
    },
    cell: ({ row }) => {
      const displayName = (row.getValue('created_by_display_name') as string) || 'User';
      const initials = displayName
        .split(' ')
        .map(name => name.charAt(0))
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
    size: 200,
    meta: fixedWidth(200),
  },
  {
    accessorKey: 'updated_on',
    header: ({ column }) => {
      return (
        <Button
          variant="ghost"
          className="pl-0 hover:bg-transparent"
          onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
        >
          Last Modified
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      );
    },
    cell: ({ row }) => {
      const date = new Date(row.getValue('updated_on'));
      return (
        <div className="text-sm text-text">
          {date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: 'numeric',
            minute: '2-digit',
            hour12: true,
          })}
        </div>
      );
    },
    size: 200,
    meta: fixedWidth(200),
  },
  {
    id: 'actions',
    cell: ({ row }) => <ActionsCell row={row} />,
    size: 100,
    meta: fixedWidth(100),
  },
];

export function AgentsTable({
  agents,
  isFetching,
  onSelectionChange,
  pagination,
  searchQuery,
  onSearchChange,
  sortBy,
  sortOrder,
  onSortingChange,
}: {
  agents: Agent[];
  isFetching?: boolean;
  onSelectionChange?: (selectedRows: Agent[]) => void;
  pagination?: {
    pageCount: number;
    currentPage: number;
    onPageChange: (page: number) => void;
  };
  searchQuery?: string;
  onSearchChange?: (search: string) => void;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  onSortingChange?: (sortBy: string, sortOrder: 'asc' | 'desc') => void;
}) {
  const { mutateAsync: bulkDelete, isPending: isDeleting } = useBulkDeleteAgent();

  return (
    <div>
      <DataTable
        columns={columns}
        data={agents}
        isLoading={isFetching}
        searchPlaceholder="Search for agent"
        tableContentName="Agent"
        meta={{
          onSelectionChange: onSelectionChange || (() => {}),
        }}
        handleDelete={async (ids: string[]) => {
          try {
            const response = await bulkDelete({ agent_ids: ids });
            if (response?.status_code === 200) {
              const failed = response.data?.failed || [];
              if (failed.length === 0) {
                toast({
                  title: 'Agents deleted successfully',
                });
              } else {
                toast({
                  title: 'Some agents could not be deleted',
                  description: `${failed.length} agent${
                    failed.length > 1 ? 's' : ''
                  } failed to delete: ${failed[0].reason}`,
                  variant: 'destructive',
                });
              }
            } else {
              toast({
                title: response?.message || 'Failed to delete agents',
                variant: 'destructive',
              });
            }
          } catch (error) {
            toast({
              title: 'Failed to delete agents',
              description: error instanceof Error ? error.message : 'An unexpected error occurred',
              variant: 'destructive',
            });
          }
        }}
        isDeleting={isDeleting}
        getRowId={(row: Agent) => row.id}
        isDeleteDisabled={(row: Agent) => row.is_ideaboxai_template_agent}
        pagination={pagination}
        serverSidePaginationEnabled={!!pagination}
        searchQuery={searchQuery}
        onSearchChange={onSearchChange}
        sortBy={sortBy}
        sortOrder={sortOrder}
        onSortingChange={onSortingChange}
      />
    </div>
  );
}
