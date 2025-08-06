import { cn } from '@/lib/utils';
import AccountSettings from './account/account-settings';
import Users from './users/users';
import { useAccount } from '@/contexts/account-context';
import { useAuth } from '@/contexts/oauth-context';
import { useEffect } from 'react';

const tabs = [
  { name: 'Account', value: 'account' },
  { name: 'Users', value: 'users' },
] as const;

export default function AccountContainer() {
  const { currentTab, setCurrentTab } = useAccount();
  const { isAdmin } = useAuth();

  const visibleTabs = tabs.filter(tab => tab.value !== 'users' || isAdmin);

  useEffect(() => {
    if (currentTab === 'users' && !isAdmin) {
      setCurrentTab('account');
    }
  }, [currentTab, isAdmin, setCurrentTab]);

  return (
    <div className="flex-1 w-full">
      <div className="border-b">
        <nav className="flex gap-8" aria-label="Tabs">
          {visibleTabs.map(tab => (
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
        {currentTab === 'account' && <AccountSettings />}
        {isAdmin && currentTab === 'users' && <Users />}
      </div>
    </div>
  );
}
