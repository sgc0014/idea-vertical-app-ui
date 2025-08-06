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
import { useState, useMemo } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { Group } from '@/hooks/data-fetching/useGroups';
import { ExpandableTags } from '@/components/ui/expandable-tags';
import { fixedWidth } from '@/components/ui/table';

// Separate component for actions cell that needs hooks
function ActionsCell({
  group,
  onEditGroup,
  onDeleteGroup,
}: {
  group: Group;
  onEditGroup: (group: Group) => void;
  onDeleteGroup: (groupId: string) => Promise<void>;
}) {
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const { toast } = useToast();

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      await onDeleteGroup(group.id);
      toast({
        title: 'Success',
        description: 'Group deleted successfully',
      });
      setIsDeleteDialogOpen(false);
    } catch (error) {
      console.error(error);
      toast({
        title: 'Error',
        description: 'Failed to delete group',
        variant: 'destructive',
      });
    } finally {
      setIsDeleting(false);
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
            <DropdownMenuItem onClick={() => onEditGroup(group)}>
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
        title="Delete Group?"
        description={`Are you sure you want to delete ${group.name}? This action cannot be undone.`}
        confirmText="Delete"
        confirmVariant="destructive"
        isLoading={isDeleting}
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
            disabled={isLoading}
            isLoading={isLoading}
          >
            {confirmText}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export const columns: ColumnDef<Group>[] = [
  {
    id: 'select',
    header: ({ table }) => <Header table={table} />,
    cell: ({ row }) => <Cell row={row} />,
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
    cell: ({ row }) => {
      return <span className="font-medium text-gray-900">{row.original.name}</span>;
    },
    size: 160,
    meta: fixedWidth(160),
  },
  {
    accessorKey: 'users',
    header: () => <span className="text-text">Users</span>,
    cell: ({ row }) => {
      const users = row.original.users || [];
      const userTags = users.map(user => ({
        id: user.id,
        label: user.name,
        imageUrl: user.profile_image_url,
      }));
      return <ExpandableTags tags={userTags} maxDisplayTags={3} showAvatars />;
    },
    size: 200,
    meta: fixedWidth(200),
  },
  {
    accessorKey: 'roles',
    header: () => <span className="text-text">Roles</span>,
    cell: ({ row }) => {
      const roles = row.getValue('roles') as { id: string; name: string }[];
      const roleTags = roles.map(role => ({
        id: role.id,
        label: role.name,
      }));
      return <ExpandableTags tags={roleTags} maxDisplayTags={3} />;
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
      const dateString = row.getValue('last_modified') as string;
      const date = new Date(dateString);
      if (isNaN(date.getTime())) {
        return <div className="text-sm text-gray-500">N/A</div>;
      }
      return (
        <div className="text-sm text-gray-700">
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
    cell: ({ row, table }) => {
      const { onEditGroup, onDeleteGroup } = table.options.meta as {
        onEditGroup: (group: Group) => void;
        onDeleteGroup: (groupId: string) => Promise<void>;
      };
      return (
        <ActionsCell group={row.original} onEditGroup={onEditGroup} onDeleteGroup={onDeleteGroup} />
      );
    },
    enableSorting: false,
    size: 100,
    meta: fixedWidth(100),
  },
];

interface GroupsTableProps {
  groups: Group[];
  isLoading?: boolean;
  onSelectionChange?: (selectedRows: Group[]) => void;
  onEditGroup: (group: Group) => void;
  onDeleteGroup: (groupId: string) => void;
  onBulkDeleteGroup?: (groupIds: string[]) => Promise<void>;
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
    roles: string[];
  };
  onApplyServerSideFilters: (filters: { users: string[]; roles: string[] }) => void;
  onClearServerSideFilters: () => void;
  userOptions: { id: string; name: string; avatar?: string }[];
  roleOptions: { id: string; name: string }[];
}

type DataTableMeta = {
  onSelectionChange?: (selectedRows: Group[]) => void;
  onEditGroup: (group: Group) => void;
  onDeleteGroup: (groupId: string) => void;
};

export function GroupsTable({
  groups,
  isLoading,
  onSelectionChange,
  onEditGroup,
  onDeleteGroup,
  onBulkDeleteGroup,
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
  roleOptions,
}: GroupsTableProps) {
  // Compute initial filter state using useMemo to prevent re-initialization
  const initialUserIds = useMemo(() => serverSideFilters.users, [serverSideFilters.users]);
  const initialRoleIds = useMemo(() => serverSideFilters.roles, [serverSideFilters.roles]);

  // Local filter state for dropdowns - initialize with computed values
  const [localUserIds, setLocalUserIds] = useState<string[]>(initialUserIds);
  const [localRoleIds, setLocalRoleIds] = useState<string[]>(initialRoleIds);

  // Only apply filters when user clicks Apply
  const handleApply = () => {
    onApplyServerSideFilters({ users: localUserIds, roles: localRoleIds });
  };

  // Clear both local and parent state
  const handleClear = () => {
    setLocalUserIds([]);
    setLocalRoleIds([]);
    onClearServerSideFilters();
  };

  return (
    <div className="w-full">
      <DataTable
        columns={columns}
        data={groups}
        isLoading={isLoading}
        searchPlaceholder="Search for group"
        tableContentName="Group"
        meta={
          {
            onSelectionChange,
            onEditGroup,
            onDeleteGroup,
          } as DataTableMeta
        }
        getRowId={(row: Group) => row.id}
        filterSections={[
          {
            title: 'Users',
            options: userOptions.map(user => ({ label: user.name, value: user.id })),
            selectedOptions: localUserIds,
            onSelectionChange: setLocalUserIds,
          },
          {
            title: 'Roles',
            options: roleOptions.map(role => ({ label: role.name, value: role.id })),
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
        handleDelete={onBulkDeleteGroup}
        isDeleting={isBulkDeleting}
      />
    </div>
  );
}
