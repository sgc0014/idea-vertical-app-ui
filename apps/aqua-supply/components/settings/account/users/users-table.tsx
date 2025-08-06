import { ColumnDef } from '@tanstack/react-table';
import {
  ArrowUpDown,
  CircleCheck,
  CircleX,
  MoreVertical,
  Trash2,
  PencilLine,
  UserX,
} from 'lucide-react';
import { DataTable } from '@/components/ui/data-table';
import { Button } from '@/components/ui/button';
import Cell from '@/components/ui/table/select-cell/cell';
import Header from '@/components/ui/table/select-cell/header';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useCallback, useState, useEffect } from 'react';
import { useAccount } from '@/contexts/account-context';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { useUpdateUser, useDeleteUser } from '@/hooks/data-fetching/useUsers';
import { useRoles } from '@/hooks/data-fetching/useRoles';
import { useGroups } from '@/hooks/data-fetching/useGroups';
import { ExpandableTags } from '@/components/ui/expandable-tags';
import { fixedWidth } from '@/components/ui/table';
import type { User } from '@/hooks/data-fetching/useUsers';

// Separate components for cells that need hooks
function GroupsCell({ user }: { user: User }) {
  const { setIsAddUserPanelOpen, setSelectedUser } = useAccount();
  const groups = user.groups || [];
  const handleAddClick = () => {
    setSelectedUser(user);
    setIsAddUserPanelOpen(true);
  };
  return (
    <ExpandableTags
      tags={groups.map(g => ({ id: g.id, label: g.name }))}
      maxDisplayTags={2}
      onAddClick={handleAddClick}
      addButtonText="Groups"
    />
  );
}

function RolesCell({ user }: { user: User }) {
  const { setIsAddUserPanelOpen, setSelectedUser } = useAccount();
  const roles = user.roles || [];
  const handleAddClick = () => {
    setSelectedUser(user);
    setIsAddUserPanelOpen(true);
  };
  return (
    <ExpandableTags
      tags={roles.map(r => ({ id: r.id, label: r.name }))}
      maxDisplayTags={2}
      onAddClick={handleAddClick}
      addButtonText="Roles"
    />
  );
}

function ActionsCell({ user }: { user: User }) {
  const { setIsAddUserPanelOpen, setSelectedUser } = useAccount();
  const isActive = user.status === 'Active';
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isStatusDialogOpen, setIsStatusDialogOpen] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const { mutateAsync: updateUser } = useUpdateUser();
  const { mutateAsync: deleteUser, isPending: isDeletingUser } = useDeleteUser();
  const { toast } = useToast();

  const handleEdit = () => {
    setSelectedUser(user);
    setIsAddUserPanelOpen(true);
  };

  const handleStatusChange = async () => {
    setIsUpdatingStatus(true);
    try {
      await updateUser({
        id: user.id,
        data: { status: isActive ? 'Inactive' : 'Active' },
      });
      toast({
        title: 'Success',
        description: `User ${isActive ? 'suspended' : 'activated'} successfully`,
      });
      setIsStatusDialogOpen(false);
    } catch (error) {
      console.error(error);
      toast({
        title: 'Error',
        description: `Failed to ${isActive ? 'suspend' : 'activate'} user`,
        variant: 'destructive',
      });
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handleDelete = async () => {
    try {
      await deleteUser(user.id);
      toast({
        title: 'Success',
        description: 'User deleted successfully',
      });
      setIsDeleteDialogOpen(false);
    } catch (error) {
      console.error(error);
      toast({
        title: 'Error',
        description: 'Failed to delete user',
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
            <DropdownMenuItem onClick={handleEdit}>
              <PencilLine className="h-4 w-4 mr-2" />
              Edit
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setIsStatusDialogOpen(true)}>
              <UserX className="h-4 w-4 mr-2" />
              {isActive ? 'Suspend' : 'Activate'}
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
        isOpen={isStatusDialogOpen}
        onClose={() => setIsStatusDialogOpen(false)}
        onConfirm={handleStatusChange}
        title={isActive ? 'Suspend User?' : 'Activate User?'}
        description={
          isActive
            ? `Are you sure you want to suspend ${user.full_name}? They will lose access to the system until reactivated.`
            : `Are you sure you want to activate ${user.full_name}? They will regain access to the system.`
        }
        confirmText={isActive ? 'Suspend' : 'Activate'}
        confirmVariant={isActive ? 'destructive' : 'default'}
        isLoading={isUpdatingStatus}
      />

      <ConfirmationDialog
        isOpen={isDeleteDialogOpen}
        onClose={() => setIsDeleteDialogOpen(false)}
        onConfirm={handleDelete}
        title="Delete User?"
        description={`Are you sure you want to delete ${user.full_name}? This action cannot be undone and will permanently remove their account and all associated data.`}
        confirmText="Delete"
        confirmVariant="destructive"
        isLoading={isDeletingUser}
      />
    </>
  );
}

interface ConfirmationDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmText: string;
  confirmVariant?: 'destructive' | 'default';
  isLoading?: boolean;
}

function ConfirmationDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmText,
  confirmVariant = 'default',
  isLoading = false,
}: ConfirmationDialogProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{description}</DialogDescription>
        <div className="flex justify-end gap-3 mt-4">
          <Button variant="outline" onClick={onClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button
            variant={confirmVariant}
            onClick={onConfirm}
            isLoading={isLoading}
            disabled={isLoading}
          >
            {confirmText}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export const columns: ColumnDef<User>[] = [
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
          User Details
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      );
    },
    cell: ({ row }) => {
      return (
        <div className="flex items-center gap-3">
          <Avatar className="h-8 w-8 flex-shrink-0">
            <AvatarImage src={row.original.profile_image_url} />
            <AvatarFallback className="text-text">
              {row.original.full_name.charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div className="flex flex-col min-w-0 flex-1">
            <span className="font-medium text-gray-900 truncate" title={row.original.full_name}>
              {row.original.full_name}
            </span>
            <span className="text-sm text-gray-500 truncate" title={row.original.email}>
              {row.original.email}
            </span>
          </div>
        </div>
      );
    },
    size: 200,
    meta: fixedWidth(200),
  },
  {
    accessorKey: 'groups',
    header: () => <span className="text-text">Groups</span>,
    cell: ({ row }) => <GroupsCell user={row.original} />,
    size: 200,
    maxSize: 200,
    meta: fixedWidth(200),
  },
  {
    accessorKey: 'roles',
    header: () => <span className="text-text">Roles</span>,
    cell: ({ row }) => <RolesCell user={row.original} />,
    size: 200,
    maxSize: 200,
    meta: fixedWidth(200),
  },
  {
    accessorKey: 'status',
    header: () => <span className="text-text">Status</span>,
    cell: ({ row }) => {
      const status = row.getValue('status') as string;
      return (
        <div className="flex items-center text-text">
          {status === 'Active' ? (
            <>
              <CircleCheck size={14} className="text-success" />
              <span className="text-sm ml-1">{status}</span>
            </>
          ) : (
            <>
              <CircleX size={14} className="text-text" />
              <span className="text-sm ml-1">{status}</span>
            </>
          )}
        </div>
      );
    },
    size: 120,
    meta: fixedWidth(120),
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
        <div className="text-sm text-gray-700">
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
    cell: ({ row }) => <ActionsCell user={row.original} />,
    enableSorting: false,
    size: 100,
    meta: fixedWidth(100),
  },
];

