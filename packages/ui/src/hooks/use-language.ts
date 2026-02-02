import { useTranslation } from "./use-translation";

const LANGUAGE_STORAGE_KEY = "i18n_language";

export type SupportedLanguage = "en" | "te";

/**
 * Hook to manage language switching with localStorage persistence
 */
export const useLanguage = () => {
  const { i18n: i18nInstance } = useTranslation();

  const currentLanguage = (i18nInstance.language || "en") as SupportedLanguage;

  const changeLanguage = (language: SupportedLanguage) => {
    i18nInstance.changeLanguage(language);
    if (typeof window !== "undefined") {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
    }
  };

  const toggleLanguage = () => {
    const newLanguage = currentLanguage === "te" ? "en" : "te";
    changeLanguage(newLanguage);
  };

  return {
    currentLanguage,
    changeLanguage,
    toggleLanguage,
    isTelugu: currentLanguage === "te",
    isEnglish: currentLanguage === "en",
  };
};
