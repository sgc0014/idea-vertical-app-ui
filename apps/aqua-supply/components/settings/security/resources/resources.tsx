import { useCallback, useState, useMemo } from 'react';
import { ResourcesTable } from './resources-table';
import { AddResourcePanel } from './add-resource-panel';
import { useToast } from '@/hooks/use-toast';
import {
  useResources,
  useAddResource,
  useUpdateResource,
  useDeleteResource,
  useBulkDeleteResources,
} from '@/hooks/data-fetching/useResources';
import { useSecurity } from '@/contexts/security-context';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';
import { useTableFilter } from '@/hooks/use-table-filter';

interface Resource {
  id: string;
  name: string;
  description: string;
  entity_id: string;
  condition: {
    logic: string;
    rules: Array<{
      logic: string;
      rules: Array<{
        field: string;
        name: string;
        value: string;
        operator: string;
      }>;
    }>;
  };
  created_at: string;
  created_by: string;
  updated_at: string;
  updated_by: string;
}

export default function Resources() {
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
    urlParamPrefix: 'resources',
  });

  const { data: resourcesData, isLoading } = useResources({
    page: currentPage,
    pageSize: pageSize,
    search: searchQuery,
    sort_by: sortBy,
    sort_order: sortOrder,
  });

  const { mutateAsync: addResource } = useAddResource();
  const { mutateAsync: updateResource } = useUpdateResource();
  const { mutateAsync: deleteResource } = useDeleteResource();
  const { mutateAsync: bulkDeleteResources, isPending: isBulkDeleting } = useBulkDeleteResources();
  const { isAddPanelOpen, setIsAddPanelOpen } = useSecurity();
  const [resourceToEdit, setResourceToEdit] = useState<Resource | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const { toast } = useToast();

  const resources = useMemo(
    () => resourcesData?.data?.resources || [],
    [resourcesData?.data?.resources]
  );

  // Extract pagination info from the resources API response structure
  const { totalPages = 1, page = currentPage } = (() => {
    if (resourcesData?.data) {
      const { page_size, total_count, page: currentPageFromApi } = resourcesData.data;
      if (page_size && total_count) {
        return {
          totalPages: Math.ceil(total_count / page_size),
          page: currentPageFromApi || currentPage,
        };
      }
    }
    return { totalPages: 1, page: currentPage };
  })();

  const pagination = {
    pageCount: totalPages,
    currentPage: page,
    onPageChange: setCurrentPage,
  };

  const handleClosePanel = useCallback(() => {
    setIsAddPanelOpen(false);
    setResourceToEdit(null);
  }, [setIsAddPanelOpen]);

  const handleAddResource = useCallback(
    async (data: { name: string; description: string; entity_id: string; condition: any }) => {
      setIsSaving(true);
      try {
        if (resourceToEdit) {
          await updateResource({ id: resourceToEdit.id, data });
          toast({
            title: 'Success',
            description: 'Resource updated successfully',
          });
        } else {
          await addResource(data);
          toast({
            title: 'Success',
            description: 'Resource added successfully',
          });
        }
        handleClosePanel();
      } catch (error) {
        console.error('Error updating resource', error);
        toast({
          title: 'Error',
          description: `Failed to ${resourceToEdit ? 'update' : 'add'} resource`,
          variant: 'destructive',
        });
      } finally {
        setIsSaving(false);
      }
    },
    [addResource, updateResource, toast, resourceToEdit, handleClosePanel]
  );

  const handleUpdateResource = useCallback(
    async (id: string, data: any) => {
      try {
        await updateResource({ id, data });
        toast({
          title: 'Success',
          description: 'Resource updated successfully',
        });
      } catch (error) {
        console.error('Error updating resource', error);
        toast({
          title: 'Error',
          description: 'Failed to update resource',
          variant: 'destructive',
        });
      }
    },
    [updateResource, toast]
  );

  const handleDeleteResource = useCallback(
    async (resourceId: string) => {
      try {
        await deleteResource(resourceId);
        toast({
          title: 'Success',
          description: 'Resource deleted successfully',
        });
      } catch (error) {
        console.error('Error deleting resource', error);
        toast({
          title: 'Error',
          description: 'Failed to delete resource',
          variant: 'destructive',
        });
        throw error; // Re-throw the error so the calling function can handle it
      }
    },
    [deleteResource, toast]
  );

  const handleBulkDeleteResource = useCallback(
    async (resourceIds: string[]): Promise<void> => {
      try {
        await bulkDeleteResources({ resource_ids: resourceIds });
        toast({
          title: 'Success',
          description: 'Resources deleted successfully',
        });
      } catch (error) {
        toast({
          title: 'Error',
          description: 'Failed to delete resources',
          variant: 'destructive',
        });
        throw error;
      }
    },
    [bulkDeleteResources, toast]
  );

  const handleEditResource = useCallback(
    (resource: Resource) => {
      setResourceToEdit(resource);
      setIsAddPanelOpen(true);
    },
    [setIsAddPanelOpen]
  );

  if (!isLoading && (!resources || resources.length === 0) && !searchQuery) {
    return (
      <div className="w-full h-[calc(100vh-250px)] flex flex-col items-center justify-center">
        <p className="text-muted-foreground mb-4">{`You don't have any resources added yet.`}</p>
        <Button onClick={() => setIsAddPanelOpen(true)} className="bg-primary">
          <Plus className="h-4 w-4 mr-2" />
          Add Resource
        </Button>
        <AddResourcePanel
          isOpen={isAddPanelOpen}
          onClose={handleClosePanel}
          onSubmit={handleAddResource}
          resourceToEdit={resourceToEdit}
          isSaving={isSaving}
        />
      </div>
    );
  }

  return (
    <div className="w-full py-6">
      {resources.length > 0 || isLoading || searchQuery ? (
        <ResourcesTable
          resources={resources}
          isLoading={isLoading}
          onUpdateResource={handleUpdateResource}
          onEditResource={handleEditResource}
          onDeleteResource={handleDeleteResource}
          onBulkDeleteResource={handleBulkDeleteResource}
          isBulkDeleting={isBulkDeleting}
          pagination={pagination}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          sortBy={sortBy}
          sortOrder={sortOrder}
          onSortingChange={handleSortingChange}
        />
      ) : null}
      <AddResourcePanel
        isOpen={isAddPanelOpen}
        onClose={handleClosePanel}
        onSubmit={handleAddResource}
        resourceToEdit={resourceToEdit}
        isSaving={isSaving}
      />
    </div>
  );
}
