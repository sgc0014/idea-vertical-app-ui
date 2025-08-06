import { Breadcrumbs } from '@/components/breadcrumbs';
import { Button } from '@/components/ui/button';
import { useKnowledgeBase } from '@/contexts/knowledge-base-context';
import { Settings2, ChevronLeft } from 'lucide-react';
import { useRouter } from 'next/router';
import { KnowledgebaseSidebar } from '../knowledge-base/knowledgebase-sidebar/knowledgebase-sidebar';
import { Header } from '../ui/header';
import { SidebarProvider } from '../ui/sidebar';
import { useEffect, useRef, useState } from 'react';
import { UnsavedChangesDialog } from '@/components/ui/unsaved-changes-dialog';
import { deepEqual } from '@/lib/utils';

interface KnowledgebaseLayoutProps {
  children: React.ReactNode;
}

export function KnowledgebaseCanvasLayout({ children }: KnowledgebaseLayoutProps) {
  const { isKnowledgeBaseLoading, knowledgebaseData } = useKnowledgeBase();
  const router = useRouter();

  const breadcrumbs = (
    <Breadcrumbs
      routes={[
        {
          name: 'Knowledge Bases',
          href: '/dashboard/knowledge-base',
        },
        {
          name: knowledgebaseData?.name || 'New Knowledge Base',
          href: `/dashboard/knowledge-base/${knowledgebaseData?.knowledge_base_type?.toLowerCase()}`,
          isLoading: isKnowledgeBaseLoading,
        },
      ]}
    />
  );

  const actions = (
    <div className="flex items-center gap-2">
      <Button
        variant="outline"
        className="h-10 px-4 gap-2.5 rounded-md"
        onClick={() => {
          router.push(`/dashboard/knowledge-base/${knowledgebaseData?.id}/edit`);
        }}
      >
        <div className="inline-flex items-center gap-2">
          <Settings2 className="h-4 w-4" />
          <span className="text-md">Edit</span>
        </div>
      </Button>
    </div>
  );

  return (
    <div className="flex flex-col h-screen w-full overflow-hidden">
      <div className="z-20 relative w-full">
        <Header
          start={breadcrumbs}
          end={knowledgebaseData?.id && router.pathname.includes('canvas') ? actions : null}
        />
      </div>

      <div className="flex w-full flex-1 overflow-hidden">
        <SidebarProvider defaultOpen={false}>
          <div className="flex h-full w-full">
            <div className="h-full overflow-y-auto">
              <KnowledgebaseSidebar />
            </div>

            <div className="flex-1 h-full w-full overflow-hidden bg-background-second">
              <main className="w-full h-full overflow-hidden">
                <div className="w-full h-full overflow-auto">{children}</div>
              </main>
            </div>
          </div>
        </SidebarProvider>
      </div>
    </div>
  );
}

