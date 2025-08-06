import { Breadcrumbs } from '@/components/breadcrumbs';
import { Button } from '@/components/ui/button';
import { useRouter } from 'next/router';
import { Play, Loader2, ChevronDown, Download, Upload } from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import { AutomationSidebar } from '../automation/automation-sidebar/automation-sidebar';
import { Header } from '../ui/header';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAutomation } from '@/contexts/automation-context';
import { SidebarProvider } from '../ui/sidebar';
import PencilSvg from '../../../public/images/pencilSvg';
import React, { useState, useEffect, useMemo } from 'react';
import { MultiTextInput } from '@/components/ui/multi-text-input';
import {
  useGetWorkflowVersions,
  useRenameWorkflowVersion,
  useRestoreAutomationVersion,
  useUpdateWorkflowStatus,
  useWorkflowById,
  WorkflowVersion,
} from '@/hooks/data-fetching/useAutomation';
import { useToast } from '@/hooks/use-toast';
import { HoverTooltip } from '@/components/ui/hover-tooltip';
import { Dialog, DialogContent, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { VersioningSidebar } from '../versioning-sidebar';
import HistorySvg from '../icons/history-svg';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu';
import { AutomationImportDialog } from '../automation/automation-import-dialog';
import { AutomationExportDialog } from '../automation/automation-export-dialog';
import { cn } from '@/lib/utils';
import { UnsavedChangesDialog } from '@/components/ui/unsaved-changes-dialog';

interface AutomationLayoutProps {
  children: React.ReactNode;
}

// Interface for tracking original state
interface OriginalWorkflowState {
  title: string;
  description: string;
  tags: string[];
  config: Record<string, any>;
  triggers: Record<string, any>;
  canvas_config: {
    nodes: any[];
    edges: any[];
  } | null;
  status: 'active' | 'inactive';
}

export default function AutomationLayout({ children }: AutomationLayoutProps) {
  const router = useRouter();
  const [isVersionOpen, setIsVersionOpen] = useState(false);
  const [versionId, setVersionId] = useState('');
  // const { data: workflowVersions } = useGetWorkflowVersions(router.query.automation as string);
  const {
    mutate: renameMutate,
    isPending: isRenaming,
    variables: renameVariables,
  } = useRenameWorkflowVersion();

  const { mutate: restoreMutate, isPending: restoreLoading } = useRestoreAutomationVersion();

  const automationId = router.query.automation as string;
  const {
    selectedTab,
    setSelectedTab,
    workflowConfig,
    updateWorkflowMetadata,
    nodeValidationStates,
    isExecutionRunning,
    handleTriggerExecution: originalHandleTriggerExecution,
  } = useAutomation();

  const { toast } = useToast();
  const { data: workflowData } = useWorkflowById(automationId !== 'new' ? automationId : '', {
    enabled: automationId !== 'new',
    staleTime: 0,
  });
  const { data: versionList, refetch } = useGetWorkflowVersions(
    automationId !== 'new' ? automationId : '',
    {
      enabled: automationId !== 'new',
      staleTime: 0,
    }
  );

  const currentVersion = versionList?.find((item: WorkflowVersion) => item?.is_selected);
  const [automationName, setAutomationName] = useState('New Automation');
  const [isActive, setIsActive] = useState(false);
  const [isStatusUpdating, setIsStatusUpdating] = useState(false);

  const updateStatus = useUpdateWorkflowStatus(automationId !== 'new' ? automationId : '');
  const [isSaving, setIsSaving] = useState(false);

  const [userEditedName, setUserEditedName] = useState(false);

  const [isRenameDialogOpen, setRenameDialogOpen] = useState(false);
  const [automationDescription, setAutomationDescription] = useState('');

  // Unsaved changes tracking
  const [lastSavedState, setLastSavedState] = useState<OriginalWorkflowState | null>(null);
  const [showUnsavedDialog, setShowUnsavedDialog] = useState(false);
  const [pendingNavigation, setPendingNavigation] = useState<string | null>(null);

  // Check if there are any validation errors
  const hasValidationErrors = () => {
    if (!nodeValidationStates) return false;

    return Object.values(nodeValidationStates).some(isValid => isValid === false);
  };
  // Check if automation has required nodes using workflowConfig
  const hasRequiredNodes = () => {
    if (!workflowConfig) return false;

    // Check for trigger nodes
    const hasTrigger = Object.values(workflowConfig.triggers || {}).some(
      node =>
        typeof node.component_type === 'string' && node.component_type.toLowerCase() === 'trigger'
    );

    // Check for action nodes
    const hasAction = Object.values(workflowConfig.config || {}).some(
      node =>
        typeof node.component_type === 'string' &&
        node.component_type.toLowerCase() !== 'trigger' &&
        node.component_type.toLowerCase() !== 'path'
    );

    return hasTrigger && hasAction;
  };

  // Function to check if there are unsaved changes
  const hasUnsavedChanges = (): boolean => {
    if (!workflowConfig) return false;

    // For new automations, check if any changes have been made from the initial state
    if (automationId === 'new') {
      const isNameChanged = automationName.trim() !== 'New Automation';
      const isDescriptionChanged = automationDescription.trim() !== '';
      const hasConfig = Object.keys(workflowConfig.config || {}).length > 0;
      const hasTriggers = Object.keys(workflowConfig.triggers || {}).length > 0;
      // Only return true if any of these are changed
      return isNameChanged || isDescriptionChanged || hasConfig || hasTriggers;
    }

    // For existing automations, compare with last saved state
    if (!lastSavedState) return false;

    const currentState: OriginalWorkflowState = {
      title: automationName.trim(),
      description: automationDescription.trim(),
      tags: workflowConfig.tags || [],
      config: workflowConfig.config || {},
      triggers: workflowConfig.triggers || {},
      canvas_config: workflowConfig.canvas_config || null,
      status: workflowConfig.status || 'inactive',
    };

    // Compare title and description (trimmed)
    const savedTitle = lastSavedState.title.trim();
    const savedDescription = (lastSavedState.description || '').trim();

    if (currentState.title !== savedTitle || currentState.description !== savedDescription) {
      return true;
    }

    // Compare status
    if (currentState.status !== lastSavedState.status) {
      return true;
    }

    // Compare config and triggers (deep comparison)
    const configChanged =
      JSON.stringify(currentState.config) !== JSON.stringify(lastSavedState.config);
    const triggersChanged =
      JSON.stringify(currentState.triggers) !== JSON.stringify(lastSavedState.triggers);

    if (configChanged || triggersChanged) {
      return true;
    }

    // Compare canvas config
    const currentCanvasConfig = currentState.canvas_config || {};
    const savedCanvasConfig = lastSavedState.canvas_config || {};

    if (JSON.stringify(currentCanvasConfig) !== JSON.stringify(savedCanvasConfig)) {
      return true;
    }

    return false;
  };

  // Function to handle back navigation
  const handleBack = () => {
    if (hasUnsavedChanges()) {
      setShowUnsavedDialog(true);
      setPendingNavigation('back');
    } else {
      router.back();
    }
  };

  // Function to confirm navigation and discard changes
  const confirmNavigation = () => {
    setShowUnsavedDialog(false);
    if (pendingNavigation === 'back') {
      router.back();
    } else if (pendingNavigation) {
      router.push(pendingNavigation);
    }
    setPendingNavigation(null);
  };

  // Function to cancel navigation and stay on page
  const cancelNavigation = () => {
    setShowUnsavedDialog(false);
    setPendingNavigation(null);
  };

  // Function to update last saved state after successful save
  const updateLastSavedState = () => {
    if (!workflowConfig) return;

    const savedState: OriginalWorkflowState = {
      title: automationName.trim(),
      description: automationDescription.trim(),
      tags: workflowConfig.tags || [],
      config: workflowConfig.config || {},
      triggers: workflowConfig.triggers || {},
      canvas_config: workflowConfig.canvas_config || null,
      status: workflowConfig.status || 'inactive',
    };

    setLastSavedState(savedState);
  };

  useEffect(() => {
    if (!userEditedName) {
      if (workflowData?.workflow) {
        if (workflowData.workflow.title) {
          setAutomationName(workflowData.workflow.title);
        }
        if ('description' in workflowData.workflow) {
          setAutomationDescription(
            typeof workflowData.workflow.description === 'string'
              ? workflowData.workflow.description
              : ''
          );
        }
        if (workflowData.workflow.is_active !== undefined) {
          setIsActive(workflowData.workflow.is_active);
        }

        // Update workflowConfig with tags from API response
        if (workflowConfig && workflowData.workflow.tags) {
          const currentTags = workflowConfig.tags || [];
          const apiTags = workflowData.workflow.tags || [];

          // Only update if tags have actually changed
          if (JSON.stringify(currentTags) !== JSON.stringify(apiTags)) {
            updateWorkflowMetadata({
              ...workflowConfig,
              title: workflowData.workflow.title || workflowConfig.title,
              description:
                typeof workflowData.workflow.description === 'string'
                  ? workflowData.workflow.description
                  : workflowConfig.description,
              tags: apiTags,
              status: workflowData.workflow.is_active ? 'active' : 'inactive',
            });
          }
        }

        // Set original state for existing workflows
        const originalStateData: OriginalWorkflowState = {
          title: (workflowData.workflow.title || '').trim(),
          description: (typeof workflowData.workflow.description === 'string'
            ? workflowData.workflow.description
            : ''
          ).trim(),
          tags: workflowData.workflow.tags || [],
          config: workflowData.workflow.config || {},
          triggers: workflowData.workflow.triggers || {},
          canvas_config: workflowData.workflow.canvas_config || null,
          status: workflowData.workflow.is_active ? 'active' : 'inactive',
        };
        setLastSavedState(originalStateData);
      }
      // Fall back to workflowConfig if workflowData is not available
      else if (workflowConfig) {
        if (workflowConfig.title) {
          setAutomationName(workflowConfig.title);
        }
        if (workflowConfig.description) {
          setAutomationDescription(workflowConfig.description || '');
        }
        if (workflowConfig.status !== undefined) {
          setIsActive(workflowConfig.status === 'active');
        }
      }
    } else {
      // Only update the status when user has edited the name
      if (workflowData?.workflow && workflowData.workflow.is_active !== undefined) {
        setIsActive(workflowData.workflow.is_active);
      } else if (workflowConfig?.status !== undefined) {
        setIsActive(workflowConfig.status === 'active');
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workflowData, workflowConfig, userEditedName]);

  const handleStatusToggle = async (checked: boolean) => {
    if (automationId === 'new') return;

    // Immediately update UI state
    setIsActive(checked);
    setIsStatusUpdating(true);

    const newStatus = checked ? 'active' : ('inactive' as 'active' | 'inactive');

    // Update local workflow config immediately for UI consistency
    if (workflowConfig) {
      updateWorkflowMetadata({
        ...workflowConfig,
        status: newStatus,
      });
    }

    try {
      const response = await updateStatus.mutateAsync({ status: newStatus });

      if (response?.status_code === 200) {
        toast({
          title: 'Success',
          description: `Automation ${checked ? 'enabled' : 'disabled'} successfully`,
        });
      } else {
        // Revert UI state on error
        setIsActive(!checked);
        if (workflowConfig) {
          updateWorkflowMetadata({
            ...workflowConfig,
            status: checked ? 'inactive' : 'active',
          });
        }
        toast({
          variant: 'destructive',
          title: 'Error',
          description:
            response?.message || `Failed to ${checked ? 'enable' : 'disable'} automation`,
        });
      }
    } catch (error) {
      console.error('Error updating automation status:', error);

      // Revert UI state on error
      setIsActive(!checked);
      if (workflowConfig) {
        updateWorkflowMetadata({
          ...workflowConfig,
          status: checked ? 'inactive' : 'active',
        });
      }

      toast({
        variant: 'destructive',
        title: 'Error',
        description: `Failed to ${checked ? 'enable' : 'disable'} automation`,
      });
    } finally {
      setIsStatusUpdating(false);
    }
  };

  const handleSaveWorkflow = async () => {
    if (!workflowConfig) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'No automation data to save',
      });
      return;
    }

    // Ensure the workflowConfig has the latest name
    if (workflowConfig.title !== automationName) {
      updateWorkflowMetadata({
        ...workflowConfig,
        title: automationName,
      });
    }

    setIsSaving(true);

    // Dispatch a save event for automation-canvas to handle
    document.dispatchEvent(
      new CustomEvent('saveWorkflow', {
        detail: {
          workflowConfig: {
            ...workflowConfig,
            title: automationName, // Ensure the latest name is included
          },
          automationName,
          automationId,
          isNew: automationId === 'new',
          callback: (success: boolean, message: string, id?: string, savedData?: any) => {
            setIsSaving(false);

            if (success) {
              // Update last saved state after successful save with the actual saved data
              if (savedData) {
                const savedState: OriginalWorkflowState = {
                  title: (savedData.title || automationName).trim(),
                  description: (savedData.description || automationDescription).trim(),
                  tags: savedData.tags || workflowConfig?.tags || [],
                  config: savedData.config || {},
                  triggers: savedData.triggers || {},
                  canvas_config: savedData.canvas_config || null,
                  status: savedData.status || workflowConfig?.status || 'inactive',
                };
                setLastSavedState(savedState);

                // Also update the workflow config in context to reflect the saved state
                if (workflowConfig) {
                  updateWorkflowMetadata({
                    ...workflowConfig,
                    title: savedData.title || automationName,
                    description: savedData.description || automationDescription,
                    config: savedData.config || {},
                    triggers: savedData.triggers || {},
                    canvas_config: savedData.canvas_config || null,
                    status: savedData.status || workflowConfig.status || 'inactive',
                  });
                }
              } else {
                updateLastSavedState();
              }

              if (automationId === 'new' && id) {
                // Redirect to the new workflow page if it's a new workflow
                router.replace(`/dashboard/automation/${id}`);
                setIsActive(true);
                // Reset the flag for the new page
                setUserEditedName(false);
              } else {
                toast({
                  title: 'Success',
                  description: 'Automation updated successfully',
                });
              }
            } else {
              toast({
                variant: 'destructive',
                title: 'Error',
                description: message || 'Failed to save automation',
              });
            }
          },
        },
      })
    );
  };

  // Create a wrapper for handleTriggerExecution that first saves the workflow
  const handleTriggerExecution = async (workflowId: string) => {
    if (workflowId === 'new' || !workflowConfig) {
      return;
    }
    originalHandleTriggerExecution(workflowId);
  };

  const breadcrumbs = (
    <Breadcrumbs
      routes={[
        {
          name: 'Automations',
          href: '/dashboard/automation',
          onClick: () => handleBack(),
        },
        {
          name: (
            <div className="flex items-center gap-2">
              <span>{automationName}</span>
              <button
                className="hover:bg-background-hover rounded-md"
                onClick={() => setRenameDialogOpen(true)}
                aria-label="Rename automation"
              >
                <PencilSvg className="w-4 h-4" />
              </button>
              <RenameAutomationDialog
                open={isRenameDialogOpen}
                onClose={() => setRenameDialogOpen(false)}
                currentName={automationName}
                currentDescription={automationDescription}
                currentTags={workflowConfig?.tags || []}
                onSave={(newName, newDescription, newTags) => {
                  setAutomationName(newName);
                  setAutomationDescription(newDescription);
                  setRenameDialogOpen(false);
                  setUserEditedName(true);
                  if (workflowConfig) {
                    updateWorkflowMetadata({
                      ...workflowConfig,
                      title: newName,
                      description: newDescription,
                      tags: newTags,
                    });
                  }
                }}
              />
            </div>
          ),
          href: `/dashboard/automation/${automationId}`,
        },
      ]}
    />
  );

  const HeaderCenter = () => {
    const [importOpen, setImportOpen] = useState(false);
    const [exportOpen, setExportOpen] = useState(false);
    return (
      <div className="flex items-center gap-6 h-9">
        <Tabs value={selectedTab} onValueChange={setSelectedTab} className="w-[305px]">
          <TabsList className="h-[36px] w-full bg-gray-300 p-1 gap-1 rounded-[4px]">
            <TabsTrigger
              value="canvas"
              className="h-7 w-[148.5px] rounded-[4px] data-[state=active]:bg-primary data-[state=active]:text-white data-[state=inactive]:text-gray-500  data-[state=inactive]:hover:bg-gray-200 dark:data-[state=inactive]:text-white  dark:text-primary-foreground after:content-none items-center gap-1"
            >
              Canvas
            </TabsTrigger>
            <div className="relative">
              <DropdownMenu>
                <DropdownMenuTrigger
                  className={cn(
                    'absolute -top-[7.5px] right-[30px]',
                    selectedTab === 'canvas' ? 'text-white' : 'text-gray-500'
                  )}
                >
                  <ChevronDown size={16} />
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  className="w-[180px]"
                  align="end"
                  alignOffset={-42}
                  sideOffset={14}
                >
                  <DropdownMenuItem onClick={() => setImportOpen(true)}>
                    <Download size={16} className="-rotate-90" />
                    Import
                  </DropdownMenuItem>
                  {automationId !== 'new' && (
                    <DropdownMenuItem onClick={() => setExportOpen(true)}>
                      <Upload size={16} />
                      Export
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
            <TabsTrigger
              value="runLogs"
              className="h-7 w-[148.5px] rounded-[4px] data-[state=active]:bg-primary data-[state=active]:text-white data-[state=inactive]:text-gray-500  data-[state=inactive]:hover:bg-gray-200 dark:data-[state=inactive]:text-white  dark:text-primary-foreground after:content-none"
            >
              Run Logs
            </TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="flex items-center gap-2">
          <HoverTooltip
            message={
              !hasRequiredNodes() ? (
                <div className="text-center whitespace-pre-line">
                  Add a trigger node and{'\n'}
                  an action node to start
                  {'\n'}
                  the automation
                </div>
              ) : automationId === 'new' ? (
                <div className="text-center whitespace-pre-line">Save the automation first</div>
              ) : null
            }
            show={!hasRequiredNodes() || automationId === 'new'}
          >
            <Switch
              checked={isActive}
              onCheckedChange={handleStatusToggle}
              disabled={automationId === 'new' || isStatusUpdating || !hasRequiredNodes()}
              className="data-[state=unchecked]:disabled:bg-gray-500/50 dark:data-[state=unchecked]:disabled:bg-gray-600 disabled:opacity-20"
            />
          </HoverTooltip>
        </div>
        <AutomationImportDialog importOpen={importOpen} setImportOpen={setImportOpen} />
        <AutomationExportDialog
          exportOpen={exportOpen}
          setExportOpen={setExportOpen}
          automationId={automationId}
        />
      </div>
    );
  };

  const actions = (
    <div className="flex items-center gap-4">
      <div className="flex gap-4 items-center">
        {currentVersion && (
          <>
            <div className="flex items-center justify-center text-xs whitespace-nowrap rounded p-2 h-[20px] bg-gray-300 dark:bg-gray-800 text-text hover:bg-none">
              v{currentVersion?.version_name}
            </div>

            <Button
              onClick={() => setIsVersionOpen(!isVersionOpen)}
              size={'icon'}
              variant={'secondary'}
              className="rounded-full bg-white border"
            >
              <HistorySvg />
            </Button>
          </>
        )}
      </div>

      <HoverTooltip
        message={
          hasValidationErrors() ? (
            <div className="text-center whitespace-pre-line">
              Complete all required{'\n'}
              fields to run the automation
            </div>
          ) : automationId === 'new' ? (
            <div className="text-center whitespace-pre-line">Save the automation first</div>
          ) : null
        }
        show={hasValidationErrors() || automationId === 'new'}
      >
        <Button
          variant="default"
          className="h-10 px-4 gap-2.5 bg-brand-tertiary hover:bg-brand-tertiary/80 text-white rounded-md"
          onClick={() => handleTriggerExecution(automationId)}
          disabled={isExecutionRunning || automationId === 'new' || hasValidationErrors()}
        >
          {isExecutionRunning ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Play className="h-4 w-4" />
          )}
          Run
        </Button>
      </HoverTooltip>

      <HoverTooltip
        message={
          hasValidationErrors() ? (
            <div className="text-center whitespace-pre-line">
              Complete all required{'\n'}
              fields to save the automation
            </div>
          ) : !hasRequiredNodes() ? (
            <div className="text-center whitespace-pre-line">
              Add a trigger node and{'\n'}
              an action node to save the automation
            </div>
          ) : null
        }
        show={hasValidationErrors() || !hasRequiredNodes()}
      >
        <Button
          variant="default"
          className="h-10 px-4 gap-2.5 bg-primary hover:bg-primary/90 text-white rounded-md hover:text-white disabled:opacity-50 disabled:bg-primary disabled:hover:bg-primary"
          onClick={handleSaveWorkflow}
          disabled={isSaving || !hasRequiredNodes() || hasValidationErrors()}
        >
          {isSaving ? (
            <Loader2 className="h-4 w-4 animate-spin mx-2" />
          ) : (
            <span className="text-md text-white dark:text-primary-foreground">Save</span>
          )}
        </Button>
      </HoverTooltip>
    </div>
  );

  const onRestoreClick = () => {
    restoreMutate(
      {
        update_version_status: true,
        workflow_version_id: versionId,
        workflowId: router.query.automation as string,
      },

      {
        onSuccess: () => {
          setIsVersionOpen(false);
          refetch();
        },
        onError: e => {
          console.log(e);
        },
      }
    );
  };

  const dateString = useMemo(() => {
    const date = versionList?.find((item: WorkflowVersion) => item.is_selected)?.updated_at ?? '';
    if (isNaN(new Date(date).getTime())) return '';
    const dateString = new Date(date).toLocaleString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
    return dateString;
  }, [versionList]);

  return (
    <div className="flex flex-col h-screen w-full overflow-hidden">
      <div className="z-20 relative">
        {!isVersionOpen ? (
          <Header
            start={<div className="flex items-center gap-2">{breadcrumbs}</div>}
            center={HeaderCenter}
            end={actions}
          />
        ) : (
          <header className="px-6 py-2 border-b border-b-sidebar-border bg-background-first place-items-end grid grid-cols-3 w-full z-30 h-[61px]">
            {currentVersion?.id !== versionId && versionId && (
              <Button
                className="first:col-start-3 row-start-1 "
                isLoading={restoreLoading}
                onClick={onRestoreClick}
              >
                Restore this version
              </Button>
            )}

            <div className="last:col-start-2 place-self-center flex gap-3 items-end">
              <span className="font-semibold dark:text-white">
                {currentVersion?.version_name && 'v' + currentVersion?.version_name}
              </span>
              <span className="text-sm text-gray-500"> {dateString}</span>
            </div>
          </header>
        )}
      </div>
      <VersioningSidebar
        isOpen={isVersionOpen}
        setOpen={setIsVersionOpen}
        setVersionId={setVersionId}
        versions={versionList || []}
        onRenameVersion={({ versionId, version_name }) =>
          new Promise((resolve, reject) => {
            renameMutate(
              {
                workflowId: router.query.automation as string,
                workflow_version_id: versionId,
                version_name,
              },
              {
                onSuccess: () => resolve(),
                onError: () => reject(),
              }
            );
          })
        }
        loadingRenameVersionId={isRenaming ? renameVariables?.workflow_version_id : null}
        currentVersionId={currentVersion?.id}
        sidebarTitle="Version History"
      />

      <UnsavedChangesDialog
        open={showUnsavedDialog}
        onDiscard={confirmNavigation}
        onStay={cancelNavigation}
      />

      <div className="flex w-full flex-1 overflow-hidden pt-2">
        <SidebarProvider defaultOpen={false}>
          <div className="flex h-full w-full">
            <div className="h-full overflow-y-auto">
              <AutomationSidebar />
            </div>

            <div className="flex-1 h-full w-full overflow-hidden bg-background-second">
              <main className="w-full h-full overflow-hidden">
                <div className="w-full h-full overflow-hidden">{children}</div>
              </main>
            </div>
          </div>
        </SidebarProvider>
      </div>
    </div>
  );
}

// RenameAutomationDialog component
function RenameAutomationDialog({
  open,
  onClose,
  currentName,
  currentDescription,
  currentTags,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  currentName: string;
  currentDescription?: string;
  currentTags?: string[];
  onSave: (name: string, description: string, tags: string[]) => void;
}) {
  const [name, setName] = useState(currentName);
  const [description, setDescription] = useState(currentDescription || '');
  const [tags, setTags] = useState<string[]>(currentTags || []);

  // Reset fields when dialog opens or when props change
  React.useEffect(() => {
    if (open) {
      console.log('RenameAutomationDialog: Setting fields', {
        currentName,
        currentDescription,
        currentTags,
        open,
      });
      setName(currentName);
      setDescription(currentDescription || '');
      setTags(currentTags || []);
    }
  }, [open, currentName, currentDescription, currentTags]);
  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent size="sm" className="w-lg" hasClose={false}>
        <DialogTitle>
          <h3 className="font-semibold text-lg leading-7">Name & Description</h3>
          <p className="text-sm font-normal text-gray-500">Create a profile for your Automation.</p>
        </DialogTitle>
        <div className="mb-2">
          <label className="block text-sm font-medium mb-1 text-text">
            Name <span className="text-error">*</span>
          </label>
          <input
            className="w-full border rounded px-2 py-1 text-text text-sm bg-background-first"
            value={name}
            onChange={e => setName(e.target.value)}
            required
            maxLength={100}
            placeholder="Enter automation name"
          />
        </div>
        <div className="mb-2">
          <label className="block text-sm font-medium mb-1 text-text">Description</label>
          <textarea
            className="w-full border rounded px-2 py-1 min-h-[80px] text-text text-sm bg-background-first"
            value={description}
            onChange={e => setDescription(e.target.value)}
            maxLength={300}
            placeholder="Describe your automation..."
          />
        </div>
        <div className="mb-2">
          <label className="block text-sm font-medium mb-1 text-text">Tags</label>
          <MultiTextInput
            placeholder="Type tag here"
            value={tags}
            onValueChange={(newTags: string[]) => setTags(newTags)}
            suggestions={[]}
            createOption={{
              label: 'Create new tag',
              onCreate: async (newTag: string) => {
                console.log('New tag created:', newTag);
                setTags(prevTags => [...prevTags, newTag]);
              },
              showOnlyForNewValues: true,
            }}
          />
        </div>
        <DialogFooter className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose} className="text-sm">
            Cancel
          </Button>
          <Button
            onClick={() => {
              if (name.trim()) onSave(name.trim(), description.trim(), tags);
            }}
            disabled={!name.trim()}
            className="text-sm"
          >
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
