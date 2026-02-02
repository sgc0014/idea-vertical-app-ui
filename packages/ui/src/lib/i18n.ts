import i18n from "i18next";
import { initReactI18next } from "react-i18next";

// Default resources - can be overridden by apps
const defaultResources = {
  en: {
    translation: {},
  },
  te: {
    translation: {},
  },
};

// Get language from localStorage or use default
const getStoredLanguage = (): string => {
  if (typeof window === "undefined") return "en";
  const stored = localStorage.getItem("i18n_language");
  return stored || "en";
};

// Initialize i18next if not already initialized
if (!i18n.isInitialized) {
  i18n.use(initReactI18next).init({
    resources: defaultResources,
    lng: getStoredLanguage(), // Load from localStorage
    fallbackLng: "en",
    interpolation: {
      escapeValue: false, // React already escapes values
    },
    react: {
      useSuspense: false, // Disable suspense for better compatibility
    },
  });
}

/**
 * Add or update translation resources
 * Apps can call this with their own resources
 */
export const addResources = (
  resources: Record<string, { translation: Record<string, string> }>
) => {
  Object.keys(resources).forEach((lang) => {
    i18n.addResourceBundle(
      lang,
      "translation",
      resources[lang].translation,
      true,
      true
    );
  });
};

export default i18n;
