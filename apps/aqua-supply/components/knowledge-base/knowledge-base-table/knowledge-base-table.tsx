import { ColumnDef } from '@tanstack/react-table';
import {
  ArrowUpDown,
  CircleCheck,
  Database,
  Loader2,
  StickyNote,
  TriangleAlert,
} from 'lucide-react';
import { DataTable } from '../../ui/data-table';

import ActionsCell from '@/components/knowledge-base/knowledge-base-table/actions-cell';
import { Button } from '@/components/ui/button';
import Cell from '@/components/ui/table/select-cell/cell';
import Header from '@/components/ui/table/select-cell/header';
import {
  KnowledgeBase,
  useBulkDeleteKnowledgeBase,
  useGetKnowledgeBases,
} from '@/hooks/data-fetching/useKnowledgebase';
import { toast } from '@/hooks/use-toast';
import { humanise } from '@/utilities/string';
import Link from 'next/link';
import { Avatar } from '@/components/ui/avatar';
import { Small } from '@/components/ui/typography';
import DescriptionCard from '@/components/ui/table/description-card';
import { useState, useRef } from 'react';
import { Row } from '@tanstack/table-core';
import { fixedWidth } from '@/components/ui/table';
import { useProjectContext } from '@/contexts/project-context';

// Custom component for knowledge base name with description hover
const KnowledgeBaseNameCell = ({ row }: { row: Row<KnowledgeBase> }) => {
  const [showFullDescription, setShowFullDescription] = useState(false);
  const nameRef = useRef<HTMLDivElement>(null);
  const knowledgeBase = row.original;

  // Get type icon
  const typeDetails = [
    {
      key: 'STRUCTURED',
    },
    {
      key: 'UNSTRUCTURED',
    },
  ];
  const renderType = typeDetails.find(
    typeDetail => typeDetail.key === knowledgeBase.knowledge_base_type
  );

  return (
    <div className="relative">
      <div className="flex items-center gap-3">
        {renderType &&
          (renderType.key === 'UNSTRUCTURED' ? (
            <StickyNote className="text-text text-sm flex-shrink-0" size={16} />
          ) : (
            <Database className="text-text text-sm flex-shrink-0" size={16} />
          ))}
        <Link href={`/dashboard/knowledge-base/${knowledgeBase.id}`} className="min-w-0 flex-1">
          <div
            className="font-medium hover:underline hover:text-primary text-gray-900 truncate"
            ref={nameRef}
            onMouseEnter={() => setShowFullDescription(true)}
            onMouseLeave={() => setShowFullDescription(false)}
          >
            {knowledgeBase.name}
          </div>
        </Link>
      </div>
      {showFullDescription && (
        <DescriptionCard
          content={
            <>
              <div className="font-medium">{knowledgeBase.name}</div>
              <div>{knowledgeBase.description}</div>
            </>
          }
        />
      )}
    </div>
  );
};

