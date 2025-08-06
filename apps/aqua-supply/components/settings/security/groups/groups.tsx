import { useState, useMemo } from 'react';
import { GroupsTable } from './groups-table';
import { AddGroupPanel } from './add-group-panel';
import {
  useGroups,
  useAddGroup,
  useUpdateGroup,
  useDeleteGroup,
  Group,
  useBulkDeleteGroups, // <-- add import
} from '@/hooks/data-fetching/useGroups';
import { useToast } from '@/hooks/use-toast';
import { useSecurity } from '@/contexts/security-context';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';
import { useTableFilter } from '@/hooks/use-table-filter';
import { useInfiniteUsers } from '@/hooks/data-fetching/useUsers';
import { useRoles } from '@/hooks/data-fetching/useRoles';

export default function Groups() {
  const { isAddPanelOpen, setIsAddPanelOpen } = useSecurity();
  const [groupToEdit, setGroupToEdit] = useState<Group | null>(null);

  // Server-side pagination and sorting state
  const {
    currentPage,
    setCurrentPage,
    searchQuery,
    setSearchQuery,
    sortBy,
    sortOrder,
    handleSortingChange,
    pageSize,
  } = useTableFilter({
    defaultPageSize: 10,
    defaultSortBy: '',
    defaultSortOrder: 'asc',
    enableUrlSync: false,
    urlParamPrefix: 'groups',
  });

  // Server-side filter state for users and roles
  const [filters, setFilters] = useState<{
    users: string[];
    roles: string[];
  }>({
    users: [],
    roles: [],
  });

  // Use paginated useGroups with sorting and filters
  const { data: groupsData, isLoading } = useGroups({
    page: currentPage,
    pageSize: pageSize,
    search: searchQuery,
    sort_by: sortBy === 'last_modified' ? 'updated_at' : sortBy,
    sort_order: sortOrder,
    users: filters.users,
    roles: filters.roles,
  });
  const addGroup = useAddGroup();
  const updateGroup = useUpdateGroup();
  const deleteGroup = useDeleteGroup();
  const { toast } = useToast();
  const { mutateAsync: bulkDeleteGroups, isPending: isBulkDeleting } = useBulkDeleteGroups();

  // Fetch user and role options for filters
  const infiniteUsers = useInfiniteUsers();
  const { data: rolesData } = useRoles({});

  const groups = useMemo(() => groupsData?.data || [], [groupsData?.data]);

  // Map infinite users and roles to options for filters
  const userOptions = useMemo(
    () =>
      (infiniteUsers.options || []).map(u => ({
        id: u.value,
        name: u.label,
        avatar: (u as any).imageUrl,
      })),
    [infiniteUsers.options]
  );
  const roleOptions = useMemo(
    () => (rolesData?.data || []).map((r: any) => ({ id: r.id, name: r.name })),
    [rolesData?.data]
  );

  const handleAddGroup = async (data: {
    name: string;
    description: string;
    users: string[];
    roles: string[];
  }) => {
    try {
      await addGroup.mutateAsync(data);
      toast({
        title: 'Success',
        description: 'Group added successfully',
      });
      setIsAddPanelOpen(false);
    } catch (error) {
      console.error('Error adding group', error);
      toast({
        title: 'Error',
        description: 'Failed to add group',
        variant: 'destructive',
      });
    }
  };

  const handleUpdateGroup = async (data: {
    name: string;
    description: string;
    users: string[];
    roles: string[];
  }) => {
    if (!groupToEdit) return;

    try {
      await updateGroup.mutateAsync({
        id: groupToEdit.id,
        data,
      });
      toast({
        title: 'Success',
        description: 'Group updated successfully',
      });
      setIsAddPanelOpen(false);
      setGroupToEdit(null);
    } catch (error) {
      console.error('Error updating group', error);
      toast({
        title: 'Error',
        description: 'Failed to update group',
        variant: 'destructive',
      });
    }
  };

  const handleDeleteGroup = async (groupId: string) => {
    try {
      await deleteGroup.mutateAsync(groupId);
    } catch (error) {
      console.error('Error deleting group', error);
      toast({
        title: 'Error',
        description: 'Failed to delete group',
        variant: 'destructive',
      });
    }
  };

  const handleBulkDeleteGroup = async (groupIds: string[]): Promise<void> => {
    try {
      await bulkDeleteGroups({ group_ids: groupIds });
      toast({
        title: 'Success',
        description: 'Groups deleted successfully',
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to delete groups',
        variant: 'destructive',
      });
      throw error;
    }
  };

  const handleEditGroup = (group: Group) => {
    setGroupToEdit(group);
    setIsAddPanelOpen(true);
  };

  const handlePanelClose = () => {
    setIsAddPanelOpen(false);
    setGroupToEdit(null);
  };

  // Add filter handlers
  const handleApplyFilters = (newFilters: { users: string[]; roles: string[] }) => {
    setFilters(newFilters);
    setCurrentPage(1); // Reset to first page when filters change
  };

  const handleClearFilters = () => {
    setFilters({ users: [], roles: [] });
    setCurrentPage(1);
  };

  const { totalPages = 1, page = currentPage } = (
    groupsData?.pagination && typeof groupsData.pagination === 'object' ? groupsData.pagination : {}
  ) as { totalPages?: number; page?: number };

  const pagination = {
    pageCount: totalPages,
    currentPage: page,
    onPageChange: setCurrentPage,
  };

  // Check if any filters are applied
  const isFiltered = filters.users.length > 0 || filters.roles.length > 0 || !!searchQuery;

  // Only show "no groups added yet" page when no filters are applied and no groups exist
  if (!isLoading && (!groupsData?.data || groupsData.data.length === 0) && !isFiltered) {
    return (
      <div className="w-full h-[calc(100vh-250px)] flex flex-col items-center justify-center">
        <p className="text-muted-foreground mb-4">{`You don't have any groups added yet.`}</p>
        <Button onClick={() => setIsAddPanelOpen(true)} className="bg-primary">
          <Plus className="h-4 w-4 mr-2" />
          Add Group
        </Button>
        <AddGroupPanel
          isOpen={isAddPanelOpen}
          onClose={handlePanelClose}
          onSubmit={groupToEdit ? handleUpdateGroup : handleAddGroup}
          groupToEdit={groupToEdit}
          availableUsers={userOptions}
          availableRoles={roleOptions}
        />
      </div>
    );
  }

  return (
    <div className="w-full py-6">
      <GroupsTable
        groups={groups}
        isLoading={isLoading}
        key={groupsData?.data?.map(g => g.id).join(',') || 'empty'}
        onEditGroup={handleEditGroup}
        onDeleteGroup={handleDeleteGroup}
        onBulkDeleteGroup={handleBulkDeleteGroup} // <-- add prop
        isBulkDeleting={isBulkDeleting} // <-- add prop
        pagination={pagination}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        sortBy={sortBy}
        sortOrder={sortOrder}
        onSortingChange={handleSortingChange}
        // Server-side filter props
        serverSideFilters={filters}
        onApplyServerSideFilters={handleApplyFilters}
        onClearServerSideFilters={handleClearFilters}
        userOptions={userOptions}
        roleOptions={roleOptions}
      />
      <AddGroupPanel
        isOpen={isAddPanelOpen}
        onClose={handlePanelClose}
        onSubmit={groupToEdit ? handleUpdateGroup : handleAddGroup}
        groupToEdit={groupToEdit}
        availableUsers={userOptions}
        availableRoles={roleOptions}
      />
    </div>
  );
}
