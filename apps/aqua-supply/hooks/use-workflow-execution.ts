import { useAutomation } from '@/contexts/automation-context';

export const useWorkflowExecution = () => {
  // Use the context values directly
  const {
    executionId,
    showTestProgress,
    isExecutionRunning,
    isPending,
    handleTriggerExecution,
    closeExecutionProgress,
  } = useAutomation();

  return {
    executionId,
    showTestProgress,
    isExecutionRunning,
    isPending,
    handleTriggerExecution,
    closeExecutionProgress,
  };
};
