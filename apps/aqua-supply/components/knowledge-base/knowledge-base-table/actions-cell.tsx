import { Button } from '@/components/ui/button';
import DeleteDialog from '@/components/ui/deleteDialog';
import {
  KnowledgeBase,
  useDeleteKnowledgeBase,
  useReindexKnowledgeBase,
} from '@/hooks/data-fetching/useKnowledgebase';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { Row } from '@tanstack/table-core';
import { Loader2, MoreVertical, RefreshCcw, Settings2, Trash2 } from 'lucide-react';
import { useRouter } from 'next/router';
import React from 'react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../../ui/dropdown-menu';

const ActionsCell = ({ row }: { row: Row<KnowledgeBase> }) => {
  const { toast } = useToast();
  const [isDeleteDialogOpen, setDeleteDialogOpen] = React.useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = React.useState(false);

  const router = useRouter();

  const knowledgeBase = row.original;

  const { mutateAsync: reindexKnowledgeBase, isPending: isReindexing } = useReindexKnowledgeBase();
  const { mutateAsync: deleteKnowledgeBase, isPending: isDeleting } = useDeleteKnowledgeBase();

  if (!knowledgeBase) {
    return null;
  }

  const handleDelete = async () => {
    try {
      const response = await deleteKnowledgeBase(knowledgeBase.id);
      if (response?.status_code === 200) {
        toast({
          title: 'Knowledge Base deleted successfully',
        });
        router.push('/dashboard/knowledge-base');
      } else {
        toast({
          title: response?.message || 'Error while deleting knowledge base',
          variant: 'destructive',
        });
      }
    } catch (error) {
      toast({
        title: 'Error while deleting',
        description: (error as Error).message,
        variant: 'destructive',
      });
    } finally {
      setDeleteDialogOpen(false);
    }
  };

  const handleEdit = () => {
    router.push(`/dashboard/knowledge-base/${knowledgeBase.id}/edit`);
  };

  const handleReindex = async (e: React.MouseEvent<HTMLDivElement, MouseEvent>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDropdownOpen(true);
    try {
      await reindexKnowledgeBase(knowledgeBase.id);
      toast({
        title: 'Knowledge Base reindexing started',
      });
      setIsDropdownOpen(false);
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
    knowledgeBase.status.toLowerCase() === 'indexing' ||
    knowledgeBase.status.toLowerCase() === 'processing';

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
          <DropdownMenuItem onClick={handleEdit} className="gap-2">
            <Settings2 />
            <span>Edit</span>
          </DropdownMenuItem>
          <DropdownMenuItem onClick={handleReindex} className="gap-2" disabled={isReindexDisabled}>
            {isReindexing ? <Loader2 className="animate-spin" /> : <RefreshCcw />}
            <span>Reindex</span>
          </DropdownMenuItem>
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
        tableContentName="Knowledge Base"
        nameToDelete={knowledgeBase.name}
        isDeleteDialogOpen={isDeleteDialogOpen}
        setIsDeleteDialogOpen={setDeleteDialogOpen}
        handleDelete={handleDelete}
        isDeleting={isDeleting}
      />
    </>
  );
};

export default ActionsCell;
