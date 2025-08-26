import { useCallback, useRef, useState } from "react";

type UseStreamingOptions = {
  onLoad?: (chunk: string) => void;
  onComplete?: () => void;
  onError?: (error: Error) => void;
  onFirstChunk?: (chunk: string) => void;
};

export const useStreamingResponse = (handlers: UseStreamingOptions = {}) => {
  const { onLoad, onComplete, onError, onFirstChunk } = handlers;

  const [isStreaming, setIsStreaming] = useState(false);
  const [content, setContent] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [initialChunkLoaded, setInitialChunkLoaded] = useState(false);

  const abortControllerRef = useRef<AbortController | null>(null);

  const startStream = useCallback(
    async (url: string, init: RequestInit = {}) => {
      // cancel any prior stream
      abortControllerRef.current?.abort();

      setIsStreaming(true);
      setError(null);
      setContent("");
      setInitialChunkLoaded(false);

      const controller = new AbortController();
      abortControllerRef.current = controller;

      const decoder = new TextDecoder();
      let reader: ReadableStreamDefaultReader<Uint8Array> | null = null;
      let aborted = false;
      let sawFirstChunk = false;

      // deliver raw decoded text directly
      const deliver = (piece: string) => {
        if (!piece) return;
        if (!sawFirstChunk) {
          sawFirstChunk = true;
          setInitialChunkLoaded(true);
          onFirstChunk?.(piece);
        }
        setContent((prev) => prev + piece);
        onLoad?.(piece);
      };

      try {
        const response = await fetch(url, {
          ...init,
          signal: controller.signal,
        });
        if (!response.ok) {
          throw new Error(`HTTP ${response.status} ${response.statusText}`);
        }
        if (!response.body) {
          throw new Error("No Response Body");
        }

        reader = response.body.getReader();

        // stream raw bytes -> text
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          const decoded = decoder.decode(value, { stream: true });
          deliver(decoded);
        }

        // final flush
        const flush = decoder.decode();
        if (flush) deliver(flush);
      } catch (e: any) {
        if (e?.name === "AbortError") {
          aborted = true; // silent cancel
        } else {
          const err = e instanceof Error ? e : new Error(String(e));
          setError(err.message);
          onError?.(err);
        }
      } finally {
        try {
          reader?.releaseLock();
        } catch {}
        abortControllerRef.current = null;
        setIsStreaming(false);
        if (!aborted) onComplete?.();
      }
    },
    [onLoad, onComplete, onError, onFirstChunk]
  );

  const stopStream = useCallback(() => {
    abortControllerRef.current?.abort();
  }, []);

  return {
    startStream,
    stopStream,
    isStreaming,
    content,
    error,
    initialChunkLoaded,
  };
};
