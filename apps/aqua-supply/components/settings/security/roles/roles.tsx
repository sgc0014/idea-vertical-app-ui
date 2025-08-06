import { useState, useCallback, useMemo } from 'react';
import { RolesTable } from './roles-table';
import { AddRolePanel } from './add-role-panel';
import {
  useRoles,
  useAddRole,
  useUpdateRole,
  useDeleteRole,
  Role,
  useBulkDeleteRoles,
} from '@/hooks/data-fetching/useRoles';
import { useToast } from '@/hooks/use-toast';
import { useSecurity } from '@/contexts/security-context';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';
import { useTableFilter } from '@/hooks/use-table-filter';
import { usePolicies } from '@/hooks/data-fetching/usePolicies';
import { useInfiniteUsers } from '@/hooks/data-fetching/useUsers';
import { useInfiniteGroups } from '@/hooks/data-fetching/useGroups';

export default function Roles() {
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
    urlParamPrefix: 'roles',
  });

  // Server-side filter state
  const [filters, setFilters] = useState<{
    users: string[];
    policies: string[];
    groups: string[];
  }>({
    users: [],
    policies: [],
    groups: [],
  });

  const { data: rolesData, isLoading } = useRoles({
    page: currentPage,
    pageSize: pageSize,
    search: searchQuery,
    sort_by: sortBy === 'last_modified' ? 'updated_at' : sortBy,
    sort_order: sortOrder,
    users: filters.users,
    policies: filters.policies,
    groups: filters.groups,
  });

  const { isAddPanelOpen, setIsAddPanelOpen } = useSecurity();
  const [roleToEdit, setRoleToEdit] = useState<Role | null>(null);

  const addRole = useAddRole();
  const updateRole = useUpdateRole();
  const deleteRole = useDeleteRole();
  const { toast } = useToast();
  const { mutateAsync: bulkDeleteRoles, isPending: isBulkDeleting } = useBulkDeleteRoles();

  // Fetch options for filters
  const { data: policiesData } = usePolicies({});
  const infiniteUsers = useInfiniteUsers();
  const infiniteGroups = useInfiniteGroups();

  const roles = useMemo(() => rolesData?.data || [], [rolesData?.data]);

  // Map infinite users and groups to options for filters
  const userOptions = infiniteUsers.options || [];
  const groupOptions = infiniteGroups.options || [];

  const { totalPages = 1, page = currentPage } = (
    rolesData?.pagination && typeof rolesData.pagination === 'object' ? rolesData.pagination : {}
  ) as { totalPages?: number; page?: number };

  const pagination = {
    pageCount: totalPages,
    currentPage: page,
    onPageChange: setCurrentPage,
  };

  const handleAddRole = async (data: {
    name: string;
    description: string;
    users: string[];
    policies: string[];
    groups: string[];
  }) => {
    try {
      await addRole.mutateAsync({
        name: data.name,
        description: data.description,
        users: data.users,
        policies: data.policies,
        groups: data.groups,
      });
      toast({
        title: 'Success',
        description: 'Role added successfully',
      });
      setIsAddPanelOpen(false);
    } catch (error) {
      console.error('Failed to add role', error);
      toast({
        title: 'Error',
        description: 'Failed to add role',
        variant: 'destructive',
      });
    }
  };

  const handleUpdateRole = async (data: {
    name: string;
    description: string;
    users: string[];
    policies: string[];
    groups: string[];
  }) => {
    if (!roleToEdit) return;

    try {
      await updateRole.mutateAsync({
        id: roleToEdit.id,
        data: {
          name: data.name,
          description: data.description,
          users: data.users,
          policies: data.policies,
          groups: data.groups,
        },
      });
      toast({
        title: 'Success',
        description: 'Role updated successfully',
      });
      setIsAddPanelOpen(false);
      setRoleToEdit(null);
    } catch (error) {
      console.error('Failed to update role', error);
      toast({
        title: 'Error',
        description: 'Failed to update role',
        variant: 'destructive',
      });
    }
  };

  const handleDeleteRole = async (roleId: string) => {
    try {
      await deleteRole.mutateAsync(roleId);
    } catch (error) {
      console.error('Failed to delete role', error);
      toast({
        title: 'Error',
        description: 'Failed to delete role',
        variant: 'destructive',
      });
    }
  };

  const handleBulkDeleteRole = useCallback(
    async (roleIds: string[]): Promise<void> => {
      try {
        await bulkDeleteRoles({ role_ids: roleIds });
        toast({
          title: 'Success',
          description: 'Roles deleted successfully',
        });
      } catch (error) {
        toast({
          title: 'Error',
          description: 'Failed to delete roles',
          variant: 'destructive',
        });
        throw error;
      }
    },
    [bulkDeleteRoles, toast]
  );

  const handleEditRole = (role: Role) => {
    setRoleToEdit(role);
    setIsAddPanelOpen(true);
  };

  const handlePanelClose = () => {
    setIsAddPanelOpen(false);
    setRoleToEdit(null);
  };

  const handleApplyFilters = useCallback(
    (newFilters: { users: string[]; policies: string[]; groups: string[] }) => {
      setFilters(newFilters);
      setCurrentPage(1); // Reset to first page when filters change
    },
    [setFilters, setCurrentPage]
  );

  const handleClearFilters = useCallback(() => {
    setFilters({ users: [], policies: [], groups: [] });
    setCurrentPage(1);
  }, [setFilters, setCurrentPage]);

  const isFiltered =
    filters.users.length > 0 ||
    filters.policies.length > 0 ||
    filters.groups.length > 0 ||
    !!searchQuery;

  // Only show "no roles added yet" page when no filters are applied and no roles exist
  if (!isLoading && (!roles || roles.length === 0) && !isFiltered) {
    return (
      <div className="w-full h-[calc(100vh-250px)] flex flex-col items-center justify-center">
        <p className="text-muted-foreground mb-4">{`You don't have any roles added yet.`}</p>
        <Button onClick={() => setIsAddPanelOpen(true)} className="bg-primary">
          <Plus className="h-4 w-4 mr-2" />
          Add Role
        </Button>
        <AddRolePanel
          isOpen={isAddPanelOpen}
          onClose={handlePanelClose}
          onSubmit={roleToEdit ? handleUpdateRole : handleAddRole}
          roleToEdit={roleToEdit}
        />
      </div>
    );
  }

  return (
    <div className="w-full py-6">
      <RolesTable
        roles={roles}
        isLoading={isLoading}
        onEditRole={handleEditRole}
        onDeleteRole={handleDeleteRole}
        onBulkDeleteRole={handleBulkDeleteRole}
        isBulkDeleting={isBulkDeleting}
        pagination={pagination}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        sortBy={sortBy}
        sortOrder={sortOrder}
        onSortingChange={handleSortingChange}
        serverSideFilters={filters}
        onApplyServerSideFilters={handleApplyFilters}
        onClearServerSideFilters={handleClearFilters}
        userOptions={userOptions.map(u => ({
          id: u.value,
          name: u.label,
          avatar: (u as any).imageUrl,
        }))}
        policyOptions={policiesData?.data || []}
        groupOptions={groupOptions.map(g => ({ id: g.value, name: g.label }))}
      />
      <AddRolePanel
        isOpen={isAddPanelOpen}
        onClose={handlePanelClose}
        onSubmit={roleToEdit ? handleUpdateRole : handleAddRole}
        roleToEdit={roleToEdit}
      />
    </div>
  );
}
