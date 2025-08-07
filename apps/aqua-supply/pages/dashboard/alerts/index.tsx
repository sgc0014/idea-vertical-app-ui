import DashboardLayout from '@/components/layouts/dashboard-layout';
import { H1 } from '@/components/ui/typography';
import { ReactElement } from 'react';

export default function AlertPage() {
  return (
    <div className="p-12">
      <H1>Dashboard page</H1>
    </div>
  );
}

AlertPage.getLayout = function getLayout(page: ReactElement) {
  return <DashboardLayout>{page}</DashboardLayout>;
};
