import { UsersTable } from './users-table';
import { useCallback, useMemo, useState } from 'react';
import { useAccount } from '@/contexts/account-context';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';
import { AddUserPanel } from './add-user-panel';
import {
  useUsers,
  useAddUser,
  useUpdateUser,
  useDeleteUser,
  useBulkDeleteUsers,
} from '@/hooks/data-fetching/useUsers';
import { useToast } from '@/hooks/use-toast';

interface User {
  id: string;
  full_name: string;
  email: string;
  profile_image_url?: string;
  groups: { id: string; name: string }[];
  roles: { id: string; name: string }[];
  status: 'Active' | 'Inactive';
  last_modified: string;
}

export default function Users() {
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [filters, setFilters] = useState<{ groups: string[]; roles: string[] }>({
    groups: [],
    roles: [],
  });

  const { data: usersData, isLoading } = useUsers({
    page: currentPage,
    pageSize: 10,
    search: searchQuery,
    sort_by: sortBy === 'last_modified' ? 'updated_on' : sortBy === 'name' ? 'first_name' : sortBy,
    sort_order: sortOrder,
    groups: filters.groups,
    roles: filters.roles,
  });
  const { mutateAsync: addUser, isPending: isAddingUser } = useAddUser();
  const { mutateAsync: updateUser, isPending: isUpdatingUser } = useUpdateUser();
  const { mutateAsync: deleteUser } = useDeleteUser();
  const { mutateAsync: bulkDeleteUsers, isPending: isBulkDeleting } = useBulkDeleteUsers();
  const { setSelectedUsers, isAddUserPanelOpen, setIsAddUserPanelOpen, selectedUser } =
    useAccount();
  const { toast } = useToast();

  const users = useMemo(() => usersData?.data || [], [usersData?.data]);

  // Calculate pagination info
  const totalCount =
    (usersData as any)?.pagination?.totalCount ||
    (usersData as any)?.pagination?.total_count ||
    (usersData as any)?.data?.pagination?.totalCount ||
    (usersData as any)?.data?.pagination?.total_count ||
    (usersData as any)?.data?.total_count ||
    usersData?.data?.length ||
    0;
  const pageCount = Math.ceil(totalCount / 10);

  const handleFiltersChange = useCallback((newFilters: { groups: string[]; roles: string[] }) => {
    setFilters(newFilters);
    setCurrentPage(1); // Reset to first page when filters change
  }, []);

  const handleSearchChange = useCallback((search: string) => {
    setSearchQuery(search);
    setCurrentPage(1); // Reset to first page when search changes
  }, []);

  const handleSortingChange = useCallback((newSortBy: string, newSortOrder: 'asc' | 'desc') => {
    setSortBy(newSortBy);
    setSortOrder(newSortOrder);
    setCurrentPage(1); // Reset to first page when sorting changes
  }, []);

  const handleSelectionChange = useCallback(
    (selectedUsers: User[]) => {
      setSelectedUsers(selectedUsers);
    },
    [setSelectedUsers]
  );

  const handleAddUser = useCallback(
    async (userData: {
      email: string;
      first_name: string;
      last_name: string;
      groups: string[];
      roles: string[];
    }) => {
      try {
        await addUser(userData);
        toast({
          title: 'Success',
          description: 'User added successfully',
        });
        setIsAddUserPanelOpen(false);
      } catch (error) {
        console.error(error);
        toast({
          title: 'Error',
          description: 'Failed to add user',
          variant: 'destructive',
        });
      }
    },
    [addUser, toast, setIsAddUserPanelOpen]
  );

  const handleUpdateUser = useCallback(
    async (
      id: string,
      data: {
        first_name?: string;
        last_name?: string;
        groups?: string[];
        roles?: string[];
        status?: 'Active' | 'Inactive';
      }
    ) => {
      try {
        await updateUser({ id, data });
        toast({
          title: 'Success',
          description: 'User updated successfully',
        });
      } catch (error) {
        console.error(error);
        toast({
          title: 'Error',
          description: 'Failed to update user',
          variant: 'destructive',
        });
      }
    },
    [updateUser, toast]
  );

  const handleDeleteUser = useCallback(
    async (userId: string) => {
      try {
        await deleteUser(userId);
        toast({
          title: 'Success',
          description: 'User deleted successfully',
        });
      } catch (error) {
        console.error(error);
        toast({
          title: 'Error',
          description: 'Failed to delete user',
          variant: 'destructive',
        });
      }
    },
    [deleteUser, toast]
  );

  const handleBulkDeleteUser = useCallback(
    async (userIds: string[]): Promise<void> => {
      try {
        await bulkDeleteUsers({ user_ids: userIds });
        toast({
          title: 'Success',
          description: 'Users deleted successfully',
        });
      } catch (error) {
        toast({
          title: 'Error',
          description: 'Failed to delete users',
          variant: 'destructive',
        });
        throw error; // Re-throw to let DataTable handle the error
      }
    },
    [bulkDeleteUsers, toast]
  );

  // Only show "no data" screen when there are no users and no filters/search applied
  const hasNoData =
    !isLoading &&
    users.length === 0 &&
    !searchQuery &&
    filters.groups.length === 0 &&
    filters.roles.length === 0;

  if (hasNoData) {
    return (
      <div className="w-full h-[calc(100vh-250px)] flex flex-col items-center justify-center">
        <p className="text-muted-foreground mb-4">{`You don't have any users added yet.`}</p>
        <Button onClick={() => setIsAddUserPanelOpen(true)} className="bg-primary">
          <Plus className="h-4 w-4 mr-2" />
          Add User
        </Button>
        <AddUserPanel
          isOpen={isAddUserPanelOpen}
          onClose={() => setIsAddUserPanelOpen(false)}
          onSubmit={handleAddUser}
        />
      </div>
    );
  }

  return (
    <div className="w-full py-6">
      <UsersTable
        users={users}
        isLoading={isLoading}
        onSelectionChange={handleSelectionChange}
        onUpdateUser={handleUpdateUser}
        onDeleteUser={handleDeleteUser}
        onBulkDeleteUser={handleBulkDeleteUser}
        isBulkDeleting={isBulkDeleting}
        pagination={{
          pageCount,
          currentPage,
          onPageChange: setCurrentPage,
        }}
        searchQuery={searchQuery}
        onSearchChange={handleSearchChange}
        sortBy={sortBy}
        sortOrder={sortOrder}
        onSortingChange={handleSortingChange}
        serverSideFilters={filters}
        onApplyServerSideFilters={handleFiltersChange}
        onClearServerSideFilters={() => handleFiltersChange({ groups: [], roles: [] })}
      />
      <AddUserPanel
        isOpen={isAddUserPanelOpen}
        onClose={() => setIsAddUserPanelOpen(false)}
        onSubmit={async userData => {
          if (selectedUser) {
            await handleUpdateUser(selectedUser.id, userData);
          } else {
            await handleAddUser(userData);
          }
        }}
        isLoading={selectedUser ? isUpdatingUser : isAddingUser}
      />
    </div>
  );
}
