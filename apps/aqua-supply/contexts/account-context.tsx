import { createContext, useContext, ReactNode, useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import type { User } from '@/hooks/data-fetching/useUsers';

type Tab = 'account' | 'users';

interface AccountContextType {
  selectedUsers: User[];
  setSelectedUsers: (users: User[]) => void;
  currentTab: Tab;
  setCurrentTab: (tab: Tab) => void;
  isAddUserPanelOpen: boolean;
  setIsAddUserPanelOpen: (isOpen: boolean) => void;
  selectedUser: User | null;
  setSelectedUser: (user: User | null) => void;
}

const AccountContext = createContext<AccountContextType | undefined>(undefined);

export function AccountProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [selectedUsers, setSelectedUsers] = useState<User[]>([]);
  const [currentTab, setCurrentTab] = useState<Tab>('account');
  const [isAddUserPanelOpen, setIsAddUserPanelOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);

  // Read tab from URL query parameter on mount and when URL changes
  useEffect(() => {
    if (router.isReady) {
      const tabFromUrl = router.query.tab as Tab;
      if (tabFromUrl && (tabFromUrl === 'account' || tabFromUrl === 'users')) {
        setCurrentTab(tabFromUrl);
      } else if (!tabFromUrl) {
        // If no tab parameter, default to account and update URL
        router.push(
          {
            pathname: router.pathname,
            query: { ...router.query, tab: 'account' },
          },
          undefined,
          { shallow: true }
        );
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router.isReady, router.query.tab]);

  // Update URL when tab changes
  const handleTabChange = (tab: Tab) => {
    setCurrentTab(tab);
    router.push(
      {
        pathname: router.pathname,
        query: { ...router.query, tab },
      },
      undefined,
      { shallow: true }
    );
  };

  return (
    <AccountContext.Provider
      value={{
        selectedUsers,
        setSelectedUsers,
        currentTab,
        setCurrentTab: handleTabChange,
        isAddUserPanelOpen,
        setIsAddUserPanelOpen,
        selectedUser,
        setSelectedUser,
      }}
    >
      {children}
    </AccountContext.Provider>
  );
}

export function useAccount() {
  const context = useContext(AccountContext);
  if (context === undefined) {
    throw new Error('useAccount must be used within an AccountProvider');
  }
  return context;
}
