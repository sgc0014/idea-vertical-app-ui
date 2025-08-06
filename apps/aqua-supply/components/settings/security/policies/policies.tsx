import { useCallback, useState, useMemo } from 'react';
import { PoliciesTable } from './policies-table';
import { AddPolicyPanel } from './add-policy-panel';
import { useToast } from '@/hooks/use-toast';
import {
  usePolicies,
  useAddPolicy,
  useUpdatePolicy,
  useDeletePolicy,
  AVAILABLE_ACTIONS,
  useBulkDeletePolicies,
} from '@/hooks/data-fetching/usePolicies';

import { useSecurity } from '@/contexts/security-context';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';
import { useTableFilter } from '@/hooks/use-table-filter';
import { useGetEntities } from '@/hooks/data-fetching/useResources';
import { useRoles } from '@/hooks/data-fetching/useRoles';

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

export default function Policies() {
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
    urlParamPrefix: 'policies',
  });

  // Server-side filter state
  const [filters, setFilters] = useState<{
    resource_entity: string[];
    actions: string[];
    roles: string[];
  }>({
    resource_entity: [],
    actions: [],
    roles: [],
  });

  const { data: policiesData, isLoading } = usePolicies({
    page: currentPage,
    pageSize: pageSize,
    search: searchQuery,
    sort_by: sortBy === 'last_modified' ? 'updated_at' : sortBy,
    sort_order: sortOrder,
    resource_entity: filters.resource_entity,
    actions: filters.actions,
    roles: filters.roles,
  });
  // Removed useRoles since we no longer need to map role IDs to names
  const { mutateAsync: addPolicy } = useAddPolicy();
  const { mutateAsync: updatePolicy } = useUpdatePolicy();
  const { mutateAsync: deletePolicy } = useDeletePolicy();
  const { mutateAsync: bulkDeletePolicies, isPending: isBulkDeleting } = useBulkDeletePolicies();
  const { isAddPanelOpen, setIsAddPanelOpen } = useSecurity();
  const [policyToEdit, setPolicyToEdit] = useState<Policy | null>(null);
  const { toast } = useToast();
  const { data: entitiesData } = useGetEntities({});
  const { data: rolesData } = useRoles({});

  const policies = useMemo(() => policiesData?.data || [], [policiesData?.data]);

  const { totalPages = 1, page = currentPage } = (
    policiesData?.pagination && typeof policiesData.pagination === 'object'
      ? policiesData.pagination
      : policiesData?.data?.pagination && typeof policiesData.data.pagination === 'object'
      ? policiesData.data.pagination
      : {}
  ) as { totalPages?: number; page?: number };

  const pagination = {
    pageCount: totalPages,
    currentPage: page,
    onPageChange: setCurrentPage,
  };

  const handleClosePanel = useCallback(() => {
    setIsAddPanelOpen(false);
    setPolicyToEdit(null);
  }, [setIsAddPanelOpen]);

  const handleAddPolicy = useCallback(
    async (data: {
      name: string;
      description: string;
      resource_entity: { id: string; name: string };
      actions: string[];
      roles: Array<{ id: string; name: string }>;
    }) => {
      try {
        const apiData = {
          name: data.name,
          description: data.description,
          resource_id: data.resource_entity.id,
          actions: data.actions,
          roles: data.roles.map(r => r.id),
        };
        if (policyToEdit) {
          await updatePolicy({ id: policyToEdit.id, data: apiData });
          toast({
            title: 'Success',
            description: 'Policy updated successfully',
          });
        } else {
          await addPolicy(apiData);
          toast({
            title: 'Success',
            description: 'Policy added successfully',
          });
        }
        handleClosePanel();
      } catch (error) {
        console.error('Error adding policy', error);
        toast({
          title: 'Error',
          description: `Failed to ${policyToEdit ? 'update' : 'add'} policy`,
          variant: 'destructive',
        });
      }
    },
    [addPolicy, updatePolicy, toast, policyToEdit, handleClosePanel]
  );

  const handleUpdatePolicy = useCallback(
    async (id: string, data: Partial<Policy>) => {
      try {
        // Convert roles to string[] if present
        const apiData = {
          ...data,
          roles: data.roles ? data.roles.map(r => r.id) : undefined,
        };
        await updatePolicy({ id, data: apiData });
        toast({
          title: 'Success',
          description: 'Policy updated successfully',
        });
        return true; // Return success status
      } catch (error) {
        toast({
          title: 'Error',
          description: 'Failed to update policy',
          variant: 'destructive',
        });
        throw error; // Re-throw error to be caught by the caller
      }
    },
    [updatePolicy, toast]
  );

  const handleDeletePolicy = useCallback(
    async (policyId: string) => {
      try {
        await deletePolicy(policyId);
        toast({
          title: 'Success',
          description: 'Policy deleted successfully',
        });
      } catch (error) {
        console.error('Error deleting policy', error);
        toast({
          title: 'Error',
          description: 'Failed to delete policy',
          variant: 'destructive',
        });
      }
    },
    [deletePolicy, toast]
  );

  const handleBulkDeletePolicy = useCallback(
    async (policyIds: string[]): Promise<void> => {
      try {
        await bulkDeletePolicies({ policy_ids: policyIds });
        toast({
          title: 'Success',
          description: 'Policies deleted successfully',
        });
      } catch (error) {
        toast({
          title: 'Error',
          description: 'Failed to delete policies',
          variant: 'destructive',
        });
        throw error;
      }
    },
    [bulkDeletePolicies, toast]
  );

  const handleEditPolicy = useCallback(
    (policy: Policy) => {
      setPolicyToEdit(policy);
      setIsAddPanelOpen(true);
    },
    [setIsAddPanelOpen]
  );

  const handleApplyFilters = useCallback(
    (newFilters: { resource_entity: string[]; actions: string[]; roles: string[] }) => {
      setFilters(newFilters);
      setCurrentPage(1); // Reset to first page when filters change
    },
    [setFilters, setCurrentPage]
  );

  const handleClearFilters = useCallback(() => {
    setFilters({ resource_entity: [], actions: [], roles: [] });
    setCurrentPage(1);
  }, [setFilters, setCurrentPage]);

  const isFiltered =
    filters.resource_entity.length > 0 ||
    filters.actions.length > 0 ||
    filters.roles.length > 0 ||
    !!searchQuery;

  // Only show "no policies added yet" page when no filters are applied and no policies exist
  if (!isLoading && (!policies || policies.length === 0) && !isFiltered) {
    return (
      <div className="w-full h-[calc(100vh-250px)] flex flex-col items-center justify-center">
        <p className="text-muted-foreground mb-4">{`You don't have any policies added yet.`}</p>
        <Button onClick={() => setIsAddPanelOpen(true)} className="bg-primary">
          <Plus className="h-4 w-4 mr-2" />
          Add Policy
        </Button>
        <AddPolicyPanel
          isOpen={isAddPanelOpen}
          onClose={handleClosePanel}
          onSubmit={handleAddPolicy}
          policyToEdit={policyToEdit}
        />
      </div>
    );
  }

  return (
    <div className="w-full py-6">
      <PoliciesTable
        policies={policies}
        isLoading={isLoading}
        onUpdatePolicy={handleUpdatePolicy}
        onEditPolicy={handleEditPolicy}
        onDeletePolicy={handleDeletePolicy}
        onBulkDeletePolicy={handleBulkDeletePolicy}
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
        resourceOptions={entitiesData?.data?.entities || []}
        roleOptions={rolesData?.data || []}
        actionOptions={AVAILABLE_ACTIONS}
      />
      <AddPolicyPanel
        isOpen={isAddPanelOpen}
        onClose={handleClosePanel}
        onSubmit={handleAddPolicy}
        policyToEdit={policyToEdit}
      />
    </div>
  );
}