export function KnowledgebaseLayout({ children }: KnowledgebaseLayoutProps) {
  const {
    isKnowledgeBaseLoading,
    knowledgebaseData,
    setKnowledgebaseData,
    connectionTestSuccess,
    handleUpdateDBCredentials,
    configValue,
    setConfigValue,
    isKnowledgeBaseUpdating,
    handleSave,
    isTesting,
    handleTestConnection,
    setInitialConfigValue,
  } = useKnowledgeBase();
  const router = useRouter();

  const initialKbDataRef = useRef<any>(null);
  const initialConfigValueRef = useRef<any>(null);
  const [showUnsavedDialog, setShowUnsavedDialog] = useState(false);
  const [nextRoute, setNextRoute] = useState<string | null>(null);
  const [initialConfigLoaded, setInitialConfigLoaded] = useState(false);

  // Store initial values on first load or when KB changes
  useEffect(() => {
    if (router.pathname.includes('edit') && knowledgebaseData?.id) {
      initialKbDataRef.current = JSON.parse(JSON.stringify(knowledgebaseData));
      initialConfigValueRef.current = JSON.parse(JSON.stringify(configValue));
      if (setInitialConfigValue) setInitialConfigValue(configValue);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [knowledgebaseData?.id]);

  useEffect(() => {
    if (
      router.pathname.includes('edit') &&
      knowledgebaseData?.id &&
      configValue &&
      !initialConfigLoaded &&
      initialConfigValueRef.current &&
      deepEqual(configValue, initialConfigValueRef.current)
    ) {
      // Already in sync, do nothing
      return;
    }
    // If configValue is not in sync with initial, but matches backend, update initial ref
    if (
      router.pathname.includes('edit') &&
      knowledgebaseData?.id &&
      configValue &&
      !initialConfigLoaded
    ) {
      initialConfigValueRef.current = JSON.parse(JSON.stringify(configValue));
      setInitialConfigLoaded(true);
      if (setInitialConfigValue) setInitialConfigValue(configValue);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [configValue, knowledgebaseData?.id]);

  function hasUnsavedChanges() {
    if (!initialKbDataRef.current) return false;
    // Only compare relevant fields (name, description, configValue, etc.)
    const relevantFields = ['name', 'description', 'knowledge_base_type'];
    const current: Record<string, any> = {};
    const initial: Record<string, any> = {};
    for (const key of relevantFields) {
      current[key] = (knowledgebaseData as any)[key];
      initial[key] = (initialKbDataRef.current as any)[key];
    }
    if (!deepEqual(current, initial)) return true;
    if (!deepEqual(configValue, initialConfigValueRef.current)) return true;
    return false;
  }

  // Intercept route changes
  useEffect(() => {
    const handleRouteChangeStart = (url: string) => {
      if (router.pathname.includes('edit') && hasUnsavedChanges()) {
        setShowUnsavedDialog(true);
        setNextRoute(url);
        router.events.emit('routeChangeError');
        throw 'Route change aborted due to unsaved changes.';
      }
    };
    router.events.on('routeChangeStart', handleRouteChangeStart);
    return () => {
      router.events.off('routeChangeStart', handleRouteChangeStart);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [knowledgebaseData, configValue]);

  const handleDiscard = () => {
    setShowUnsavedDialog(false);
    if (initialKbDataRef.current) {
      setKnowledgebaseData(initialKbDataRef.current);
    }
    if (initialConfigValueRef.current) {
      setConfigValue(initialConfigValueRef.current);
    }
    setInitialConfigLoaded(true);
    if (nextRoute) {
      router.replace(nextRoute);
    }
  };
  const handleStay = () => {
    setShowUnsavedDialog(false);
    setNextRoute(null);
  };

  const breadcrumbs = (
    <Breadcrumbs
      routes={[
        {
          name: 'Knowledge Bases',
          href: '/dashboard/knowledge-base',
        },
        {
          name: knowledgebaseData?.name || 'New Knowledge Base',
          href: `/dashboard/knowledge-base/${knowledgebaseData?.knowledge_base_type?.toLowerCase()}`,
          isLoading: isKnowledgeBaseLoading,
        },
      ]}
    />
  );

  const routerActions = (
    <div className="flex items-center gap-2">
      <Button
        variant="outline"
        className="h-10 px-4 gap-2.5 rounded-md"
        onClick={() => {
          router.push(`/dashboard/knowledge-base/${knowledgebaseData?.id}/edit`);
        }}
      >
        <div className="inline-flex items-center gap-2">
          <Settings2 className="h-4 w-4" />
          <span className="text-md">Edit</span>
        </div>
      </Button>
    </div>
  );

  const editActions = (
    <div className="flex items-center gap-2">
      <Button
        variant="default"
        isLoading={isTesting || isKnowledgeBaseUpdating}
        className="h-10 px-4 gap-2.5 "
        onClick={async () => {
          if (connectionTestSuccess) {
            await handleSave();
            // After save, update initial refs to current state
            initialKbDataRef.current = JSON.parse(JSON.stringify(knowledgebaseData));
            initialConfigValueRef.current = JSON.parse(JSON.stringify(configValue));
            if (configValue.display_name) {
              handleUpdateDBCredentials({});
            }
          } else {
            handleTestConnection();
          }
        }}
      >
        <span className="text-md">{connectionTestSuccess ? 'Save' : 'Test'}</span>
      </Button>
    </div>
  );

  return (
    <div className="flex flex-col h-screen w-full overflow-hidden">
      {router.pathname.includes('edit') && (
        <UnsavedChangesDialog
          open={showUnsavedDialog}
          onDiscard={handleDiscard}
          onStay={handleStay}
        />
      )}
      <div className="z-20 relative w-full">
        <Header
          start={
            router.pathname.includes('edit') ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => router.push(`/dashboard/knowledge-base/${knowledgebaseData?.id}`)}
                  className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                  aria-label="Back"
                >
                  <ChevronLeft className="w-5 h-5 text-text" />
                </button>
                <span className="text-sm font-medium text-text">
                  {knowledgebaseData?.name || 'Edit Knowledge Base'}
                </span>
              </div>
            ) : (
              breadcrumbs
            )
          }
          end={
            knowledgebaseData?.id
              ? router.pathname.includes('edit')
                ? editActions
                : routerActions
              : null
          }
        />
      </div>

      <div className="flex w-full flex-1 pt-2 h-full overflow-auto">
        <main className="w-full h-full overflow-hidden">
          <div className="w-full h-full overflow-auto">{children}</div>
        </main>
      </div>
    </div>
  );
}