export const columns: ColumnDef<KnowledgeBase>[] = [
  {
    id: 'select',
    header: ({ table }) => <Header table={table} />,
    cell: ({ row }) => <Cell row={row} />,
    enableSorting: false,
    enableHiding: false,
    size: 40,
    meta: fixedWidth(40),
  },
  {
    accessorKey: 'name',
    header: ({ column }) => {
      return (
        <Button
          className="pl-0 text-gray-700 hover:bg-transparent"
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
        >
          Name
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      );
    },
    cell: ({ row }) => <KnowledgeBaseNameCell row={row} />,
    size: 140,
    meta: fixedWidth(140),
  },
  {
    accessorKey: 'status',
    header: () => {
      return <span className="text-gray-700">Status</span>;
    },
    cell: ({ row }) => {
      const status: string = row.getValue('status');
      return (
        <div className="inline-flex items-center font-medium text-text">
          {status.toLowerCase() === 'processed' || status.toLowerCase() === 'created' ? (
            <>
              <CircleCheck size={14} className="text-success mr-1" />
              {humanise(status)}
            </>
          ) : status.toLowerCase() === 'error' || status.toLowerCase().includes('error') ? (
            <>
              <TriangleAlert size={14} className="text-error mr-1" />
              {humanise(status)}
            </>
          ) : (
            <>
              <Loader2 size={14} className="text-secondary mr-1 animate-spin" strokeWidth={3} />
              {humanise(status)}
            </>
          )}
        </div>
      );
    },
    size: 100,
    meta: fixedWidth(100),
  },
  {
    accessorKey: 'knowledge_base_type',
    header: () => {
      return <div className="text-gray-700">Type</div>;
    },
    cell: ({ row }) => {
      const type = row.getValue('knowledge_base_type') as 'STRUCTURED' | 'UNSTRUCTURED';
      return (
        <div className="text-text">
          {type === 'STRUCTURED' ? 'Structured Data' : 'Unstructured Data'}
        </div>
      );
    },
    size: 100,
    meta: fixedWidth(100),
  },
  {
    accessorKey: 'created_by',
    header: () => {
      return <span className="text-gray-700">Created By</span>;
    },
    cell: ({ row }) => {
      const displayName = (row.getValue('created_by') as string) || 'User';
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
    size: 120,
    meta: fixedWidth(120),
  },
  {
    accessorKey: 'updated_on',
    header: ({ column }) => {
      return (
        <Button
          variant="ghost"
          className="pl-0 text-gray-700 hover:bg-transparent"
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
    size: 120,
    meta: fixedWidth(120),
  },
  {
    id: 'actions',
    cell: ({ row }) => <ActionsCell row={row} />,
    size: 60,
    meta: fixedWidth(60),
  },
];

interface KnowledgeBaseTableProps {
  onSelectionChange?: (selectedRows: KnowledgeBase[]) => void;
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
}

export function KnowledgeBaseTable({
  onSelectionChange,
  pagination,
  searchQuery,
  onSearchChange,
  sortBy,
  sortOrder,
  onSortingChange,
}: KnowledgeBaseTableProps) {
  const { mutateAsync: bulkDelete, isPending: isDeleting } = useBulkDeleteKnowledgeBase();
  const { currentProjectId } = useProjectContext();
  const { data: knowledgebasesData, isFetching } = useGetKnowledgeBases({
    page: pagination?.currentPage,
    pageSize: pagination ? 10 : undefined,
    search: searchQuery,
    sort_by: sortBy,
    sort_order: sortOrder,
    project_id: currentProjectId || undefined,
  });

  const knowledgebases = knowledgebasesData?.data.knowledge_bases || [];

  return (
    <DataTable
      columns={columns}
      data={knowledgebases}
      isLoading={isFetching}
      searchPlaceholder="Search for knowledge base"
      tableContentName="Knowledge Bases"
      meta={{
        onSelectionChange: onSelectionChange || (() => {}),
      }}
      handleDelete={async (ids: string[]) => {
        try {
          const response = await bulkDelete({ kb_ids: ids });
          if (response?.status_code === 200) {
            const failed = response.data?.failed_deletions || [];
            const successful = response.data?.successful_deletions || [];
            console.log('Failed:', failed, 'Successful:', successful);
            if (failed.length === 0) {
              toast({
                title: 'Knowledge Bases deleted successfully',
              });
            } else {
              toast({
                title: 'Some knowledge bases could not be deleted',
                description: `${failed.length} knowledge base${
                  failed.length > 1 ? 's' : ''
                } failed to delete: ${failed[0].reason}`,
                variant: 'destructive',
              });
            }
          } else {
            toast({
              title: 'Failed to delete knowledge bases',
              description: response?.message || 'An unexpected error occurred',
              variant: 'destructive',
            });
          }
        } catch (error) {
          console.error('Failed to delete knowledge bases:', error);
          toast({
            title: 'Failed to delete knowledge bases',
            description: (error as Error).message || 'An unexpected error occurred',
            variant: 'destructive',
          });
        }
      }}
      isDeleting={isDeleting}
      getRowId={(row: KnowledgeBase) => row.id}
      pagination={pagination}
      serverSidePaginationEnabled={!!pagination}
      searchQuery={searchQuery}
      onSearchChange={onSearchChange}
      sortBy={sortBy}
      sortOrder={sortOrder}
      onSortingChange={onSortingChange}
    />
  );
}
