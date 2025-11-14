import { create } from "zustand";
import type { FilterConfig } from "../components/filter-panel";

interface DashboardStore {
  lifecycleAnomaliesAccordionOpen: boolean;
  setLifecycleAnomaliesAccordionOpen: (isOpen: boolean) => void;
  toggleLifecycleAnomaliesAccordion: () => void;
  doesAnomalyExist: boolean;
  setDoesAnomalyExist: (doesAnomalyExist: boolean) => void;
  // Global dashboard filters state
  globalFilterValues: Record<string, string>;
  globalFilterConfigs: FilterConfig[];
  setGlobalFilterValue: (label: string, value: string) => void;
  clearGlobalFilters: () => void;
  setGlobalFilterConfigs: (configs: FilterConfig[]) => void;
  // Silent refresh state
  refreshTrigger: number;
  isRefreshing: boolean;
  refreshInterval: number | null; // in milliseconds
  lastUpdated: Date | null;
  triggerRefresh: () => void;
  setRefreshInterval: (interval: number | null) => void;
  startRefreshing: () => void;
  stopRefreshing: () => void;
}

export const useDashboardStore = create<DashboardStore>((set) => ({
  lifecycleAnomaliesAccordionOpen: false,
  setLifecycleAnomaliesAccordionOpen: (isOpen: boolean) =>
    set({ lifecycleAnomaliesAccordionOpen: isOpen }),
  toggleLifecycleAnomaliesAccordion: () =>
    set((state) => ({
      lifecycleAnomaliesAccordionOpen: !state.lifecycleAnomaliesAccordionOpen,
    })),
  doesAnomalyExist: false,
  setDoesAnomalyExist: (doesAnomalyExist: boolean) => set({ doesAnomalyExist }),
  globalFilterValues: {},
  globalFilterConfigs: [],
  setGlobalFilterValue: (label: string, value: string) =>
    set((state) => ({
      globalFilterValues: { ...state.globalFilterValues, [label]: value },
    })),
  clearGlobalFilters: () => set({ globalFilterValues: {} }),
  setGlobalFilterConfigs: (configs: FilterConfig[]) =>
    set((state) => {
      // Only update if configs have actually changed (deep comparison via JSON)
      const currentConfigsJson = JSON.stringify(state.globalFilterConfigs);
      const newConfigsJson = JSON.stringify(configs);
      if (currentConfigsJson === newConfigsJson) {
        return state; // No change, return current state to prevent re-render
      }
      return { globalFilterConfigs: configs };
    }),
  // Silent refresh state
  refreshTrigger: 0,
  isRefreshing: false,
  refreshInterval: null,
  lastUpdated: null,
  triggerRefresh: () =>
    set((state) => {
      const newTrigger = state.refreshTrigger + 1;
      return { refreshTrigger: newTrigger };
    }),
  setRefreshInterval: (interval: number | null) =>
    set({ refreshInterval: interval }),
  startRefreshing: () => {
    return set({ isRefreshing: true });
  },
  stopRefreshing: () => {
    const now = new Date();
    return set({ isRefreshing: false, lastUpdated: now });
  },
}));
