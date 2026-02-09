import GetStartedSection from "@/components/dashboard/get-started-section";
import DashboardLayout from "@/components/layouts/dashboard-layout";
import { ReactElement } from "react";

export default function DashboardPage() {
  return (
    <div className="w-full">
      <GetStartedSection />
    </div>
  );
}

DashboardPage.getLayout = function getLayout(page: ReactElement) {
  return <DashboardLayout>{page}</DashboardLayout>;
};
