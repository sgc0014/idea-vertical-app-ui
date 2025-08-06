import { ColumnDef } from '@tanstack/react-table';
import { ArrowUpDown, MoreVertical, PencilLine, Trash2 } from 'lucide-react';
import { DataTable } from '@/components/ui/data-table';
import { Button } from '@/components/ui/button';
import Cell from '@/components/ui/table/select-cell/cell';
import Header from '@/components/ui/table/select-cell/header';
import { Checkbox } from '@/components/ui/checkbox';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { AVAILABLE_ACTIONS } from '@/hooks/data-fetching/usePolicies';
import { ExpandableTags } from '@/components/ui/expandable-tags';
import { fixedWidth } from '@/components/ui/table';

interface Policy {
  id: string;
  name: string;
  description: string;
  resource_entity: { id: string; name: string };
  entity_type: 'agent' | 'workflow' | 'dashboard' | 'knowledge_base';
  actions: string[];
  roles: Array<{ id: string; name: string }>;
  last_modified: string;
}

interface ConfirmationDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmText: string;
  confirmVariant?: 'destructive' | 'default';
}

function ConfirmationDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmText,
  confirmVariant = 'default',
}: ConfirmationDialogProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{description}</DialogDescription>
        <div className="flex justify-end gap-3 mt-4">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button variant={confirmVariant} onClick={onConfirm}>
            {confirmText}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// Separate components for cells that need hooks
function ActionsCell({ row, table }: { row: any; table: any }) {
  const [localActions, setLocalActions] = useState(
    row.original.actions?.map((a: string) => a.toLowerCase()) || []
  );
  const { onEditPolicy } = table.options.meta as {
    onEditPolicy: (policy: Policy) => void;
  };

  // Update local state when row data changes
  useEffect(() => {
    setLocalActions(row.original.actions?.map((a: string) => a.toLowerCase()) || []);
  }, [row.original.actions]);

  const handleActionToggle = async (action: string, checked: boolean) => {
    const policy = row.original;
    const actionLower = action.toLowerCase();
    const newActions = checked
      ? [...localActions, actionLower]
      : localActions.filter((a: string) => a !== actionLower);

    try {
      // Update backend first
      await onEditPolicy({
        ...policy,
        actions: newActions,
      });

      // Only update local state if backend update succeeds
      setLocalActions(newActions);
    } catch (error) {
      // If backend update fails, don't update local state
      console.error('Failed to update policy actions:', error);
    }
  };

  return (
    <div className="flex flex-wrap gap-1">
      {AVAILABLE_ACTIONS.map(action => (
        <div key={action} className="flex items-center gap-2 min-w-[70px]">
          <Checkbox
            checked={localActions.includes(action.toLowerCase())}
            onCheckedChange={checked => handleActionToggle(action, checked as boolean)}
            className="h-4 w-4 rounded-sm border-gray-300 data-[state=checked]:bg-primary data-[state=checked]:border-primary"
          />
          <span className="text-sm capitalize text-text">{action}</span>
        </div>
      ))}
    </div>
  );
}

function ManualActionsCell({ row, table }: { row: any; table: any }) {
  const policy = row.original;
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const { toast } = useToast();
  const { onEditPolicy, onDeletePolicy } = table.options.meta as {
    onEditPolicy: (policy: Policy) => void;
    onDeletePolicy: (policyId: string) => void;
  };

  const handleDelete = async () => {
    try {
      await onDeletePolicy(policy.id);
      toast({
        title: 'Success',
        description: 'Policy deleted successfully',
      });
      setIsDeleteDialogOpen(false);
    } catch (error) {
      console.error('Failed to delete policy', error);
      toast({
        title: 'Error',
        description: 'Failed to delete policy',
        variant: 'destructive',
      });
    }
  };

  return (
    <>
      <div className="opacity-0 group-hover:opacity-100">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="h-8 w-8 p-0">
              <span className="sr-only">Open menu</span>
              <MoreVertical className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => onEditPolicy(policy)}>
              <PencilLine className="h-4 w-4 mr-2" />
              Edit
            </DropdownMenuItem>
            <DropdownMenuItem
              className="text-destructive focus:text-destructive"
              onClick={() => setIsDeleteDialogOpen(true)}
            >
              <Trash2 className="h-4 w-4 mr-2" />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <ConfirmationDialog
        isOpen={isDeleteDialogOpen}
        onClose={() => setIsDeleteDialogOpen(false)}
        onConfirm={handleDelete}
        title="Delete Policy?"
        description={`Are you sure you want to delete ${policy.name}? This action cannot be undone.`}
        confirmText="Delete"
        confirmVariant="destructive"
      />
    </>
  );
}

