import AutomationCanvas from '@/components/automation/automation-canvas';
import { RunLogs } from '@/components/automation/run-logs/run-logs';
import AgentsLayout from '@/components/layouts/agents-layout';
import AutomationLayout from '@/components/layouts/automation-layout';
import { Tabs, TabsContent } from '@/components/ui/tabs';
import { AutomationProvider, useAutomation } from '@/contexts/automation-context';

function AutomationHomeContent() {
  const { selectedTab } = useAutomation();

  return (
    <div className="flex flex-col h-[calc(100vh-64px)]">
      <Tabs className="flex-1 flex flex-col h-full" value={selectedTab}>
        <TabsContent value="canvas" className="flex-1 h-full">
          <AutomationCanvas />
        </TabsContent>
        <TabsContent value="runLogs" className="flex-1 h-full p-6 overflow-auto">
          <RunLogs />
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default function AutomationHomePage() {
  return <AutomationHomeContent />;
}

AutomationHomePage.getLayout = function getLayout() {
  return (
    <AutomationProvider>
      <AgentsLayout>
        <AutomationLayout>
          <AutomationHomeContent />
        </AutomationLayout>
      </AgentsLayout>
    </AutomationProvider>
  );
};
