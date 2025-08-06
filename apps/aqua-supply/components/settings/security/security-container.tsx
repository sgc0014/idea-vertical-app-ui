import { cn } from '@/lib/utils';
import Resources from './resources/resources';
import Policies from './policies/policies';
import { useSecurity } from '@/contexts/security-context';
import Roles from './roles/roles';
import Groups from './groups/groups';

const tabs = [
  { name: 'Resources', value: 'resources' },
  { name: 'Policies', value: 'policies' },
  { name: 'Roles', value: 'roles' },
  { name: 'Groups', value: 'groups' },
] as const;

export default function SecurityContainer() {
  const { currentTab, setCurrentTab } = useSecurity();

  return (
    <div className="flex-1 w-full">
      <div className="border-b">
        <nav className="flex gap-8" aria-label="Tabs">
          {tabs.map(tab => (
            <button
              key={tab.value}
              onClick={() => setCurrentTab(tab.value)}
              className={cn(
                'py-2 text-sm font-medium border-b-2 -mb-px',
                currentTab === tab.value
                  ? 'border-primary text-primary'
                  : 'border-transparent text-muted-foreground hover:border-muted-foreground/30'
              )}
            >
              {tab.name}
            </button>
          ))}
        </nav>
      </div>

      <div className="w-full">
        {currentTab === 'resources' && <Resources />}
        {currentTab === 'policies' && <Policies />}
        {currentTab === 'roles' && <Roles />}
        {currentTab === 'groups' && <Groups />}
      </div>
    </div>
  );
}
