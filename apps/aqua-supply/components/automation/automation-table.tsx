import { ColumnDef } from '@tanstack/react-table';
import {
  ArrowUpDown,
  CircleCheck,
  TriangleAlert,
  Pause,
  Play,
  CalendarOff,
  Calendar,
  Square,
  MoreVertical,
  Settings2,
  Trash2,
} from 'lucide-react';
import { DataTable } from '../ui/data-table';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { cn } from '@/lib/utils';
import Link from 'next/link';
import { Switch } from '@/components/ui/switch';
import { Automation } from '@/hooks/data-fetching/useAutomation';
import {
  useUpdateWorkflowStatus,
  useDeleteWorkflowById,
  useTriggerWorkflow,
  useCancelWorkflowExecution,
} from '@/hooks/data-fetching/useAutomation';
import { capitalizeFirstOnly } from '@/utilities/string';
import { Loader2 } from 'lucide-react';
import NotStartedSvg from '../../../public/images/notStartedSvg';
import WorkflowAutomationSvg from '../../../public/images/workflowAutomationSvg';
import PausedScheduleSvg from '@/components/icons/paused-schedule-svg';
import { useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import DeleteDialog from '@/components/ui/deleteDialog';
import { Row } from '@tanstack/table-core';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useQueryClient } from '@tanstack/react-query';
import DescriptionCard from '@/components/ui/table/description-card';
import { useRef } from 'react';
import { formatDateTime } from '@/lib/utils';
import { useAutomation } from '@/contexts/automation-context';
import { fixedWidth } from '@/components/ui/table';

// Custom component for automation name with description hover
const AutomationNameCell = ({ row }: { row: Row<Automation> }) => {
  const [showFullDescription, setShowFullDescription] = useState(false);
  const nameRef = useRef<HTMLDivElement>(null);
  const automation = row.original;

  return (
    <div className="relative">
      <div className="flex items-center gap-2">
        <WorkflowAutomationSvg width={16} height={16} className="text-text" />
        <Link href={`/dashboard/automation/${automation.id}`}>
          <div
            className="font-medium hover:underline hover:text-primary text-gray-900 max-w-[200px] truncate"
            ref={nameRef}
            onMouseEnter={() => setShowFullDescription(true)}
            onMouseLeave={() => setShowFullDescription(false)}
          >
            {automation.name}
          </div>
        </Link>
      </div>
      {showFullDescription && (
        <DescriptionCard
          content={
            <>
              <div className="font-medium">{automation.name}</div>
              <div>{automation.description}</div>
            </>
          }
        />
      )}
    </div>
  );
};

