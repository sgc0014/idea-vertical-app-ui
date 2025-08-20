import {
  createContext,
  useContext,
  ReactNode,
  useState,
  useMemo,
  useEffect,
  useCallback,
  FormEvent,
} from "react";
import { useRouter } from "next/router";
import { AgentObservability } from "@/hooks/data-fetching/useAgentsObservability";
import { ModelObservability } from "@/hooks/data-fetching/useModelsObservability";
import {
  exportAgentsData,
  exportModelsData,
} from "@/utilities/observability-export-utils";
import {
  APIKeyValue,
  Manifest,
  ProviderRow,
} from "@/hooks/data-fetching/useAPIKeyObservability";

type Tab = "agents" | "models" | "api_keys";

interface ObservabilityContextType {
  currentTab: Tab;
  setCurrentTab: (tab: Tab) => void;
  isAddPanelOpen: boolean;
  setIsAddPanelOpen: (isOpen: boolean) => void;
  exportCurrentTabData: () => void;
  setAgentsData: (data: {
    agents: AgentObservability[];
    totalCost: string | number;
  }) => void;
  setModelsData: (data: {
    models: ModelObservability[];
    totalCost: string | number;
  }) => void;
  handleSubmit: (e: FormEvent<Element>, m: Manifest, d: APIKeyValue) => void;
}

const ObservabilityContext = createContext<
  ObservabilityContextType | undefined
>(undefined);

export function ObservabilityProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [currentTab, setCurrentTab] = useState<Tab>("agents");
  const [isAddPanelOpen, setIsAddPanelOpen] = useState(false);

  // Store data for export
  const [agentsData, setAgentsDataState] = useState<{
    agents: AgentObservability[];
    totalCost: string | number;
  }>({ agents: [], totalCost: 0 });

  const [modelsData, setModelsDataState] = useState<{
    models: ModelObservability[];
    totalCost: string | number;
  }>({ models: [], totalCost: 0 });

  useEffect(() => {
    if (router.isReady) {
      const tabFromUrl = router.query.tab as Tab;
      if (tabFromUrl && ["agents", "models", "api_keys"].includes(tabFromUrl)) {
        setCurrentTab(tabFromUrl);
      } else if (!tabFromUrl) {
        router.push(
          {
            pathname: router.pathname,
            query: { ...router.query, tab: "agents" },
          },
          undefined,
          { shallow: true }
        );
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router.isReady, router.query.tab]);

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

  const exportCurrentTabData = useCallback(() => {
    try {
      if (currentTab === "agents") {
        if (agentsData.agents.length === 0) {
          return;
        }
        exportAgentsData(agentsData);
      } else if (currentTab === "models") {
        if (modelsData.models.length === 0) {
          return;
        }
        exportModelsData(modelsData);
      }
    } catch (error) {
      console.error("Export failed:", error);
    }
  }, [currentTab, agentsData, modelsData]);

  const handleSubmit = useCallback(
    (e: React.FormEvent, m: Manifest, d: APIKeyValue) => {
      e.preventDefault();

      // build the exact payload from the args (not from outer state)
      const payload = m.providers.reduce<Record<string, ProviderRow[]>>(
        (acc, provider) => {
          const rows = d.providers[provider.name] || [];
          acc[provider.name] = rows.map((row) => {
            const out: ProviderRow = {};
            provider.config.forEach((field) => {
              // keep required fields or any non-empty value
              if (field.is_required || row[field.id]) {
                out[field.id] = row[field.id] ?? "";
              }
            });
            return out;
          });
          return acc;
        },
        {}
      );

      console.log("Submitting payload", payload);

      // e.g. await saveAPIKeysMutation.mutateAsync(payload);
    },
    []
  );

  const setAgentsData = useCallback(
    (data: { agents: AgentObservability[]; totalCost: string | number }) => {
      setAgentsDataState(data);
    },
    []
  );

  const setModelsData = useCallback(
    (data: { models: ModelObservability[]; totalCost: string | number }) => {
      setModelsDataState(data);
    },
    []
  );

  const value = useMemo(
    () => ({
      currentTab,
      setCurrentTab: handleTabChange,
      isAddPanelOpen,
      setIsAddPanelOpen,
      exportCurrentTabData,
      setAgentsData,
      setModelsData,
      handleSubmit,
    }),
    [
      currentTab,
      isAddPanelOpen,
      handleTabChange,
      exportCurrentTabData,
      setAgentsData,
      setModelsData,
      handleSubmit,
    ]
  );

  return (
    <ObservabilityContext.Provider value={value}>
      {children}
    </ObservabilityContext.Provider>
  );
}

export function useObservability() {
  const context = useContext(ObservabilityContext);
  if (context === undefined) {
    throw new Error(
      "useObservability must be used within an ObservabilityProvider"
    );
  }
  return context;
}
