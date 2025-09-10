import { create } from "zustand";

interface DashboardStore {
  lifecycleAnomaliesAccordionOpen: boolean;
  setLifecycleAnomaliesAccordionOpen: (isOpen: boolean) => void;
  toggleLifecycleAnomaliesAccordion: () => void;
  doesAnomalyExist: boolean;
  setDoesAnomalyExist: (doesAnomalyExist: boolean) => void;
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
}));
