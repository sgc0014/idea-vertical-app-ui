import { ColumnDef } from '@tanstack/react-table';
import { ArrowUpDown, MoreVertical, PencilLine, Trash2 } from 'lucide-react';
import { DataTable } from '@/components/ui/data-table';
import { Button } from '@/components/ui/button';
import Cell from '@/components/ui/table/select-cell/cell';
import Header from '@/components/ui/table/select-cell/header';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useState, useEffect, useMemo } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { Role } from '@/hooks/data-fetching/useRoles';
import { ExpandableTags } from '@/components/ui/expandable-tags';
import { fixedWidth } from '@/components/ui/table';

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
// Create columns function that accepts policies and groups data
const createColumns = (): ColumnDef<Role>[] => [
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
          Role Name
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
    accessorKey: 'users',
    header: () => <span className="text-text">Users</span>,
    cell: ({ row }) => {
      const users = row.getValue('users') as Array<{ id: string; name: string; avatar?: string }>;
      const userNames = users.map(user => user.name);
      return <ExpandableTags tags={userNames} maxDisplayTags={3} />;
    },
    size: 200,
    maxSize: 200,
    meta: fixedWidth(200),
  },
  {
    accessorKey: 'policies',
    header: () => <span className="text-text">Policies</span>,
    cell: ({ row }) => {
      const policies = row.getValue('policies') as Array<{ id: string; name: string }>;
      const policyNames = policies.map(policy => policy.name);
      return <ExpandableTags tags={policyNames} maxDisplayTags={3} />;
    },
    size: 200,
    maxSize: 200,
    meta: fixedWidth(200),
  },
  {
    accessorKey: 'groups',
    header: () => <span className="text-text">Groups</span>,
    cell: ({ row }) => {
      const groups = row.getValue('groups') as Array<{ id: string; name: string }>;
      const groupNames = groups.map(group => group.name);
      return <ExpandableTags tags={groupNames} maxDisplayTags={3} />;
    },
    size: 150,
    meta: fixedWidth(150),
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
    id: 'actions',
    cell: ({ row, table }) => <ActionsCell row={row} table={table} />,
    enableSorting: false,
    size: 80,
    meta: fixedWidth(80),
  },
];

// Separate component for actions cell that needs hooks
function ActionsCell({ row, table }: { row: any; table: any }) {
  const role = row.original;
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const { toast } = useToast();
  const { onEditRole, onDeleteRole } = table.options.meta as {
    onEditRole: (role: Role) => void;
    onDeleteRole: (roleId: string) => void;
  };

  const handleDelete = async () => {
    try {
      await onDeleteRole(role.id);
      toast({
        title: 'Success',
        description: 'Role deleted successfully',
      });
      setIsDeleteDialogOpen(false);
    } catch (error) {
      console.error('Failed to delete role', error);
      toast({
        title: 'Error',
        description: 'Failed to delete role',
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
            <DropdownMenuItem onClick={() => onEditRole(role)}>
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
        title="Delete Role?"
        description={`Are you sure you want to delete ${role.name}? This action cannot be undone.`}
        confirmText="Delete"
        confirmVariant="destructive"
      />
    </>
  );
}

interface RolesTableProps {
  roles: Role[];
  isLoading?: boolean;
  onSelectionChange?: (selectedRows: Role[]) => void;
  onEditRole: (role: Role) => void;
  onDeleteRole: (roleId: string) => void;
  onBulkDeleteRole?: (roleIds: string[]) => Promise<void>;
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
    users: string[];
    policies: string[];
    groups: string[];
  };
  onApplyServerSideFilters: (filters: {
    users: string[];
    policies: string[];
    groups: string[];
  }) => void;
  onClearServerSideFilters: () => void;
  userOptions: { id: string; name: string; avatar?: string }[];
  policyOptions: { id: string; name: string }[];
  groupOptions: { id: string; name: string }[];
}

type DataTableMeta = {
  onSelectionChange?: (selectedRows: Role[]) => void;
  onEditRole: (role: Role) => void;
  onDeleteRole: (roleId: string) => void;
  policiesData?: any;
  groupsData?: any;
};

export function RolesTable({
  roles,
  isLoading,
  onSelectionChange,
  onEditRole,
  onDeleteRole,
  onBulkDeleteRole,
  isBulkDeleting,
  pagination,
  searchQuery,
  onSearchChange,
  sortBy,
  sortOrder,
  onSortingChange,
  serverSideFilters,
  onApplyServerSideFilters,
  onClearServerSideFilters,
  userOptions,
  policyOptions,
  groupOptions,
}: RolesTableProps) {
  // Local filter state for dropdowns
  const [localUserIds, setLocalUserIds] = useState<string[]>(serverSideFilters.users);
  const [localPolicyIds, setLocalPolicyIds] = useState<string[]>(serverSideFilters.policies);
  const [localGroupIds, setLocalGroupIds] = useState<string[]>(serverSideFilters.groups);

  useEffect(() => {
    setLocalUserIds(serverSideFilters.users);
    setLocalPolicyIds(serverSideFilters.policies);
    setLocalGroupIds(serverSideFilters.groups);
  }, [serverSideFilters.users, serverSideFilters.policies, serverSideFilters.groups]);

  const handleApply = () => {
    onApplyServerSideFilters({
      users: localUserIds,
      policies: localPolicyIds,
      groups: localGroupIds,
    });
  };

  const handleClear = () => {
    setLocalUserIds([]);
    setLocalPolicyIds([]);
    setLocalGroupIds([]);
    onClearServerSideFilters();
  };

  // Memoize columns to prevent unnecessary re-renders
  const columns = useMemo(() => createColumns(), []);

  return (
    <div className="w-full">
      <DataTable
        columns={columns}
        data={roles}
        isLoading={isLoading}
        searchPlaceholder="Search for role"
        tableContentName="Role"
        meta={
          {
            onSelectionChange,
            onEditRole,
            onDeleteRole,
            policiesData: policyOptions,
            groupsData: groupOptions,
          } as DataTableMeta
        }
        getRowId={(row: Role) => row.id}
        filterSections={[
          {
            title: 'Users',
            options: userOptions.map(u => ({ label: u.name, value: u.id })),
            selectedOptions: localUserIds,
            onSelectionChange: setLocalUserIds,
          },
          {
            title: 'Policies',
            options: policyOptions.map(p => ({ label: p.name, value: p.id })),
            selectedOptions: localPolicyIds,
            onSelectionChange: setLocalPolicyIds,
          },
          {
            title: 'Groups',
            options: groupOptions.map(g => ({ label: g.name, value: g.id })),
            selectedOptions: localGroupIds,
            onSelectionChange: setLocalGroupIds,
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
        handleDelete={onBulkDeleteRole}
        isDeleting={isBulkDeleting}
      />
    </div>
  );
}
