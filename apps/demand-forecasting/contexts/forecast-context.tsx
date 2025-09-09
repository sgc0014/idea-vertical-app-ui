import {
  createContext,
  useContext,
  ReactNode,
  useState,
  useEffect,
  useMemo,
  useCallback,
} from "react";

// Types for forecast settings
export interface ForecastModel {
  id: string;
  name: string;
  type: "ARIMA" | "LSTM" | "LINEAR" | "PROPHET";
  accuracy: number;
  isActive: boolean;
}

export interface ForecastSettings {
  models: ForecastModel[];
  forecastHorizon: number; // in days
  updateFrequency: "daily" | "weekly" | "monthly";
  confidence_interval: number; // 0.95, 0.99, etc.
}

interface ForecastContextType {
  // State
  forecastSettings: ForecastSettings;
  isLoading: boolean;
  isSaving: boolean;

  // Actions
  updateForecastSettings: (settings: Partial<ForecastSettings>) => void;
  saveForecastSettings: () => Promise<void>;

  // Model management
  toggleModel: (modelId: string, isActive: boolean) => void;
  updateModel: (model: ForecastModel) => void;
  addModel: (model: Omit<ForecastModel, "id">) => void;
  removeModel: (modelId: string) => void;
}

const ForecastContext = createContext<ForecastContextType | undefined>(
  undefined
);

export function ForecastProvider({ children }: { children: ReactNode }) {
  // Initialize with default forecast settings
  const defaultForecastSettings: ForecastSettings = {
    models: [
      {
        id: "1",
        name: "ARIMA Model",
        type: "ARIMA",
        accuracy: 0.85,
        isActive: true,
      },
      {
        id: "2",
        name: "LSTM Neural Network",
        type: "LSTM",
        accuracy: 0.92,
        isActive: false,
      },
      {
        id: "3",
        name: "Linear Regression",
        type: "LINEAR",
        accuracy: 0.78,
        isActive: false,
      },
    ],
    forecastHorizon: 30, // 30 days
    updateFrequency: "daily",
    confidence_interval: 0.95,
  };

  const [forecastSettings, setForecastSettings] = useState<ForecastSettings>(
    defaultForecastSettings
  );
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // TODO: Replace with actual API calls
  // const { data: settingsData, isLoading } = useForecastSettings();
  // const { mutateAsync: saveSettings, isPending: isSaving } = useSaveForecastSettings();

  // Update forecast settings - memoized to prevent re-renders
  const updateForecastSettings = useCallback(
    (settings: Partial<ForecastSettings>) => {
      setForecastSettings((prev) => ({ ...prev, ...settings }));
    },
    []
  );

  // Save forecast settings - memoized to prevent re-renders
  const saveForecastSettings = useCallback(async () => {
    setIsSaving(true);
    try {
      // TODO: Implement actual API call
      console.log("Saving forecast settings:", forecastSettings);
      // await saveSettings(forecastSettings);

      // Simulate API call
      await new Promise((resolve) => setTimeout(resolve, 1000));
    } catch (error) {
      console.error("Error saving forecast settings:", error);
    }
    setIsSaving(false);
  }, [forecastSettings]);

  // Toggle model activation
  const toggleModel = useCallback((modelId: string, isActive: boolean) => {
    setForecastSettings((prev) => ({
      ...prev,
      models: prev.models.map((model) =>
        model.id === modelId ? { ...model, isActive } : model
      ),
    }));
  }, []);

  // Update existing model
  const updateModel = useCallback((updatedModel: ForecastModel) => {
    setForecastSettings((prev) => ({
      ...prev,
      models: prev.models.map((model) =>
        model.id === updatedModel.id ? updatedModel : model
      ),
    }));
  }, []);

  // Add new model
  const addModel = useCallback((newModel: Omit<ForecastModel, "id">) => {
    const modelWithId: ForecastModel = {
      ...newModel,
      id: Date.now().toString(), // Simple ID generation
    };
    setForecastSettings((prev) => ({
      ...prev,
      models: [...prev.models, modelWithId],
    }));
  }, []);

  // Remove model
  const removeModel = useCallback((modelId: string) => {
    setForecastSettings((prev) => ({
      ...prev,
      models: prev.models.filter((model) => model.id !== modelId),
    }));
  }, []);

  // Memoize the context value to prevent unnecessary re-renders
  const contextValue = useMemo(
    () => ({
      forecastSettings,
      isLoading,
      isSaving,
      updateForecastSettings,
      saveForecastSettings,
      toggleModel,
      updateModel,
      addModel,
      removeModel,
    }),
    [
      forecastSettings,
      isLoading,
      isSaving,
      updateForecastSettings,
      saveForecastSettings,
      toggleModel,
      updateModel,
      addModel,
      removeModel,
    ]
  );

  return (
    <ForecastContext.Provider value={contextValue}>
      {children}
    </ForecastContext.Provider>
  );
}

export function useForecast() {
  const context = useContext(ForecastContext);
  if (context === undefined) {
    throw new Error("useForecast must be used within a ForecastProvider");
  }
  return context;
}
