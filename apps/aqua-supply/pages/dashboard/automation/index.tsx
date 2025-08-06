import AgentsLayout from '@/components/layouts/agents-layout';
import { Button } from '@/components/ui/button';
import { H3 } from '@/components/ui/typography';
import { useTableFilter } from '@/hooks/use-table-filter';
import { Plus } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { ReactElement } from 'react';
import { AutomationTable } from '@/components/automation/automation-table';
import {
  useWorkflowList,
  useDeleteWorkflowById,
  useDeleteWorkflows,
} from '@/hooks/data-fetching/useAutomation';
import { useToast } from '@/hooks/use-toast';
import WorkflowAutomationSvg from '../../../../public/images/workflowAutomationSvg';
import { useProjectContext } from '@/contexts/project-context';
import { AutomationProvider } from '@/contexts/automation-context';

export default function AutomationPage() {
  const router = useRouter();
  const { currentProjectId } = useProjectContext();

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
    urlParamPrefix: 'automation',
  });

  // Map UI sortBy to backend field
  let backendSortBy = sortBy;
  if (sortBy === 'name') backendSortBy = 'title';
  else if (sortBy === 'last_modified') backendSortBy = 'updated_at';

  const { data, isLoading } = useWorkflowList({
    page: currentPage,
    pageSize,
    search: searchQuery,
    sort_by: backendSortBy,
    sort_order: sortOrder,
    project_id: currentProjectId || undefined,
  });
  const automations = data?.data || [];
  const totalCount = data?.pagination?.totalCount || 0;
  const pageCount = Math.ceil(totalCount / pageSize);

  const { toast } = useToast();
  const { mutateAsync: deleteWorkflows, isPending: isDeleting } = useDeleteWorkflows();
  const { mutateAsync: deleteWorkflow } = useDeleteWorkflowById();

  const handleDelete = async (ids: string[]) => {
    try {
      // If only one item is selected, use the single delete API
      if (ids.length === 1) {
        await deleteWorkflow(ids[0]);
        // Since delete operations return void, we assume success if no error is thrown
        toast({
          title: `Automation deleted successfully`,
        });
      } else {
        const response = await deleteWorkflows({ workflow_ids: ids });
        if (response?.status_code === 200) {
          const failed = response.data?.failed_deletions || [];
          if (failed.length === 0) {
            toast({
              title: 'Automations deleted successfully',
            });
          } else {
            toast({
              title: 'Some automations could not be deleted',
              description: `${failed.length} automation${
                failed.length > 1 ? 's' : ''
              } failed to delete: ${failed[0].reason}`,
              variant: 'destructive',
            });
          }
        } else {
          toast({
            title: 'Failed to delete automations',
            description: response?.message || 'An unexpected error occurred',
            variant: 'destructive',
          });
        }
      }
    } catch (error) {
      console.error('Failed to delete automation:', error);
      toast({
        title: 'Failed to delete automation',
        description: (error as Error).message || 'An unexpected error occurred',
        variant: 'destructive',
      });
    }
  };

  return (
    <AutomationProvider>
      <div className="flex-1 h-screen p-6 py-10">
        <div className="flex justify-between mb-6 items-center">
          <div className="flex items-center gap-2">
            <WorkflowAutomationSvg width={24} height={24} />
            <H3>Automations</H3>
          </div>

          {(automations.length > 0 || isLoading) && (
            <Button onClick={() => router.push('/dashboard/automation/new')}>
              <Plus />
              Create Automation
            </Button>
          )}
        </div>
        {!isLoading && automations.length === 0 && !searchQuery ? (
          <div className="flex flex-col items-center justify-center h-64 text-text/80">
            <span className="text-gray-400 mb-4">
              {`There's no automation yet — create now to get started!`}
            </span>
            <Button onClick={() => router.push('/dashboard/automation/new')}>
              <Plus />
              Create Automation
            </Button>
          </div>
        ) : (
          <AutomationTable
            data={automations}
            isLoading={isLoading}
            pagination={{
              pageCount,
              currentPage,
              onPageChange: setCurrentPage,
            }}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            sortBy={sortBy}
            sortOrder={sortOrder}
            onSortingChange={handleSortingChange}
            handleDelete={handleDelete}
            isDeleting={isDeleting}
          />
        )}
      </div>
    </AutomationProvider>
  );
}

AutomationPage.getLayout = function getLayout(page: ReactElement) {
  return <AgentsLayout>{page}</AgentsLayout>;
};
