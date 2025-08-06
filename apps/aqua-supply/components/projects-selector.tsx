import React, { useRef, useState } from 'react';
import { Box } from '@/components/ui/box';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ExtraSmall } from '@/components/ui/typography';
import { Loader2, MoreVertical, ChevronsUpDown, Plus, Pencil, Trash, Check } from 'lucide-react';
import DeleteDialog from '@/components/ui/deleteDialog';
import {
  useProjects,
  useAddProject,
  useUpdateProject,
  useDeleteProject,
  Project,
} from '@/hooks/data-fetching/useProjects';
import { useToast } from '@/hooks/use-toast';

interface ProjectSelectorProps {
  isCollapsed: boolean;
  setOpen: (open: boolean) => void;
  setCurrentProjectId: (id: string) => void;
  currentProjectId: string | null;
}

const ProjectSelector: React.FC<ProjectSelectorProps> = ({
  isCollapsed,
  setOpen,
  setCurrentProjectId,
  currentProjectId,
}) => {
  const { data: projectsData, isLoading } = useProjects();
  const projects = projectsData?.data || [];
  const currentProject = projects.find(p => p.id === currentProjectId) || null;
  const [projectDropdownOpen, setProjectDropdownOpen] = useState(false);
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState<string>('');
  const triggerRef = useRef<HTMLDivElement>(null);
  const [isDeleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const isAdmin = true;

  const addProject = useAddProject();
  const updateProject = useUpdateProject();
  const deleteProject = useDeleteProject();
  const { toast } = useToast();

  return (
    <Box
      className="mt-4 cursor-pointer"
      onClick={() => {
        if (isCollapsed) {
          setOpen(true);
        }
      }}
    >
      {isCollapsed ? (
        <div className="flex items-center justify-center bg-gray-100 rounded px-2 py-1">
          {isLoading || addProject.isPending || updateProject.isPending ? (
            <Loader2 className="animate-spin w-4 h-4" />
          ) : currentProject ? (
            <span className="bg-primary-lighter text-white rounded px-2 py-1 text-sm font-bold">
              {currentProject.initial}
            </span>
          ) : null}
        </div>
      ) : (
        <div
          ref={triggerRef}
          className="flex items-center justify-between bg-gray-100 rounded px-2 py-1 w-full"
        >
          <div className="flex items-center gap-2">
            {isLoading || addProject.isPending || updateProject.isPending ? (
              <Loader2 className="animate-spin w-4 h-4" />
            ) : currentProject ? (
              <span className="bg-primary-lighter text-white text-sm rounded px-2 py-1">
                {currentProject.initial}
              </span>
            ) : null}
            {editingProjectId === currentProject?.id ? (
              <div className="flex items-center gap-1">
                <input
                  className="border rounded px-1 text-sm w-full"
                  value={renameValue}
                  autoFocus
                  onChange={e => setRenameValue(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter' && renameValue.trim() && currentProject) {
                      updateProject.mutate({
                        id: currentProject.id,
                        data: { name: renameValue.trim() },
                      });
                      setEditingProjectId(null);
                      setRenameValue('');
                    } else if (e.key === 'Escape') {
                      setEditingProjectId(null);
                      setRenameValue('');
                    }
                  }}
                  disabled={updateProject.isPending}
                />
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6"
                  onClick={() => {
                    if (renameValue.trim() && currentProject) {
                      updateProject.mutate({
                        id: currentProject.id,
                        data: { name: renameValue.trim() },
                      });
                      setEditingProjectId(null);
                      setRenameValue('');
                    }
                  }}
                  disabled={updateProject.isPending}
                >
                  <Check className="h-4 w-4" />
                </Button>
              </div>
            ) : (
              <span className="text-sm max-w-[120px] truncate block" title={currentProject?.name}>
                {currentProject?.name}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={e => e.stopPropagation()}
                  className="h-8 w-8"
                >
                  <MoreVertical className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" side="right" sideOffset={4} className="w-[160px]">
                <DropdownMenuItem
                  onClick={() => {
                    setEditingProjectId(currentProject?.id || '');
                    setRenameValue(currentProject?.name || '');
                  }}
                  className="flex items-center gap-2"
                >
                  <Pencil className="h-4 w-4" />
                  <span>Rename</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => setDeleteDialogOpen(true)}
                  className="flex items-center gap-2 text-red-600 focus:text-red-700"
                >
                  <Trash className="h-4 w-4" />
                  <span>Delete</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <DropdownMenu open={projectDropdownOpen} onOpenChange={setProjectDropdownOpen}>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={e => {
                    e.stopPropagation();
                    setProjectDropdownOpen(prev => !prev);
                  }}
                  className="h-8 w-8"
                >
                  <ChevronsUpDown className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                side="bottom"
                sideOffset={6}
                alignOffset={-8}
                style={{
                  width: triggerRef.current?.offsetWidth,
                  maxHeight: 320,
                  overflowY: 'auto',
                }}
                className="p-0"
              >
                {isAdmin && (
                  <DropdownMenuItem
                    onClick={() => {
                      // Find a unique name for the new project
                      const baseName = 'New Project';
                      let newName = baseName;
                      let counter = 1;
                      const existingNames = projects.map(p => p.name);
                      while (existingNames.includes(newName)) {
                        newName = `${baseName} (${counter})`;
                        counter++;
                      }
                      addProject.mutate(
                        { name: newName },
                        {
                          onSuccess: data => {
                            if (data?.data?.id) {
                              setCurrentProjectId(data.data.id);
                              setProjectDropdownOpen(false);
                            }
                          },
                        }
                      );
                    }}
                    disabled={addProject.isPending}
                  >
                    {addProject.isPending ? (
                      <Loader2 className="animate-spin w-4 h-4 mr-2" />
                    ) : (
                      <Plus className="mr-2" />
                    )}
                    Create New Project
                  </DropdownMenuItem>
                )}
                {projects.map((project: Project) => (
                  <DropdownMenuItem
                    key={project.id}
                    onClick={() => setCurrentProjectId(project.id)}
                    className="flex-1 flex justify-between items-center"
                  >
                    <span className="truncate max-w-[160px] block" title={project.name}>
                      {project.name}
                    </span>
                    {currentProjectId === project.id && <Check />}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      )}
      <DeleteDialog
        tableContentName={currentProject ? `project "${currentProject.name}"` : 'project'}
        nameToDelete={currentProject?.name}
        handleDelete={async () => {
          if (currentProject) {
            deleteProject
              .mutateAsync(currentProject.id)
              .then((response: any) => {
                if (response?.status_code !== 200) {
                  toast({
                    title: 'Failed to delete project',
                    description: response?.message || 'An unexpected error occurred',
                    variant: 'destructive',
                  });
                  return;
                }
                // Find the next available project
                const currentIndex = projects.findIndex(p => p.id === currentProject.id);
                const nextProject = projects[currentIndex + 1] || projects[currentIndex - 1];
                if (nextProject) {
                  setCurrentProjectId(nextProject.id);
                }
                // Show success toast
                toast({
                  title: 'Project deleted successfully',
                  description: `"${currentProject.name}" has been deleted`,
                });
              })
              .catch(error => {
                toast({
                  title: 'Failed to delete project',
                  description: error.message || 'An unexpected error occurred',
                  variant: 'destructive',
                });
              });
          }
          setDeleteDialogOpen(false);
        }}
        isDeleteDialogOpen={isDeleteDialogOpen}
        setIsDeleteDialogOpen={setDeleteDialogOpen}
        isDeleting={deleteProject.isPending}
      />
      <div className="group-data-[collapsible=icon]:hidden mt-2">
        <ExtraSmall>Workplace</ExtraSmall>
      </div>
    </Box>
  );
};

export default ProjectSelector;
