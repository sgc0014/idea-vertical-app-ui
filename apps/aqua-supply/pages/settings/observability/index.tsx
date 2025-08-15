import { H3 } from "@/components/ui/typography";
import { ReactElement, useRef } from "react";
import ObservabilityContainer from "@/components/settings/observability/observability-container";
import { ObservabilityProvider } from "@/contexts/observability-context";
import ObservabilitySvg from "../../../public/images/observabilitySvg";
import { Button } from "@/components/ui/button";
import { useObservability } from "@/contexts/observability-context";
import DashboardLayout from "@/components/layouts/dashboard-layout";
import { AgentsSidebar } from "@/components/agents-sidebar";
import { useSearchParams } from "next/navigation";
import { APIKeySetupHandle } from "@/components/settings/observability/apikeys-setup/apikeys-setup";
import { useIsMutating } from "@tanstack/react-query";

function ObservabilityPageContent() {
  const { exportCurrentTabData } = useObservability();
  const search = useSearchParams();
  const cRef = useRef<APIKeySetupHandle>(null);
  const isApiKey = search.get("tab") === "api_keys";

  const isMutating = useIsMutating({ mutationKey: ["bulk-key-api"] });
  const handleExport = () => {
    if (isApiKey) cRef.current?.submit();
    else exportCurrentTabData();
  };

  return (
    <div className="flex-1 h-screen p-6 py-10 w-full">
      <div className="flex justify-between mb-6 items-center">
        <div className="flex items-center gap-2">
          <ObservabilitySvg width={24} height={24} className="text-text" />
          <H3>Observability</H3>
        </div>
        <Button onClick={handleExport} isLoading={!!isMutating}>
          {isApiKey ? "Submit" : "Export"}
        </Button>
      </div>
      <div className="w-full">
        <ObservabilityContainer cRef={cRef} />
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
  return (
    <DashboardLayout className="flex flex-col h-screen w-full overflow-hidden">
      <AgentsSidebar />
      <div className="w-full overflow-auto bg-white dark:bg-background">
        {page}
      </div>
    </DashboardLayout>
  );
};
