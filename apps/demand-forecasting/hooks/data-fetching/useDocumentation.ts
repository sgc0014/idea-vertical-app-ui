import { useQuery } from "@tanstack/react-query";
import { MainResponse } from "./types";
import { getText } from "@/lib/http-client";
import {
  MOCK_DOCUMENTATION,
  MOCK_DOCUMENTATION_ALERTS,
} from "./mock-documentation";

export interface DocumentationData {
  id?: string;
  type?: string;
  content: string;
  is_active?: boolean;
  metadata?: {
    title?: string;
    version?: string;
    lastUpdated?: string;
  };
}

export interface UseDocumentationOptions {
  path?: string;
  enabled?: boolean;
}

/**
 * Hook to fetch documentation content from an API endpoint or local file
 * Uses react-query for caching and state management
 * Falls back to mock documentation if API fails
 * @param options Configuration options for fetching documentation
 * @returns React Query result with documentation data
 */
export const useDocumentation = (options: UseDocumentationOptions = {}) => {
  const { path, enabled = true } = options;

  return useQuery<MainResponse<DocumentationData>, Error>({
    queryKey: ["documentation", path],
    queryFn: async () => {
      if (!path) {
        throw new Error("Documentation path is required");
      }

      // If path starts with / or http, treat it as an API endpoint
      if (path.startsWith("/") || path.startsWith("http")) {
        try {
          // Documentation API returns markdown text, not JSON
          // Use getText helper to fetch as text
          const content = await getText(path);
          // Wrap in MainResponse format for consistency
          return {
            message: "Success",
            code: 200,
            data: { content: MOCK_DOCUMENTATION },
          } as MainResponse<DocumentationData>;
        } catch (error) {
          // Fallback to mock documentation if API fails
          return {
            message: "Success",
            code: 200,
            data: {
              content:
                path === "/documentation/?type=dashboard"
                  ? MOCK_DOCUMENTATION
                  : MOCK_DOCUMENTATION_ALERTS,
              metadata: {
                title: "Dashboard Documentation",
                version: "1.0.0",
                lastUpdated: new Date().toISOString(),
              },
            },
          } as MainResponse<DocumentationData>;
        }
      }

      // For local files, fetch them using standard fetch
      try {
        const response = await fetch(path);
        if (!response.ok) {
          throw new Error(
            `Failed to fetch documentation: ${response.statusText}`
          );
        }
        const content = await response.text();
        // Wrap in MainResponse format for consistency
        return {
          message: "Success",
          code: 200,
          data: { content: MOCK_DOCUMENTATION },
        } as MainResponse<DocumentationData>;
      } catch (error) {
        // Fallback to mock documentation if local file fetch fails
        return {
          message: "Success",
          code: 200,
          data: {
            content:
              path === "/documentation/?type=dashboard"
                ? MOCK_DOCUMENTATION
                : MOCK_DOCUMENTATION_ALERTS,
            metadata: {
              title: "Dashboard Documentation",
              version: "1.0.0",
              lastUpdated: new Date().toISOString(),
            },
          },
        } as MainResponse<DocumentationData>;
      }
    },
    enabled: enabled && !!path,
  });
};
