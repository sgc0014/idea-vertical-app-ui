import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { useCopilotDataStore } from "@/lib/copilot-data-store";

/**
 * Subscribes to the React Query cache and captures all successful API responses
 * into the Zustand copilot data store for CopilotKit context.
 */
export function useCopilotDataCapture() {
  const queryClient = useQueryClient();
  const setResponse = useCopilotDataStore((s) => s.setResponse);

  useEffect(() => {
    const cache = queryClient.getQueryCache();

    const unsubscribe = cache.subscribe((event) => {
      if (
        event.type === "updated" &&
        event.query.state.status === "success" &&
        event.query.state.data != null
      ) {
        const queryKey = event.query.queryKey;
        const data = event.query.state.data;
        const key = JSON.stringify(queryKey);
        const endpoint =
          typeof queryKey[0] === "string" ? queryKey[0] : key;

        setResponse(key, {
          queryKey,
          data,
          endpoint,
          capturedAt: Date.now(),
        });
      }
    });

    return () => unsubscribe();
  }, [queryClient, setResponse]);
}
