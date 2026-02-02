"use client";

import React, { ReactNode, useEffect } from "react";
import { I18nextProvider } from "react-i18next";
import { addResources } from "../lib/i18n";
import i18n from "../lib/i18n";

export interface I18nProviderProps {
  children: ReactNode;
  resources?: Record<string, { translation: Record<string, string> }>;
  language?: string;
}

/**
 * I18n Provider that initializes i18next and makes it available to all child components
 * @param props - Provider props including resources and language
 */
export const I18nProvider = ({ children, resources }: I18nProviderProps) => {
  useEffect(() => {
    if (resources) {
      addResources(resources);
    }
  }, [resources]);

  // Language is now managed by localStorage via i18n initialization
  // No need to set it here as it's loaded from localStorage in i18n.ts

  return <I18nextProvider i18n={i18n}>{children}</I18nextProvider>;
};
