import { useState, useRef, useCallback } from "react";

interface UseStreamingOptions {
  onChunk?: (chunk: string) => void;
  onComplete?: () => void;
  onError?: (error: Error) => void;
}

interface UseStreamingReturn {
  isStreaming: boolean;
  content: string;
  error: string | null;
  startStream: (url: string, options?: RequestInit) => Promise<void>;
  stopStream: () => void;
  clearContent: () => void;
}

export function useStreaming(
  options: UseStreamingOptions = {}
): UseStreamingReturn {
  const [isStreaming, setIsStreaming] = useState(false);
  const [content, setContent] = useState("");
  const [error, setError] = useState<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const startStream = useCallback(
    async (url: string, requestOptions: RequestInit = {}) => {
      setIsStreaming(true);
      setContent("");
      setError(null);

      // Cancel any existing stream
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }

      abortControllerRef.current = new AbortController();

      try {
        const response = await fetch(url, {
          ...requestOptions,
          signal: abortControllerRef.current.signal,
        });

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        if (!response.body) {
          throw new Error("No response body");
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();

        while (true) {
          const { done, value } = await reader.read();

          if (done) break;

          const chunk = decoder.decode(value, { stream: true });
          setContent((prev) => {
            const newContent = prev + chunk;
            options.onChunk?.(chunk);
            return newContent;
          });
        }

        options.onComplete?.();
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          setError("Stream was cancelled");
        } else {
          const errorMessage =
            err instanceof Error ? err.message : "An error occurred";
          setError(errorMessage);
          options.onError?.(
            err instanceof Error ? err : new Error(errorMessage)
          );
        }
      } finally {
        setIsStreaming(false);
        abortControllerRef.current = null;
      }
    },
    [options]
  );

  const stopStream = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
  }, []);

  const clearContent = useCallback(() => {
    setContent("");
    setError(null);
  }, []);

  return {
    isStreaming,
    content,
    error,
    startStream,
    stopStream,
    clearContent,
  };
}
