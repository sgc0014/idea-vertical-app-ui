import { ColumnDef } from '@tanstack/react-table';
import { ArrowUpDown, CircleCheck, Loader2, RefreshCcw, TriangleAlert } from 'lucide-react';
import { DataTable } from '../../ui/data-table';

import { Button } from '@/components/ui/button';

import {
  KnowledgeBaseFile,
  useGetKnowledgeBase,
  useReindexKnowledgeBase,
} from '@/hooks/data-fetching/useKnowledgebase';
import { toast } from '@/hooks/use-toast';
import { humanise } from '@/utilities/string';
import { useRouter } from 'next/router';
import ActionsCell from './actions-cell';
import NameCell from './name-cell';
import { fixedWidth } from '@/components/ui/table';

export interface Resource {
  id: string;
  type: string;
  status: string;
  trigger: string;
  name: string;
}

export const columns: ColumnDef<KnowledgeBaseFile>[] = [
  {
    accessorKey: 'name',
    header: ({ column }) => {
      return (
        <Button
          className="pl-0 text-gray-900"
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
        >
          File Name
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      );
    },
    cell: ({ row }) => <NameCell row={row} />,
    meta: fixedWidth(200),
  },
  {
    accessorKey: 'status',
    header: () => {
      return <span className="text-gray-900">Status</span>;
    },
    cell: ({ row }) => {
      const status: string = row.getValue('status');
      return (
        <div className="inline-flex items-center font-medium text-sm text-text">
          {status?.toLowerCase() === 'processed' || status?.toLowerCase() === 'completed' ? (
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
    meta: fixedWidth(120),
  },
  {
    accessorKey: 'content_type',
    header: () => {
      return <span className="text-gray-900">Type</span>;
    },
    cell: ({ row }) => {
      const contentType = row.getValue('content_type') as string;
      const displayType = contentType.includes('/') ? contentType.split('/').pop() : contentType;
      return (
        <div className="text-sm text-gray-900">{displayType ? displayType.toUpperCase() : '-'}</div>
      );
    },
    meta: fixedWidth(120),
  },
  // {
  //   accessorKey: "trigger",
  //   header: () => {
  //     return <span className="text-gray-900">Trigger</span>;
  //   },
  //   cell: ({ row }) => {
  //     return (
  //       <SchedulePopup
  //         onSchedule={(schedule) => {
  //           console.log("Schedule updated for resource:", row.original.id, schedule);
  //         }}
  //       />
  //     );
  //   }
  // }
  {
    id: 'actions',
    cell: ({ row }) => (
      <div className="flex justify-end">
        <ActionsCell row={row} />
      </div>
    ),
    meta: fixedWidth(100),
  },
];

interface ResourcesTableProps {
  data: KnowledgeBaseFile[];
  isLoading?: boolean;
  onSelectionChange?: (selectedRows: KnowledgeBaseFile[]) => void;
  action?: React.ReactNode;
}

export function ResourcesTable({
  data,
  isLoading,
  onSelectionChange,
  action,
}: ResourcesTableProps) {
  const router = useRouter();
  const reindexMutation = useReindexKnowledgeBase();

  const { data: knowledgebaseData } = useGetKnowledgeBase(router.query.knowledge_base as string);

  const knowledgebase = knowledgebaseData?.data;

  const handleReindex = () => {
    reindexMutation
      .mutateAsync(router.query.knowledge_base as string)
      .then(() => {
        toast({
          title: 'Reindexing started',
        });
      })
      .catch(() => {
        toast({
          title: 'Reindexing request failed',
          variant: 'destructive',
        });
      });
  };

  const isReindexDisabled =
    reindexMutation.isPending ||
    knowledgebase?.status.toLowerCase() === 'indexing' ||
    knowledgebase?.status.toLowerCase() === 'processing';

  return (
    <DataTable
      columns={columns}
      data={data}
      isLoading={isLoading}
      searchPlaceholder="Search for knowledge base"
      tableContentName="Resource"
      meta={{
        onSelectionChange: onSelectionChange || (() => {}),
      }}
      action={
        <>
          <Button variant="ghost" onClick={handleReindex} disabled={isReindexDisabled}>
            {reindexMutation.isPending ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <RefreshCcw className="mr-2 h-4 w-4" />
            )}
            Reindex
          </Button>
          {action}
        </>
      }
      getRowId={(row: KnowledgeBaseFile) => row.id}
    />
  );
}
