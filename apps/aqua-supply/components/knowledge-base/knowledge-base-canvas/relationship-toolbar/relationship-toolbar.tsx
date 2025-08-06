import { Button } from '@/components/ui/button';
import DeleteDialog from '@/components/ui/deleteDialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { TableRelationshipData, useDeleteRelation } from '@/hooks/data-fetching/useKnowledgebase';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { MoreVertical, Trash2 } from 'lucide-react';
import { useState } from 'react';
import RelationSvg from '../../../../public/images/knowledgebase/relationSvg';

export function RelationshipToolbar({
  handleRelationshipClick,
  relationship,
}: {
  handleRelationshipClick: () => void;
  relationship: TableRelationshipData;
}) {
  const { toast } = useToast();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isDeleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const { mutateAsync: deleteRelation } = useDeleteRelation();

  const handleDelete = async () => {
    try {
      setDeleteDialogOpen(true);
    } catch (error) {
      toast({
        title: 'Error while deleting',
        description: (error as Error).message,
        variant: 'destructive',
      });
    }
  };
  const onDeleteConfirm = () => {
    if (isDeleting) return;
    setIsDeleting(true);
    deleteRelation(relationship)
      .then(() => {
        setDeleteDialogOpen(false);
        toast({
          title: 'Relationship deleted successfully',
          variant: 'default',
        });
      })
      .catch(error => {
        toast({
          title: 'Error while deleting relationship',
          description: (error as Error).message,
          variant: 'destructive',
        });
      })
      .finally(() => {
        setIsDeleting(false);
      });
  };
  const onRelationShipClick = () => {
    setIsDropdownOpen(false);

    handleRelationshipClick();
  };
  const onDeleteClick = () => {
    setIsDropdownOpen(false);
    handleDelete();
  };
  return (
    <div>
      <DeleteDialog
        tableContentName="Relationship"
        nameToDelete={'relationship'}
        isDeleteDialogOpen={isDeleteDialogOpen}
        setIsDeleteDialogOpen={setDeleteDialogOpen}
        isDeleting={isDeleting}
        handleDelete={onDeleteConfirm}
      />

      <DropdownMenu open={isDropdownOpen} onOpenChange={setIsDropdownOpen}>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className={cn('h-6 !p-0 !m-0 flex hover:bg-transparent')}>
            <span className="sr-only">Open menu</span>
            <MoreVertical className="size-3" size={12} />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-[160px]">
          <DropdownMenuItem onClick={onRelationShipClick} className="gap-2">
            <RelationSvg
              width={16}
              height={16}
              color="currentColor"
              className="inline-block text-text"
            />
            <span>Edit Relationship</span>
          </DropdownMenuItem>
          <DropdownMenuItem className="text-error gap-2" onClick={onDeleteClick}>
            <Trash2 />
            <span>Delete</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
