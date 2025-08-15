import { H3 } from "@/components/ui/typography";
import { ReactElement } from "react";
import AccountContainer from "@/components/settings/account/account-container";
import AccountSvg from "../../../public/images/accountSvg";
import { AccountProvider } from "@/contexts/account-context";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { useAccount } from "@/contexts/account-context";
import DashboardLayout from "@/components/layouts/dashboard-layout";
import { AgentsSidebar } from "@/components/agents-sidebar";

function AccountPageContent() {
  const { currentTab, setIsAddUserPanelOpen } = useAccount();

  return (
    <div className="flex-1 h-screen p-6 py-4 w-full bg-white dark:bg-background">
      <div className="flex justify-between mb-6 items-center">
        <div className="flex items-center gap-2">
          <AccountSvg width={24} height={24} className="text-text" />
          <H3>Account</H3>
        </div>
        {currentTab === "users" ? (
          <Button onClick={() => setIsAddUserPanelOpen(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Add User
          </Button>
        ) : (
          <div className="bg-transparent h-10"></div>
        )}
      </div>
      <div className="w-full">
        <AccountContainer />
      </div>
    </div>
  );
}

export default function AccountPage() {
  return (
    <AccountProvider>
      <AccountPageContent />
    </AccountProvider>
  );
}

AccountPage.getLayout = function getLayout(page: ReactElement) {
  return (
    <DashboardLayout className="flex flex-col h-screen w-full overflow-hidden">
      <AgentsSidebar />
      <div className="w-full overflow-auto bg-white dark:bg-background">
        {page}
      </div>
    </DashboardLayout>
  );
};
