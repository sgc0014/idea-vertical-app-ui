import { ColumnDef } from '@tanstack/react-table';
import { ArrowUpDown, MoreVertical, PencilLine, Trash2 } from 'lucide-react';
import { DataTable } from '@/components/ui/data-table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Resource, useGetEntities, Entity } from '@/hooks/data-fetching/useResources';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { useState, useMemo } from 'react';
import { useToast } from '@/hooks/use-toast';
import Cell from '@/components/ui/table/select-cell/cell';
import Header from '@/components/ui/table/select-cell/header';
import { fixedWidth } from '@/components/ui/table';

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

// Separate component for actions cell that needs hooks
function ActionsCell({ row, table }: { row: any; table: any }) {
  const resource = row.original;
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const { toast } = useToast();
  const { onDeleteResource } = table.options.meta as {
    onDeleteResource?: (resourceId: string) => Promise<void>;
  };

  const handleEdit = () => {
    const { onEditResource } = table.options.meta as {
      onEditResource?: (resource: Resource) => void;
    };
    onEditResource?.(resource);
    row.toggleSelected(false);
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      await onDeleteResource?.(resource.id);
      toast({
        title: 'Success',
        description: 'Resource deleted successfully',
      });
      setIsDeleteDialogOpen(false);
    } catch (error) {
      console.error('Failed to delete resource', error);
      toast({
        title: 'Error',
        description: 'Failed to delete resource',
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
            <DropdownMenuItem onClick={handleEdit}>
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
        title="Delete Resource?"
        description={`Are you sure you want to delete "${resource.name}"? This action cannot be undone.`}
        confirmText="Delete"
        confirmVariant="destructive"
        isLoading={isDeleting}
      />
    </>
  );
}

export const columns: ColumnDef<Resource>[] = [
  {
    id: 'select',
    header: ({ table }) => <Header table={table} />,
    cell: ({ row }) => <Cell row={row} />,
    enableSorting: false,
    enableHiding: false,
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
      return (
        <div className="flex items-center gap-3">
          <div className="flex flex-col">
            <span className="font-medium text-text max-w-[200px] truncate">
              {row.original.name}
            </span>
          </div>
        </div>
      );
    },
    size: 200,
    meta: fixedWidth(200),
  },
  {
    accessorKey: 'entity_id',
    header: () => <span className="text-text">Entity</span>,
    cell: ({ row, table }) => {
      const entityId = row.getValue('entity_id') as string;
      const { entitiesMap } = table.options.meta as {
        entitiesMap?: Map<string, Entity>;
      };

      const entity = entitiesMap?.get(entityId);
      const entityName = entity?.name || entityId;

      return (
        <Badge
          variant="outline"
          className="text-xs bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-sm truncate max-w-full inline-flex items-center gap-1 pl-0.5 pr-2"
        >
          {entityName}
        </Badge>
      );
    },
    size: 150,
    meta: fixedWidth(150),
  },
  {
    accessorKey: 'updated_at',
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
      const date = new Date(row.getValue('updated_at'));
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
    size: 200,
    meta: fixedWidth(200),
  },
  {
    id: 'actions',
    cell: ({ row, table }) => <ActionsCell row={row} table={table} />,
    enableSorting: false,
    size: 100,
    meta: fixedWidth(100),
  },
];

interface ResourcesTableProps {
  resources: Resource[];
  isLoading?: boolean;
  onSelectionChange?: (selectedRows: Resource[]) => void;
  onUpdateResource?: (id: string, data: Partial<Resource>) => void;
  onEditResource?: (resource: Resource) => void;
  onDeleteResource?: (resourceId: string) => Promise<void>;
  onBulkDeleteResource?: (resourceIds: string[]) => Promise<void>;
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
}

export function ResourcesTable({
  resources,
  isLoading,
  onSelectionChange,
  onEditResource,
  onDeleteResource,
  onBulkDeleteResource,
  isBulkDeleting,
  pagination,
  searchQuery,
  onSearchChange,
  sortBy,
  sortOrder,
  onSortingChange,
}: ResourcesTableProps) {
  const { data: entitiesData } = useGetEntities();

  // Create a map of entity IDs to entity objects for efficient lookup
  const entitiesMap = useMemo(() => {
    const map = new Map<string, Entity>();
    if (entitiesData?.data?.entities) {
      entitiesData.data.entities.forEach(entity => {
        map.set(entity.id, entity);
      });
    }
    return map;
  }, [entitiesData?.data?.entities]);

  return (
    <div>
      <DataTable<Resource>
        columns={columns}
        data={resources}
        isLoading={isLoading}
        searchPlaceholder="Search for resource"
        tableContentName="Resource"
        getRowId={(row: Resource) => row.id}
        meta={
          {
            onSelectionChange,
            onEditResource,
            onDeleteResource,
            entitiesMap,
          } as {
            onSelectionChange?: (selectedRows: Resource[]) => void;
            onEditResource?: (resource: Resource) => void;
            onDeleteResource?: (resourceId: string) => Promise<void>;
            entitiesMap?: Map<string, Entity>;
          }
        }
        handleDelete={onBulkDeleteResource}
        isDeleting={isBulkDeleting}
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