// Action Cell Component for individual row actions
const ActionsCell = ({ row }: { row: Row<Automation> }) => {
  const { toast } = useToast();
  const [isDeleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  const { mutateAsync: deleteWorkflow, isPending: isDeleting } = useDeleteWorkflowById();

  const workflow = row.original;

  if (!workflow) {
    return null;
  }

  const handleDelete = async () => {
    try {
      const response = await deleteWorkflow(workflow.id);
      if (response?.status_code === 200) {
        toast({
          title: 'Automation deleted successfully',
        });
      } else {
        toast({
          title: 'Error while deleting',
          description: response?.message || 'An unexpected error occurred',
          variant: 'destructive',
        });
      }
      setDeleteDialogOpen(false);
    } catch (error) {
      toast({
        title: 'Error while deleting',
        description: (error as Error).message,
        variant: 'destructive',
      });
    }
  };

  return (
    <>
      <DropdownMenu open={isDropdownOpen} onOpenChange={setIsDropdownOpen}>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            className={cn(
              'h-8 w-8 p-0 opacity-0 group-hover:opacity-100',
              row.getIsSelected() && 'opacity-100'
            )}
          >
            <span className="sr-only">Open menu</span>
            <MoreVertical className="h-4 w-4 text-text" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-[160px]">
          <DropdownMenuItem
            onClick={() => (window.location.href = `/dashboard/automation/${workflow.id}`)}
            className="gap-2"
          >
            <Settings2 />
            <span>Edit</span>
          </DropdownMenuItem>
          <DropdownMenuItem
            className="text-error gap-2"
            onClick={() => {
              setDeleteDialogOpen(true);
              setIsDropdownOpen(false);
            }}
          >
            <Trash2 />
            <span>Delete</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <DeleteDialog
        tableContentName="Automation"
        nameToDelete={workflow.name}
        isDeleteDialogOpen={isDeleteDialogOpen}
        setIsDeleteDialogOpen={setDeleteDialogOpen}
        handleDelete={handleDelete}
        isDeleting={isDeleting}
      />
    </>
  );
};

// Add a component for the action cell with execution functionality
function ActionCell({ row }: { row: Row<Automation> }) {
  const triggerWorkflow = useTriggerWorkflow();
  const queryClient = useQueryClient();
  const { handleTriggerExecution } = useAutomation();
  const { toast } = useToast();
  const status = row.getValue('last_execution_status') as string;
  const automationId = row.original.id;
  const automationName = row.original.name;
  const isRunning = status?.toLowerCase() === 'running';
  const isPending = triggerWorkflow.isPending;

  // Custom execution handler without using context
  const handleRunWorkflow = async () => {
    // Only prevent running if already running or pending
    if (isRunning || isPending) {
      return;
    }

    try {
      await handleTriggerExecution(automationId);
      // Refresh the workflow list to update status
      queryClient.invalidateQueries({ queryKey: ['workflows'] });

      // Show success toast
      toast({
        title: 'Automation execution started',
        description: `${automationName} is now running`,
      });
    } catch (error) {
      console.error('Failed to trigger automation:', error);

      // Show error toast
      toast({
        title: 'Failed to trigger automation',
        description: error instanceof Error ? error.message : 'An unexpected error occurred',
        variant: 'destructive',
      });
    }
  };

  // Import the hook at the top of the file
  const cancelExecution = useCancelWorkflowExecution();
  const [isCancelling, setIsCancelling] = useState(false);

  // Handle stop workflow
  const handleStopWorkflow = async () => {
    // Get the execution ID from the row data
    const executionId = row.original.workflow_execution_id;

    if (!executionId) {
      toast({
        title: 'Error',
        description: 'No active execution found for this automation',
        variant: 'destructive',
      });
      return;
    }

    setIsCancelling(true);
    try {
      await cancelExecution.mutateAsync(executionId);
      toast({
        title: 'Success',
        description: 'Automation execution cancelled successfully',
      });
    } catch (error) {
      console.error('Error cancelling automation:', error);
      toast({
        title: 'Error',
        description:
          error instanceof Error ? error.message : 'Failed to cancel automation execution',
        variant: 'destructive',
      });
    } finally {
      setIsCancelling(false);
    }
  };

  // Determine if any operation is in progress
  const isOperationInProgress = isPending || isCancelling;

  return (
    <Button
      variant="ghost"
      className="pl-0 text-gray-700 p-4 border border-gray-200 rounded-md"
      size="icon"
      onClick={isRunning ? handleStopWorkflow : handleRunWorkflow}
      disabled={isOperationInProgress} // Only disable during operations
      title={isRunning ? 'Stop automation' : 'Run automation'}
    >
      {isOperationInProgress ? (
        <Loader2 className="h-5 w-5 animate-spin text-primary" />
      ) : isRunning ? (
        <Square className="h-5 w-5 text-error" />
      ) : (
        <Play className="h-5 w-5" />
      )}
    </Button>
  );
}

const StatusCell = ({ row }: { row: Row<Automation> }) => {
  const workflow = row.original;
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const updateWorkflowStatus = useUpdateWorkflowStatus(workflow.id);

  const handleStatusChange = async (checked: boolean) => {
    // Update local state immediately for responsive UI
    const newStatus = checked ? 'active' : 'inactive';
    try {
      const response = await updateWorkflowStatus.mutateAsync({ status: newStatus });

      if (response?.status_code === 200) {
        // Refresh the workflow list
        queryClient.invalidateQueries({ queryKey: ['workflows'] });
        toast({
          title: `Automation ${checked ? 'started' : 'stopped'} successfully`,
          description: `${workflow.name} is now ${checked ? 'active' : 'inactive'}`,
        });
      } else {
        // Show error toast
        toast({
          title: 'Failed to update automation status',
          description: response?.message || 'An unexpected error occurred',
          variant: 'destructive',
        });
      }
    } catch (error) {
      // Revert local state on error
      console.error('Error updating automation status:', error);
      toast({
        title: 'Failed to update automation status',
        description: error instanceof Error ? error.message : 'An unexpected error occurred',
        variant: 'destructive',
      });
    }
  };

  return (
    <div className="flex items-center text-text">
      <Switch
        checked={row.getValue('status') === 'active'}
        onCheckedChange={handleStatusChange}
        disabled={updateWorkflowStatus.isPending}
      />
    </div>
  );
};

export const columns: ColumnDef<Automation>[] = [
  {
    id: 'select',
    header: ({ table }) => (
      <Checkbox
        className={cn(
          'mt-1 opacity-0 group-hover:opacity-100',
          table.getIsAllPageRowsSelected() && 'opacity-100'
        )}
        checked={
          table.getIsAllPageRowsSelected() || (table.getIsSomePageRowsSelected() && 'indeterminate')
        }
        onCheckedChange={value => table.toggleAllPageRowsSelected(!!value)}
        aria-label="Select all"
      />
    ),
    cell: ({ row }) => (
      <Checkbox
        checked={row.getIsSelected()}
        onCheckedChange={value => row.toggleSelected(!!value)}
        aria-label="Select row"
        className={cn(
          'mt-1 opacity-0 group-hover:opacity-100',
          row.getIsSelected() && 'opacity-100'
        )}
      />
    ),
    enableSorting: false,
    enableHiding: false,
    size: 40,
    meta: fixedWidth(40),
  },
  {
    accessorKey: 'name',
    header: ({ column }) => (
      <Button
        variant="ghost"
        className="pl-0 text-gray-700 hover:bg-transparent"
        onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
      >
        Name
        <ArrowUpDown className="ml-2 h-4 w-4" />
      </Button>
    ),
    cell: ({ row }) => <AutomationNameCell row={row} />,
    size: 140,
    meta: fixedWidth(140),
  },
  {
    accessorKey: 'next_execution',
    header: () => <div className="pl-0 text-gray-700">Next Execution</div>,
    cell: ({ row }) => {
      const status = row.getValue('last_execution_status') as string;
      const value = row.getValue('next_execution')
        ? new Date(row.getValue('next_execution'))
        : null;

      return (
        <div className="flex items-center gap-2 text-text">
          {status === 'paused' ? (
            <PausedScheduleSvg className="w-3.5 h-3.5 text-text" />
          ) : value ? (
            <Calendar className="w-3.5 h-3.5 text-text" />
          ) : (
            <CalendarOff className="w-3.5 h-3.5 text-text" />
          )}
          {value
            ? value.toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'short',
                day: 'numeric',
                hour: 'numeric',
                minute: '2-digit',
                hour12: true,
              })
            : 'UnScheduled'}
        </div>
      );
    },
    size: 120,
    meta: fixedWidth(120),
  },
  {
    accessorKey: 'last_execution_status',
    header: () => <div className="pl-0 text-gray-700">Last Execution</div>,
    cell: ({ row }) => {
      const status = row.getValue('last_execution_status') as string;
      const lastExecuted = row.original.last_executed;
      const formattedDate = formatDateTime(lastExecuted);
      return (
        <div className="flex flex-col text-text font-medium">
          <div className="flex items-center gap-2">
            {status?.toLowerCase() === 'completed' ? (
              <>
                <CircleCheck size={14} className="text-success" />
                {status ? capitalizeFirstOnly(status) : 'Completed'}
              </>
            ) : status?.toLowerCase() === 'failed' || status?.toLowerCase() === 'error' ? (
              <>
                <TriangleAlert size={14} className="text-error" />
                {status ? capitalizeFirstOnly(status) : 'Failed'}
              </>
            ) : status?.toLowerCase() === 'running' ? (
              <>
                <Loader2 size={14} className="text-secondary animate-spin" strokeWidth={3} />
                {status ? capitalizeFirstOnly(status) : 'Running'}
              </>
            ) : status?.toLowerCase() === 'cancelled' ? (
              <>
                <Pause size={14} className="text-text" />
                {status ? capitalizeFirstOnly(status) : 'Cancelled'}
              </>
            ) : (
              <>
                <NotStartedSvg className="w-3.5 h-3.5 text-text" />
                {status ? capitalizeFirstOnly(status) : 'Not Started'}
              </>
            )}
          </div>
          {formattedDate && (
            <div className="text-xs text-text/80 font-normal mt-0.5">{formattedDate}</div>
          )}
        </div>
      );
    },
    size: 120,
    meta: fixedWidth(120),
  },
  {
    accessorKey: 'last_modified',
    header: ({ column }) => (
      <Button
        variant="ghost"
        className="pl-0 text-gray-700 hover:bg-transparent"
        onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
      >
        Last Modified
        <ArrowUpDown className="ml-2 h-4 w-4" />
      </Button>
    ),
    cell: ({ row }) => {
      const date = new Date(row.getValue('last_modified'));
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
    accessorKey: 'status',
    header: () => <div className="pl-0 text-gray-700">Status</div>,
    cell: ({ row }) => <StatusCell row={row} />,
    size: 80,
    meta: fixedWidth(80),
  },
  {
    id: 'action',
    header: () => <div className="pl-0 text-gray-700">Action</div>,
    cell: ({ row }) => <ActionCell row={row} />,
    size: 60,
    meta: fixedWidth(60),
  },
  {
    id: 'actions',
    cell: ({ row }) => <ActionsCell row={row} />,
    size: 60,
    meta: fixedWidth(60),
  },
];

