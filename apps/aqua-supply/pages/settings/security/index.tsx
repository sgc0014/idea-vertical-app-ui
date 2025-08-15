import { H3 } from "@/components/ui/typography";
import { ReactElement } from "react";
import SecurityContainer from "@/components/settings/security/security-container";
import { SecurityProvider, useSecurity } from "@/contexts/security-context";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import SecuritySvg from "../../../public/images/securitySvg";
import DashboardLayout from "@/components/layouts/dashboard-layout";
import { AgentsSidebar } from "@/components/agents-sidebar";

function SecurityPageContent() {
  const { currentTab, setIsAddPanelOpen } = useSecurity();

  const getButtonConfig = () => {
    switch (currentTab) {
      case "resources":
        return {
          text: "Add Resource",
        };
      case "policies":
        return {
          text: "Add Policy",
        };
      case "roles":
        return {
          text: "Add Role",
        };
      case "groups":
        return {
          text: "Add Group",
        };
      default:
        return { text: "" };
    }
  };

  const buttonConfig = getButtonConfig();

  return (
    <div className="flex-1 h-screen p-6 py-4 w-full bg-white dark:bg-background">
      <div className="flex justify-between mb-6 items-center">
        <div className="flex items-center gap-2">
          <SecuritySvg width={24} height={24} className="text-text" />
          <H3>Security</H3>
        </div>
        {currentTab && (
          <Button onClick={() => setIsAddPanelOpen(true)}>
            <Plus className="h-4 w-4 mr-2" />
            {buttonConfig.text}
          </Button>
        )}
      </div>
      <div className="w-full">
        <SecurityContainer />
      </div>
    </div>
  );
}

export default function SecurityPage() {
  return (
    <SecurityProvider>
      <SecurityPageContent />
    </SecurityProvider>
  );
}

SecurityPage.getLayout = function getLayout(page: ReactElement) {
  return (
    <DashboardLayout className="flex flex-col h-screen w-full overflow-hidden">
      <AgentsSidebar />
      <div className="w-full overflow-auto bg-white dark:bg-background">
        {page}
      </div>
    </DashboardLayout>
  );
};
