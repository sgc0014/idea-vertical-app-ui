import { ProjectProvider } from '@/contexts/project-context';
import DashboardHeader from './dashboard-header';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div>
      <ProjectProvider>
        <DashboardHeader />
        <div className="min-h-screen flex w-full">{children}</div>
      </ProjectProvider>
    </div>
  );
}
