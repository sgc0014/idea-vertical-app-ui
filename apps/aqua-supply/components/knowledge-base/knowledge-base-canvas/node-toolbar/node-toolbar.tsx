import { Button } from '@/components/ui/button';
import DeleteDialog from '@/components/ui/deleteDialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { NodeData, useKnowledgeBase } from '@/contexts/knowledge-base-context';
import { useDeleteSemantic } from '@/hooks/data-fetching/useKnowledgebase';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { ArrowUpRight, Database, MoreHorizontal, Trash2 } from 'lucide-react';
import { useState } from 'react';

interface ModelToolbarProps {
  data: NodeData;
}

export function ModelToolbar({ data }: ModelToolbarProps) {
  const { toast } = useToast();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isDeleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const {
    setOpenColumnDrawer,
    setSelectedSchemaNode,
    setOpenSchemaDrawer,
    setIsEditColumn,
    refetchSelectedDBTables,
    knowledgebaseData,
  } = useKnowledgeBase();
  const { mutateAsync: deleteSemantic } = useDeleteSemantic();
  const handleDelete = async () => {
    if (!knowledgebaseData?.db_engine_credential_id || !knowledgebaseData?.id) {
      toast({
        title: 'Error',
        description: 'No knowledge base selected',
        variant: 'destructive',
      });
      return;
    }
    try {
      setIsDeleting(true);
      await deleteSemantic({
        ids: data?.semanticData.id,
        db_structure_id: data?.semanticData.db_structure_id,
        db_engine_credential_id: knowledgebaseData?.db_engine_credential_id,
        knowledge_base_id: knowledgebaseData?.id,
        db_table_relation_ids: data?.relationships.map(el => el?.id).join(',') || '',
      });
      toast({
        title: 'Success',
        description: 'Semantic deleted successfully',
      });
      setIsDeleting(false);
      setDeleteDialogOpen(false);
    } catch (error) {
      setIsDeleting(false);

      toast({
        title: 'Error while deleting',
        description: (error as Error).message,
        variant: 'destructive',
      });
    }
  };

  const handleEditSchema = async () => {
    setIsDropdownOpen(false);

    setSelectedSchemaNode(data);
    setIsEditColumn(false);
    await refetchSelectedDBTables();
    setOpenSchemaDrawer(true);
  };
  const handleEditColumns = () => {
    setIsDropdownOpen(false);

    setSelectedSchemaNode(data);
    setIsEditColumn(true);
    setOpenColumnDrawer(true);
  };

  return (
    <div>
      <DeleteDialog
        tableContentName="Model"
        nameToDelete={data.semanticData.db_table_semantic.name || ''}
        isDeleteDialogOpen={isDeleteDialogOpen}
        setIsDeleteDialogOpen={setDeleteDialogOpen}
        isDeleting={isDeleting}
        handleDelete={handleDelete}
      />
      <DropdownMenu open={isDropdownOpen} onOpenChange={setIsDropdownOpen}>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className={cn('h-8 w-8 p-0  hover:bg-transparent ')}>
            <span className="sr-only">Open menu</span>
            <MoreHorizontal className="h-4 w-4 text-gray-50" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-[160px]">
          <DropdownMenuItem onClick={handleEditSchema} className="gap-2">
            <ArrowUpRight />
            <span>Open Model</span>
          </DropdownMenuItem>
          <DropdownMenuItem onClick={handleEditColumns} className="gap-2">
            <Database />
            <span>Edit Columns</span>
          </DropdownMenuItem>
          <DropdownMenuItem
            className="text-error gap-2"
            onClick={() => {
              setIsDropdownOpen(false);
              setDeleteDialogOpen(true);
            }}
          >
            <Trash2 />
            <span>Delete</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
