import { useCallback, useState } from "react";
import { useStreamingResponse } from "./use-streaming";

interface UseStreamingMarkdownOptions {
  onContentUpdate?: (content: string) => void;
  onComplete?: () => void;
  onError?: (error: Error) => void;
  onFirstChunk?: (chunk: string) => void;
  autoScroll?: boolean;
  maxHeight?: string;
}

export const useStreamingMarkdown = (
  options: UseStreamingMarkdownOptions = {}
) => {
  const {
    onContentUpdate,
    onComplete,
    onError,
    onFirstChunk,
    autoScroll = true,
    maxHeight = "400px",
  } = options;

  const [isStreaming, setIsStreaming] = useState(false);
  const [content, setContent] = useState("");
  const [error, setError] = useState<string | null>(null);

  const {
    startStream,
    stopStream,
    isStreaming: isStreamingFromHook,
    content: streamContent,
    error: streamError,
  } = useStreamingResponse({
    onLoad: (chunk: string) => {
      setContent((prev) => {
        const newContent = prev + chunk;
        onContentUpdate?.(newContent);
        return newContent;
      });
    },
    onComplete: () => {
      setIsStreaming(false);
      onComplete?.();
    },
    onError: (error: Error) => {
      setError(error.message);
      setIsStreaming(false);
      onError?.(error);
    },
    onFirstChunk,
  });

  const startMarkdownStream = useCallback(
    async (url: string, init: RequestInit = {}) => {
      setIsStreaming(true);
      setError(null);
      setContent("");
      await startStream(url, init);
    },
    [startStream]
  );

  const stopMarkdownStream = useCallback(() => {
    stopStream();
    setIsStreaming(false);
  }, [stopStream]);

  const clearContent = useCallback(() => {
    setContent("");
    setError(null);
  }, []);

  return {
    // Streaming controls
    startStream: startMarkdownStream,
    stopStream: stopMarkdownStream,
    clearContent,

    // State
    isStreaming,
    content,
    error,

    // Renderer props
    rendererProps: {
      content,
      autoScroll,
      maxHeight,
    },
  };
};
