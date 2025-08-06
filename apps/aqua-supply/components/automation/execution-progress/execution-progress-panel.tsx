import { LogsRenderer } from '@/components/ui/logs-renderer/logs-renderer';
import { useExecutionLogs } from '@/hooks/data-fetching/useAutomationLogs';
import { useEffect, useState } from 'react';
import { LogViewerDialog } from '../run-logs/log-viewer-dialog';
import { NodeExecutionStatus, useAutomation } from '@/contexts/automation-context';
import Loader from '@/components/ui/loader';

interface ExecutionProgressPanelProps {
  isOpen: boolean;
  executionId: string | null;
  nodeId?: string;
  selectedTab: string;
}

export function ExecutionProgressPanel({
  isOpen,
  executionId,
  nodeId = '',
}: ExecutionProgressPanelProps) {
  const {
    nodeExecutionState,
    setNodeComponentLogsState,
    nodeComponentLogsState,
    isExecutionRunning,
  } = useAutomation();

  const [showLogViewer, setShowLogViewer] = useState(false);
  const nodeStatusData = nodeExecutionState[nodeId] ?? false;
  const nodeLogsData = nodeComponentLogsState[nodeId] ?? false;
  const polling =
    !nodeLogsData && !!nodeStatusData && nodeStatusData?.status !== NodeExecutionStatus.PROCESSED
      ? 2000
      : false;
  const { data: nodeComponentLogs, isLoading } = useExecutionLogs(
    executionId,
    nodeId,
    !!executionId && isOpen && !!nodeStatusData,
    polling
  );

  useEffect(() => {
    if (nodeComponentLogs && nodeComponentLogs.logs && !!nodeComponentLogs.logs.length) {
      if (nodeId === nodeComponentLogs?.component_id) {
        setNodeComponentLogsState(prevState => ({
          ...prevState,
          [nodeId]: {
            executionStatus: nodeComponentLogs.executionStatus,
            logs: nodeComponentLogs.logs,
          },
        }));
      }
    }
  }, [nodeComponentLogs, setNodeComponentLogsState, nodeId]);
  return (
    <>
      <div className="bg-gray-100 rounded-md p-2 flex flex-col gap-2">
        {isLoading ? (
          <div className="bg-gray-50 mt-2 border-none rounded-[6px] border px-3 py-3 flex flex-col items-center justify-center w-full min-h-[260px]">
            <Loader size={16} />
            <p className="text-gray-400 text-sm mt-2 text-center">Loading logs...</p>
          </div>
        ) : isExecutionRunning && !nodeComponentLogs ? (
          <div className="bg-gray-50 mt-2 border-none rounded-[6px] border px-3 py-3 flex flex-col items-center justify-center w-full min-h-[260px]">
            <Loader size={16} />
            <p className="text-gray-400 text-sm mt-2 text-center">
              Execution is running, please wait...
            </p>
          </div>
        ) : (
          <LogsRenderer
            logs={nodeLogsData?.logs || []}
            autoScroll={true}
            className="h-72"
            logsClassName="text-[8px]"
          />
        )}
      </div>
      <LogViewerDialog
        isOpen={showLogViewer}
        onClose={() => setShowLogViewer(false)}
        logs={nodeLogsData?.logs || []}
      />
    </>
  );
}
