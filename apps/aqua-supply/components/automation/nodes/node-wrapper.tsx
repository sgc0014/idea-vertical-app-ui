import { memo, useState, useEffect, useRef } from 'react';
import { useAutomationConfiguration } from '@/hooks/use-automation-configuration';
import { useReactFlow } from '@xyflow/react';
import { Tooltip, TooltipTrigger } from '@/components/ui/tooltip';
import { Play, TriangleAlert } from 'lucide-react';
import Loader from '@/components/ui/loader';
import { Button } from '@/components/ui/button';
import { useParams } from 'next/navigation';
import { NodeExecutionStatus, useAutomation } from '@/contexts/automation-context';
import { useRouter } from 'next/router';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { PreviewLogsTabs } from '../configuration-panel/components/PreviewLogsTabs';
import { useComponentActivityDetails } from '@/hooks/data-fetching/useAutomationLogs';
import DOMPurify from 'dompurify';

interface NodeWrapperProps {
  children: React.ReactNode;
  nodeId: string;
  isHandler?: boolean;
  triggerNode?: boolean;
}

export const NodeWrapper = memo(
  ({ children, nodeId, isHandler, triggerNode = false }: NodeWrapperProps) => {
    const router = useRouter();
    const params = useParams();
    const { getNode } = useReactFlow();

    const { getNodeValidationState, validateNodeConnections } = useAutomationConfiguration();
    const {
      nodeExecutionState,
      nodeValidationStates,
      isExecutionRunning,
      handleTriggerExecution: originalHandleTriggerExecution,
    } = useAutomation();
    const automationId = router.query.automation as string;

    const workflowId = params?.automation as string;
    const [alertTopPosition, setAlertTopPosition] = useState(7);
    const nodeRef = useRef<HTMLDivElement>(null);

    const node = getNode(nodeId);
    const isConfigValid = getNodeValidationState(nodeId);
    const connectionValidation = validateNodeConnections(nodeId, node?.data);
    const isValid = isConfigValid && connectionValidation.isValid;
    const { executionId, nodeComponentActivityState } = useAutomation();
    const [showPreviewDialog, setShowPreviewDialog] = useState(false);
    const [selectedTestTab, setSelectedTestTab] = useState('preview');
    const nodeComponentData = nodeComponentActivityState[nodeId] ?? false;
    const currentNodeExecutionState = nodeExecutionState[nodeId] ?? false;
    const enableApi = Boolean(
      executionId &&
        nodeId &&
        currentNodeExecutionState &&
        currentNodeExecutionState.status === NodeExecutionStatus.PROCESSED
    );
    const { refetch, isLoading } = useComponentActivityDetails(
      executionId || '',
      nodeId,
      enableApi
    );
    useEffect(() => {
      if (executionId && nodeId && selectedTestTab === 'preview' && enableApi) {
        refetch();
      }
    }, [executionId, nodeId, selectedTestTab, enableApi, refetch]);
    const dynamicOutputHtmlResponse =
      nodeComponentData?.component_checkpoints?.output_value &&
      DOMPurify.sanitize(nodeComponentData.component_checkpoints.output_value);
    // Update the alert position based on node height
    useEffect(() => {
      if (!nodeRef.current) return;

      const updateAlertPosition = () => {
        // Try to find the node element by different approaches
        const nodeElement =
          nodeRef.current?.querySelector('[class*="rounded-lg"]') ||
          nodeRef.current?.querySelector('.action-node') ||
          nodeRef.current?.querySelector('.trigger-node') ||
          nodeRef.current?.querySelector('.iterate-node');

        if (nodeElement) {
          const nodeHeight = nodeElement.clientHeight;
          if (nodeHeight) {
            const newPosition = nodeHeight / 2 - 8;
            setAlertTopPosition(newPosition);
          }
        }
      };

      updateAlertPosition();

      const observer = new MutationObserver(updateAlertPosition);
      observer.observe(nodeRef.current, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['style', 'class'],
      });

      return () => {
        observer.disconnect();
      };
    }, [node]);

    const isErrorCase = !isHandler && !isValid;

    const handleTestClick = () => {
      if (!isExecutionRunning) {
        originalHandleTriggerExecution(workflowId, nodeId);
      }
    };
    const nodeLoadingStatus =
      !triggerNode &&
      currentNodeExecutionState &&
      currentNodeExecutionState.status === NodeExecutionStatus.IN_PROGRESS;

    const nodeSuccessStatus =
      !triggerNode &&
      currentNodeExecutionState &&
      currentNodeExecutionState.status === NodeExecutionStatus.PROCESSED;
    const nodeErrorStatus =
      !triggerNode &&
      currentNodeExecutionState &&
      currentNodeExecutionState.status === NodeExecutionStatus.FAILED;

    console.log(
      'nodeErrorStatus',
      nodeErrorStatus,
      nodeValidationStates,
      validateNodeConnections(nodeId, node?.data)
    );
    const allowTestExecution = nodeValidationStates[nodeId] ?? false;
    return (
      <div className="flex items-center py-2 w-full h-full  px-3 " ref={nodeRef}>
        {children}
        {nodeLoadingStatus && <Loader size={20} />}

        {nodeSuccessStatus && (
          <div className="flex items-center gap-1 mx-2">
            <span className="text-automation-node-border-to text-xs">
              {currentNodeExecutionState && currentNodeExecutionState?.execution_time}s
            </span>
            <Button
              size={'sm'}
              className="bg-automation-node-border-to/20  hover:bg-automation-node-border-to/20 px-1 hover:pb-1 h-6 text-automation-node-border-to text-xs"
              onClick={() => setShowPreviewDialog(true)}
            >
              <span className="hover:border-b hover:border-b-automation-node-border-to">
                Preview
              </span>
            </Button>
            <Dialog open={showPreviewDialog} onOpenChange={setShowPreviewDialog}>
              <DialogContent className="max-w-2xl w-full">
                <PreviewLogsTabs
                  selectedTestTab={selectedTestTab}
                  setSelectedTestTab={setSelectedTestTab}
                  isLoading={isLoading}
                  isExecutionRunning={isExecutionRunning}
                  nodeComponentData={nodeComponentData}
                  dynamicOutputHtmlResponse={dynamicOutputHtmlResponse}
                  handleTestClick={() => {}}
                  nodeId={nodeId}
                  executionId={executionId || ''}
                />
              </DialogContent>
            </Dialog>
          </div>
        )}
        {nodeErrorStatus && (
          <div className="flex items-center gap-1 mx-2">
            <Button
              size={'sm'}
              className="bg-destructive/20  hover:bg-destructive/20 px-1 h-6 text-destructive text-xs"
            >
              Error
            </Button>
          </div>
        )}
        {isErrorCase ? (
          <Tooltip
            message={
              <p>
                {[
                  ...connectionValidation.errors,
                  !isConfigValid ? 'Invalid Node Configuration' : '',
                ].join(',\n')}
              </p>
            }
            side="bottom"
            className=" top-0 left-20 bg-red-500 w-40"
            arrowClassName="fill-red-500"
          >
            <TooltipTrigger>
              <div
                className=" right-3 cursor-help flex items-center justify-center"
                style={{ top: `${alertTopPosition}px` }}
              >
                <TriangleAlert className="w-4 h-4 text-error" />
              </div>
            </TooltipTrigger>
          </Tooltip>
        ) : (
          !isHandler &&
          !triggerNode &&
          !nodeLoadingStatus && (
            <Button
              onClick={handleTestClick}
              disabled={isExecutionRunning || !allowTestExecution || automationId === 'new'}
              variant={'icon_ghost'}
              size={'icon_small'}
            >
              <Play />
            </Button>
          )
        )}
      </div>
    );
  }
);

NodeWrapper.displayName = 'NodeWrapper';
