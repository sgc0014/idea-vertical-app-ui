import { Button } from '@/components/ui/button';
import DeleteDialog from '@/components/ui/deleteDialog';
import {
  KnowledgeBaseFile,
  useDeleteKnowledgeBaseResource,
  useReindexKnowledgeBaseResource,
} from '@/hooks/data-fetching/useKnowledgebase';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { Row } from '@tanstack/table-core';
import { Loader2, MoreVertical, RefreshCcw, Trash2 } from 'lucide-react';
import React from 'react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../../ui/dropdown-menu';

const ActionsCell = ({ row }: { row: Row<KnowledgeBaseFile> }) => {
  const { toast } = useToast();
  const [isDeleteDialogOpen, setDeleteDialogOpen] = React.useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = React.useState(false);

  const resource = row.original;

  const { mutateAsync: reindexResource, isPending: isReindexing } = useReindexKnowledgeBaseResource(
    resource.kb_id
  );
  const { mutateAsync: deleteResource, isPending: isDeleting } = useDeleteKnowledgeBaseResource();

  if (!resource) {
    return null;
  }

  const handleDelete = async () => {
    try {
      await deleteResource(resource.id);
      toast({
        title: 'Resource deleted successfully',
      });
      setDeleteDialogOpen(false);
    } catch (error) {
      toast({
        title: 'Error while deleting',
        description: (error as Error).message,
        variant: 'destructive',
      });
    }
  };

  const handleReindex = async (e: React.MouseEvent<HTMLDivElement, MouseEvent>) => {
    e.preventDefault();
    e.stopPropagation();

    try {
      await reindexResource(resource.id);
      toast({
        title: 'Reindexing started',
      });
    } catch (error) {
      toast({
        title: 'Error while reindexing',
        description: (error as Error).message,
        variant: 'destructive',
      });
    }
  };

  const isReindexDisabled =
    isReindexing ||
    resource.status.toLowerCase() === 'indexing' ||
    resource.status.toLowerCase() === 'processing';

  return (
    <>
      <DropdownMenu open={isDropdownOpen} onOpenChange={setIsDropdownOpen}>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            className={cn(
              'h-8 w-8 p-0 opacity-0 group-hover:opacity-100',
              row.getIsSelected() && 'opacity-100'
            )}
          >
            <span className="sr-only">Open menu</span>
            <MoreVertical className="h-4 w-4 text-text" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-[160px]">
          <DropdownMenuItem onClick={handleReindex} className="gap-2" disabled={isReindexDisabled}>
            {isReindexing ? <Loader2 className="animate-spin" /> : <RefreshCcw />}
            <span>Reindex</span>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className="text-error gap-2"
            onClick={() => {
              setDeleteDialogOpen(true);
              setIsDropdownOpen(false);
            }}
          >
            <Trash2 />
            <span>Delete</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <DeleteDialog
        tableContentName="Resource"
        nameToDelete={resource.name}
        isDeleteDialogOpen={isDeleteDialogOpen}
        setIsDeleteDialogOpen={setDeleteDialogOpen}
        isDeleting={isDeleting}
        handleDelete={handleDelete}
      />
    </>
  );
};

export default ActionsCell;