export interface AutomationTableProps {
  data: Automation[];
  isLoading: boolean;
  pagination: {
    pageCount: number;
    currentPage: number;
    onPageChange: (page: number) => void;
  };
  searchQuery: string;
  onSearchChange: (search: string) => void;
  sortBy: string;
  sortOrder: 'asc' | 'desc';
  onSortingChange: (column: string, order: 'asc' | 'desc') => void;
  handleDelete: (ids: string[]) => Promise<void>;
  isDeleting: boolean;
}

export function AutomationTable({
  data,
  isLoading,
  pagination,
  searchQuery,
  onSearchChange,
  sortBy,
  sortOrder,
  onSortingChange,
  handleDelete,
  isDeleting,
}: AutomationTableProps) {
  return (
    <div>
      <DataTable
        columns={columns}
        data={data}
        isLoading={isLoading}
        searchPlaceholder="Search for automation"
        tableContentName="Automation"
        serverSidePaginationEnabled={true}
        pagination={pagination}
        handleDelete={handleDelete}
        isDeleting={isDeleting}
        getRowId={(row: Automation) => row.id}
        searchQuery={searchQuery}
        onSearchChange={onSearchChange}
        sortBy={sortBy}
        sortOrder={sortOrder}
        onSortingChange={onSortingChange}
      />
    </div>
  );
}