interface UsersTableProps {
  users: User[];
  isLoading?: boolean;
  onSelectionChange?: (selectedRows: User[]) => void;
  onUpdateUser: (
    id: string,
    data: {
      first_name?: string;
      last_name?: string;
      groups?: string[];
      roles?: string[];
      status?: 'Active' | 'Inactive';
    }
  ) => void;
  onDeleteUser: (userId: string) => void;
  onBulkDeleteUser: (userIds: string[]) => Promise<void>;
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
    groups: string[];
    roles: string[];
  };
  onApplyServerSideFilters: (filters: { groups: string[]; roles: string[] }) => void;
  onClearServerSideFilters: () => void;
}

export function UsersTable({
  users,
  isLoading,
  onSelectionChange,
  onBulkDeleteUser,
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
}: UsersTableProps) {
  const handleSelectionChange = useCallback(
    (selectedRows: User[]) => {
      onSelectionChange?.(selectedRows);
    },
    [onSelectionChange]
  );

  const { data: rolesData } = useRoles();
  const { data: groupsData } = useGroups();

  // Local filter state for dropdowns
  const [localGroupIds, setLocalGroupIds] = useState<string[]>(serverSideFilters.groups);
  const [localRoleIds, setLocalRoleIds] = useState<string[]>(serverSideFilters.roles);

  useEffect(() => {
    setLocalGroupIds(serverSideFilters.groups);
    setLocalRoleIds(serverSideFilters.roles);
  }, [serverSideFilters.groups, serverSideFilters.roles]);

  const handleApply = () => {
    onApplyServerSideFilters({
      groups: localGroupIds,
      roles: localRoleIds,
    });
  };

  const handleClear = () => {
    setLocalGroupIds([]);
    setLocalRoleIds([]);
    onClearServerSideFilters();
  };

  return (
    <div className="w-full">
      <DataTable
        columns={columns}
        data={users}
        isLoading={isLoading}
        searchPlaceholder="Search for username or email"
        tableContentName="User"
        meta={{
          onSelectionChange: handleSelectionChange,
        }}
        handleDelete={onBulkDeleteUser}
        getRowId={(row: User) => row.id}
        isDeleting={isBulkDeleting}
        filterSections={[
          {
            title: 'Groups',
            options: (groupsData?.data || []).map(g => ({ label: g.name, value: g.id })),
            selectedOptions: localGroupIds,
            onSelectionChange: setLocalGroupIds,
          },
          {
            title: 'Roles',
            options: (rolesData?.data || []).map(r => ({ label: r.name, value: r.id })),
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
      />
    </div>
  );
}
