import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  ReactNode,
  useEffect,
} from "react";

export interface DocumentationPanelContextType {
  isOpen: boolean;
  isEnabled: boolean;
  openPanel: () => void;
  closePanel: () => void;
  togglePanel: () => void;
  enablePanel: () => void;
  disablePanel: () => void;
  scrollToSection: (sectionId: string) => void;
  currentSectionId: string | null;
  documentationPath: string | null;
  setDocumentationPath: (path: string | null) => void;
}

const DocumentationPanelContext = createContext<
  DocumentationPanelContextType | undefined
>(undefined);

const STORAGE_KEY = "documentation_panel_enabled";
const PANEL_WIDTH_STORAGE_KEY = "documentation_panel_width";

export interface DocumentationPanelProviderProps {
  children: ReactNode;
  defaultEnabled?: boolean;
  defaultOpen?: boolean;
}

export const DocumentationPanelProvider = ({
  children,
  defaultEnabled = false,
  defaultOpen = false,
}: DocumentationPanelProviderProps) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const [isEnabled, setIsEnabled] = useState(defaultEnabled);
  const [currentSectionId, setCurrentSectionId] = useState<string | null>(null);
  const [documentationPath, setDocumentationPathState] = useState<
    string | null
  >(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === null) return;
    setIsEnabled(stored === "true");
  }, [defaultEnabled]);

  // Persist enabled state to localStorage
  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem(STORAGE_KEY, String(isEnabled));
    }
  }, [isEnabled]);

  const openPanel = useCallback(() => {
    if (isEnabled) {
      setIsOpen(true);
    }
  }, [isEnabled]);

  const closePanel = useCallback(() => {
    setIsOpen(false);
    setCurrentSectionId(null);
  }, []);

  const togglePanel = useCallback(() => {
    if (isOpen) {
      closePanel();
    } else {
      openPanel();
    }
  }, [isOpen, openPanel, closePanel]);

  const enablePanel = useCallback(() => {
    setIsEnabled(true);
  }, []);

  const disablePanel = useCallback(() => {
    setIsEnabled(false);
    setIsOpen(false);
    setCurrentSectionId(null);
  }, []);

  const scrollToSection = useCallback(
    (sectionId: string) => {
      setCurrentSectionId(sectionId);
      if (!isOpen && isEnabled) {
        setIsOpen(true);
      }
      // Small delay to ensure panel is rendered before scrolling
      setTimeout(() => {
        const element = document.getElementById(sectionId);
        if (element) {
          element.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }, 100);
    },
    [isOpen, isEnabled]
  );

  const setDocumentationPath = useCallback((path: string | null) => {
    setDocumentationPathState(path);
  }, []);

  return (
    <DocumentationPanelContext.Provider
      value={{
        isOpen,
        isEnabled,
        openPanel,
        closePanel,
        togglePanel,
        enablePanel,
        disablePanel,
        scrollToSection,
        currentSectionId,
        documentationPath,
        setDocumentationPath,
      }}
    >
      {children}
    </DocumentationPanelContext.Provider>
  );
};

export const useDocumentationPanel = (): DocumentationPanelContextType => {
  const context = useContext(DocumentationPanelContext);
  if (context === undefined) {
    throw new Error(
      "useDocumentationPanel must be used within a DocumentationPanelProvider"
    );
  }
  return context;
};
