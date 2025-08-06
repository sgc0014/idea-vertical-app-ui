import { ColumnDef } from '@tanstack/react-table';
import { ArrowUpDown, Calendar } from 'lucide-react';
import { useParams } from 'next/navigation';
import { DataTable } from '@/components/ui/data-table';
import {
  AutomationLog,
  useAutomationLogs,
  useExecutionLogs,
} from '@/hooks/data-fetching/useAutomationLogs';
import { Button } from '@/components/ui/button';
import LogsSvg from '../../../../public/images/logsSvg';
import { useState } from 'react';
import { LogViewerDialog } from './log-viewer-dialog';

export function RunLogs() {
  const params = useParams();
  const [currentPage, setCurrentPage] = useState(1);
  const { data, isLoading } = useAutomationLogs(params.automation as string, {
    page: currentPage,
    pageSize: 10,
  });
  const [selectedLog, setSelectedLog] = useState<AutomationLog | null>(null);
  const { data: logs } = useExecutionLogs(selectedLog?.id ?? null, null, !!selectedLog);

  const columns: ColumnDef<AutomationLog>[] = [
    {
      accessorKey: 'id',
      header: 'Run ID',
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <span className="text-sm text-text">{row.original.id}</span>
        </div>
      ),
    },
    {
      accessorKey: 'created_at',
      enableSorting: true,
      header: ({ column }) => (
        <Button
          variant="ghost"
          className="pl-0 text-gray-700"
          onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
        >
          Started At
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      ),
      cell: ({ row }) => {
        const value = row.getValue('created_at') ? new Date(row.getValue('created_at')) : null;

        return (
          <div className="flex items-center text-text gap-2">
            <Calendar className="w-3.5 h-3.5 text-text" />
            {value
              ? value.toLocaleDateString('en-US', {
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric',
                  hour: 'numeric',
                  minute: '2-digit',
                  hour12: true,
                })
              : 'Not Started'}
          </div>
        );
      },
    },
    {
      accessorKey: 'completed_at',
      enableSorting: true,
      header: ({ column }) => (
        <Button
          variant="ghost"
          className="pl-0 text-gray-700"
          onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
        >
          Completed At
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      ),
      cell: ({ row }) => {
        const value = row.getValue('completed_at') ? new Date(row.getValue('completed_at')) : null;

        return (
          <div className="flex items-center text-text gap-2">
            <>
              <Calendar className="w-3.5 h-3.5 text-text" />
              {value
                ? value.toLocaleDateString('en-US', {
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric',
                    hour: 'numeric',
                    minute: '2-digit',
                    hour12: true,
                  })
                : 'N/A'}
            </>
          </div>
        );
      },
    },
    {
      id: 'action',
      header: () => <div className="pl-0 text-gray-700">Action</div>,
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <button
            className="p-2 hover:bg-gray-100 rounded border border-gray-100/90"
            onClick={() => setSelectedLog(row.original)}
          >
            <LogsSvg className="w-5 h-5 text-text" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <>
      <div className="px-6">
        <DataTable
          columns={columns}
          data={data?.data || []}
          isLoading={isLoading}
          searchPlaceholder="Search run logs"
          tableContentName="Run Logs"
          getRowId={(row: AutomationLog) => row.id}
          serverSidePaginationEnabled={true}
          pagination={{
            pageCount: Math.ceil((data?.pagination.totalCount || 0) / 10),
            currentPage: currentPage,
            onPageChange: setCurrentPage,
          }}
          searchEnabled={false}
        />
      </div>
      <LogViewerDialog
        isOpen={!!selectedLog}
        onClose={() => setSelectedLog(null)}
        logs={logs?.logs || [{ text: '', isError: false }].slice(0, 0)}
      />
    </>
  );
}
