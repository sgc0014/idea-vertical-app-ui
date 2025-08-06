import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import Loader from '@/components/ui/loader';
import { ExecutionProgressPanel } from '../../execution-progress/execution-progress-panel';
import React from 'react';

interface PreviewLogsTabsProps {
  selectedTestTab: string;
  setSelectedTestTab: (tab: string) => void;
  isLoading: boolean;
  isExecutionRunning: boolean;
  nodeComponentData: any;
  dynamicOutputHtmlResponse: string | false;
  handleTestClick: () => void;
  nodeId: string;
  executionId: string;
}

export const PreviewLogsTabs: React.FC<PreviewLogsTabsProps> = ({
  selectedTestTab,
  setSelectedTestTab,
  isLoading,
  isExecutionRunning,
  nodeComponentData,
  dynamicOutputHtmlResponse,
  handleTestClick,
  nodeId,
  executionId,
}) => {
  return (
    <div>
      <Tabs value={selectedTestTab} onValueChange={setSelectedTestTab} className="w-[305px]">
        <TabsList className="h-[36px] w-auto bg-gray-300/70 p-1 gap-1 rounded-sm justify-start">
          <TabsTrigger
            value="preview"
            className="h-7 w-28 text-xs rounded-sm data-[state=active]:shadow-2xl data-[state=active]:bg-white data-[state=active]:text-primary  data-[state=inactive]:text-text/40 after:content-none"
          >
            Output Preview
          </TabsTrigger>
          <TabsTrigger
            value="logs"
            className="h-7 w-28 text-xs rounded-sm data-[state=active]:bg-white data-[state=active]:text-primary   data-[state=inactive]:text-text/40 after:content-none"
          >
            Run Logs
          </TabsTrigger>
        </TabsList>
      </Tabs>
      <div className="mt-2">
        {selectedTestTab === 'preview' ? (
          isLoading ? (
            <div className="bg-gray-50 mt-2 border-none rounded-[6px] border px-3 py-3 flex flex-col items-center justify-center w-full min-h-[260px]">
              <Loader size={16} />
              <p className="text-gray-400 text-sm mt-2 text-center">Loading output preview...</p>
            </div>
          ) : isExecutionRunning && !nodeComponentData ? (
            <div className="bg-gray-50 mt-2 border-none rounded-[6px] border px-3 py-3 flex flex-col items-center justify-center w-full min-h-[260px]">
              <Loader size={16} />
              <p className="text-gray-400 text-sm mt-2 text-center">
                Execution is running, please wait...
              </p>
            </div>
          ) : !!nodeComponentData && dynamicOutputHtmlResponse ? (
            <div className="bg-gray-50 mt-2 border-none rounded-[6px] border px-3 py-3 w-full min-h-[260px]">
              {/*Render html response*/}
              <div
                className="w-full h-full overflow-auto text-sm"
                dangerouslySetInnerHTML={{
                  __html: dynamicOutputHtmlResponse,
                }}
              />
            </div>
          ) : (
            <div className="bg-gray-50 mt-2 border-none rounded-[6px] border  px-6 py-8 flex flex-col items-center justify-center w-full min-h-[260px]">
              <Button onClick={handleTestClick} className="bg-brand-tertiary text-sm">
                Run Test
              </Button>
              <p className="text-gray-400 text-sm text-center mt-1">
                Try a test to see how your agent responds using your setup and input.
              </p>
            </div>
          )
        ) : (
          <ExecutionProgressPanel
            nodeId={nodeId}
            executionId={executionId}
            isOpen={true}
            selectedTab={selectedTestTab}
          />
        )}
      </div>
    </div>
  );
};
