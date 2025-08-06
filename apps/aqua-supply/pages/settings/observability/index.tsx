import AgentsLayout from '@/components/layouts/agents-layout';
import { H3 } from '@/components/ui/typography';
import { ReactElement } from 'react';
import ObservabilityContainer from '@/components/settings/observability/observability-container';
import { ObservabilityProvider } from '@/contexts/observability-context';
import ObservabilitySvg from '../../../../public/images/observabilitySvg';
import { Button } from '@/components/ui/button';
import { useObservability } from '@/contexts/observability-context';

function ObservabilityPageContent() {
  const { exportCurrentTabData } = useObservability();

  const handleExport = () => {
    exportCurrentTabData();
  };

  return (
    <div className="flex-1 h-screen p-6 py-10 w-full">
      <div className="flex justify-between mb-6 items-center">
        <div className="flex items-center gap-2">
          <ObservabilitySvg width={24} height={24} className="text-text" />
          <H3>Observability</H3>
        </div>
        <Button onClick={handleExport}>Export</Button>
      </div>
      <div className="w-full">
        <ObservabilityContainer />
      </div>
    </div>
  );
}

export default function ObservabilityPage() {
  return (
    <ObservabilityProvider>
      <ObservabilityPageContent />
    </ObservabilityProvider>
  );
}

ObservabilityPage.getLayout = function getLayout(page: ReactElement) {
  return <AgentsLayout>{page}</AgentsLayout>;
};