export const columns: ColumnDef<Policy>[] = [
  {
    id: 'select',
    header: ({ table }) => <Header table={table} />,
    cell: ({ row }) => <Cell row={row} />,
    enableSorting: false,
    enableHiding: false,
    size: 50,
    meta: { ...fixedWidth(50) },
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
          Policy Name
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      );
    },
    cell: ({ row }) => {
      return (
        <div className="flex flex-col">
          <span className="font-medium text-text">{row.getValue('name')}</span>
          <span className="text-sm text-muted-foreground">{row.original.description}</span>
        </div>
      );
    },
    size: 200,
    meta: fixedWidth(200),
  },
  {
    accessorKey: 'resource_entity',
    header: () => <span className="text-text">Resource</span>,
    cell: ({ row }) => {
      const resourceEntity = row.getValue('resource_entity') as { id: string; name: string };
      return <span className="text-text">{resourceEntity.name}</span>;
    },
    size: 150,
    meta: fixedWidth(150),
  },
  {
    accessorKey: 'actions',
    header: () => <span className="text-text">Actions</span>,
    cell: ({ row, table }) => <ActionsCell row={row} table={table} />,
    size: 200,
    meta: fixedWidth(200),
  },
  {
    accessorKey: 'roles',
    header: () => <span className="text-text">Roles</span>,
    cell: ({ row }) => {
      const roleIds = row.getValue('roles') as Array<{ id: string; name: string }>;

      // Extract role names directly from role objects
      const roleNames = roleIds.map((role: { id: string; name: string }) => role.name);

      return <ExpandableTags tags={roleNames} maxDisplayTags={3} />;
    },
    size: 250,
    maxSize: 250,
    meta: fixedWidth(250),
  },
  {
    accessorKey: 'last_modified',
    header: ({ column }) => {
      return (
        <Button
          className="pl-0 hover:bg-transparent"
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
        >
          Last Modified
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      );
    },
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
            hour12: false,
          })}
        </div>
      );
    },
    size: 200,
    meta: fixedWidth(200),
  },
  {
    id: 'manual-actions',
    cell: ({ row, table }) => <ManualActionsCell row={row} table={table} />,
    enableSorting: false,
    size: 100,
    meta: fixedWidth(100),
  },
];

interface PoliciesTableProps {
  policies: Policy[];
  isLoading?: boolean;
  onSelectionChange?: (selectedRows: Policy[]) => void;
  onUpdatePolicy: (id: string, data: Partial<Policy>) => void;
  onEditPolicy: (policy: Policy) => void;
  onDeletePolicy: (policyId: string) => void;
  onBulkDeletePolicy?: (policyIds: string[]) => Promise<void>;
  isBulkDeleting?: boolean;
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
  // Server-side filter props
  serverSideFilters: {
    resource_entity: string[];
    actions: string[];
    roles: string[];
  };
  onApplyServerSideFilters: (filters: {
    resource_entity: string[];
    actions: string[];
    roles: string[];
  }) => void;
  onClearServerSideFilters: () => void;
  resourceOptions: { id: string; name: string }[];
  roleOptions: { id: string; name: string }[];
  actionOptions: string[];
}

type DataTableMeta = {
  onSelectionChange?: (selectedRows: Policy[]) => void;
  onEditPolicy: (policy: Policy) => void;
  onDeletePolicy: (policyId: string) => void;
  rolesData?: any;
};

export function PoliciesTable({
  policies,
  isLoading,
  onSelectionChange,
  onEditPolicy,
  onDeletePolicy,
  onBulkDeletePolicy,
  isBulkDeleting,
  rolesData,
  pagination,
  searchQuery,
  onSearchChange,
  sortBy,
  sortOrder,
  onSortingChange,
  serverSideFilters,
  onApplyServerSideFilters,
  onClearServerSideFilters,
  resourceOptions,
  roleOptions,
  actionOptions,
}: PoliciesTableProps & { rolesData?: any }) {
  // Local filter state for dropdowns
  const [localResourceIds, setLocalResourceIds] = useState<string[]>(
    serverSideFilters.resource_entity
  );
  const [localActionIds, setLocalActionIds] = useState<string[]>(serverSideFilters.actions);
  const [localRoleIds, setLocalRoleIds] = useState<string[]>(serverSideFilters.roles);

  useEffect(() => {
    setLocalResourceIds(serverSideFilters.resource_entity);
    setLocalActionIds(serverSideFilters.actions);
    setLocalRoleIds(serverSideFilters.roles);
  }, [serverSideFilters.resource_entity, serverSideFilters.actions, serverSideFilters.roles]);

  const handleApply = () => {
    onApplyServerSideFilters({
      resource_entity: localResourceIds,
      actions: localActionIds,
      roles: localRoleIds,
    });
  };

  const handleClear = () => {
    setLocalResourceIds([]);
    setLocalActionIds([]);
    setLocalRoleIds([]);
    onClearServerSideFilters();
  };

  return (
    <div className="w-full">
      <DataTable
        columns={columns}
        data={policies}
        isLoading={isLoading}
        searchPlaceholder="Search for policy"
        tableContentName="Policy"
        meta={
          {
            onSelectionChange,
            onEditPolicy,
            onDeletePolicy,
            rolesData,
          } as DataTableMeta
        }
        getRowId={(row: Policy) => row.id}
        filterSections={[
          {
            title: 'Resource Entity',
            options: resourceOptions.map(r => ({ label: r.name, value: r.id })),
            selectedOptions: localResourceIds,
            onSelectionChange: setLocalResourceIds,
          },
          {
            title: 'Actions',
            options: actionOptions.map(a => ({ label: a.toLowerCase(), value: a.toLowerCase() })),
            selectedOptions: localActionIds,
            onSelectionChange: setLocalActionIds,
          },
          {
            title: 'Roles',
            options: roleOptions.map(r => ({ label: r.name, value: r.id })),
            selectedOptions: localRoleIds,
            onSelectionChange: setLocalRoleIds,
          },
        ]}
        onApplyFilters={handleApply}
        onClearFilters={handleClear}
        serverSidePaginationEnabled={!!pagination}
        pagination={pagination}
        searchQuery={searchQuery}
        onSearchChange={onSearchChange}
        sortBy={sortBy}
        sortOrder={sortOrder}
        onSortingChange={onSortingChange}
        handleDelete={onBulkDeletePolicy}
        isDeleting={isBulkDeleting}
      />
    </div>
  );
}
