import {
  createContext,
  useContext,
  ReactNode,
  useState,
  useMemo,
  useEffect,
  useCallback,
} from 'react';
import { useRouter } from 'next/router';

type Tab = 'resources' | 'policies' | 'roles' | 'groups';

interface SecurityContextType {
  currentTab: Tab;
  setCurrentTab: (tab: Tab) => void;
  isAddPanelOpen: boolean;
  setIsAddPanelOpen: (isOpen: boolean) => void;
}

const SecurityContext = createContext<SecurityContextType | undefined>(undefined);

export function SecurityProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [currentTab, setCurrentTab] = useState<Tab>('resources');
  const [isAddPanelOpen, setIsAddPanelOpen] = useState(false);

  // Read tab from URL query parameter on mount and when URL changes
  useEffect(() => {
    if (router.isReady) {
      const tabFromUrl = router.query.tab as Tab;
      if (tabFromUrl && ['resources', 'policies', 'roles', 'groups'].includes(tabFromUrl)) {
        setCurrentTab(tabFromUrl);
      } else if (!tabFromUrl) {
        // If no tab parameter, default to resources and update URL
        router.push(
          {
            pathname: router.pathname,
            query: { ...router.query, tab: 'resources' },
          },
          undefined,
          { shallow: true }
        );
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router.isReady, router.query.tab]);

  // Update URL when tab changes
  const handleTabChange = useCallback(
    (tab: Tab) => {
      setCurrentTab(tab);
      router.push(
        {
          pathname: router.pathname,
          query: { ...router.query, tab },
        },
        undefined,
        { shallow: true }
      );
    },
    [router, setCurrentTab]
  );

  const value = useMemo(
    () => ({
      currentTab,
      setCurrentTab: handleTabChange,
      isAddPanelOpen,
      setIsAddPanelOpen,
    }),
    [currentTab, isAddPanelOpen, handleTabChange]
  );

  return <SecurityContext.Provider value={value}>{children}</SecurityContext.Provider>;
}

export function useSecurity() {
  const context = useContext(SecurityContext);
  if (context === undefined) {
    throw new Error('useSecurity must be used within a SecurityProvider');
  }
  return context;
}
