import { Button } from '@/components/ui/button';
import DeleteDialog from '@/components/ui/deleteDialog';
import { Agent, useDeleteAgent } from '@/hooks/data-fetching/useAgent';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { Row } from '@tanstack/table-core';
import { MoreVertical, Settings2, Trash2 } from 'lucide-react';
import { useRouter } from 'next/router';
import React from 'react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu';

const ActionsCell = ({ row }: { row: Row<Agent> }) => {
  const { toast } = useToast();
  const { mutateAsync: deleteAgent, isPending: isDeleting } = useDeleteAgent();

  // const { mutate: updateAgent } = useUpdateAgent();
  const [isDeleteDialogOpen, setDeleteDialogOpen] = React.useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = React.useState(false);

  const router = useRouter();

  const agent = row.original;

  if (!agent) {
    return null;
  }

  const handleDelete = (ids: string[]) => {
    // For single agent deletion, use the first ID
    const agentId = ids[0];
    return deleteAgent(agentId, {
      onSuccess: response => {
        if (response?.status_code === 200) {
          toast({
            title: 'Agent deleted successfully',
          });
        } else {
          toast({
            title: response?.message || 'Error while deleting agent',
            variant: 'destructive',
          });
        }
      },
      onError: (error: Error) => {
        toast({
          title: 'Error while deleting',
          description: error.message,
          variant: 'destructive',
        });
      },
    });
  };

  const handleEdit = () => {
    router.push(`/dashboard/agents/${agent.id}`);
  };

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
          <DropdownMenuItem
            disabled={agent.is_ideaboxai_template_agent}
            onClick={handleEdit}
            className="gap-2"
          >
            <Settings2 />
            <span>Edit</span>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            disabled={agent.is_ideaboxai_template_agent}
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
        tableContentName="Agent"
        nameToDelete={agent.name}
        isDeleteDialogOpen={isDeleteDialogOpen}
        setIsDeleteDialogOpen={setDeleteDialogOpen}
        isDeleting={isDeleting}
        handleDelete={() => {
          handleDelete([row.original.id]).then(() => {
            setDeleteDialogOpen(false);
          });
        }}
      />
    </>
  );
};

export default ActionsCell;
