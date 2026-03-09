import { useQuery } from "@tanstack/react-query";
import { MainResponse } from "./types";
import { getText } from "@/lib/http-client";
import {
  MOCK_DOCUMENTATION_WORKBENCH,
  MOCK_DOCUMENTATION_CONFIGURE_SOURCES,
} from "./mock-documentation.ts";

const getMockContent = (path: string) => {
  if (path.includes("configure-sources") || path.includes("sources")) {
    return { content: MOCK_DOCUMENTATION_CONFIGURE_SOURCES, title: "Source Documentation" };
  }
  return { content: MOCK_DOCUMENTATION_WORKBENCH, title: "Workbench Documentation" };
};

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

export const useDocumentation = (options: UseDocumentationOptions = {}) => {
  const { path, enabled = true } = options;
  return useQuery<MainResponse<DocumentationData>, Error>({
    queryKey: ["documentation", path],
    queryFn: async () => {
      if (!path) {
        throw new Error("Documentation path is required");
      }

      const mock = getMockContent(path);

      if (path.startsWith("/") || path.startsWith("http")) {
        try {
          const text = await getText(path);
          return {
            message: "Success",
            code: 200,
            data: { content: text },
          } as MainResponse<DocumentationData>;
        } catch {
          return {
            message: "Success",
            code: 200,
            data: {
              content: mock.content,
              metadata: { title: mock.title, version: "1.0.0", lastUpdated: new Date().toISOString() },
            },
          } as MainResponse<DocumentationData>;
        }
      }

      try {
        const response = await fetch(path);
        if (!response.ok) throw new Error(`Failed to fetch documentation: ${response.statusText}`);
        const content = await response.text();
        return { message: "Success", code: 200, data: { content } } as MainResponse<DocumentationData>;
      } catch {
        
        return {
          message: "Success",
          code: 200,
          data: {
            content: mock.content,
            metadata: { title: mock.title, version: "1.0.0", lastUpdated: new Date().toISOString() },
          },
        } as MainResponse<DocumentationData>;
      }
    },
    enabled: enabled && !!path,
  });
};
