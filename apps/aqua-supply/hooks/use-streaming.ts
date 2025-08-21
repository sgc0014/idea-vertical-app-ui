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

      let reader: ReadableStreamDefaultReader<Uint8Array> | null = null;
      const decoder = new TextDecoder();
      let aborted = false;

      // helper: fire first-chunk once
      const handleFirstChunk = (chunk: string) => {
        if (!initialChunkLoaded && chunk) {
          setInitialChunkLoaded(true);
          onFirstChunk?.(chunk);
        }
      };

      // helper: append a delivered piece (already parsed/framed)
      const deliver = (piece: string) => {
        if (!piece) return;
        handleFirstChunk(piece);
        setContent((prev) => prev + piece);
        onLoad?.(piece);
      };

      // --- tolerant streaming parser ---
      // Works with:
      //  - Proper SSE (data: ... lines separated by blank lines)
      //  - "SSE-like" where lines come without 'data:' and events are blank-line separated
      //  - Plain line/NDJSON streams (we'll emit on newlines too)
      let textBuffer = ""; // carries partial text across chunks
      let messageLines: string[] = []; // accumulates current message lines

      const flushMessage = () => {
        if (!messageLines.length) return;
        // Join with '\n' to preserve multi-line messages
        const msg = messageLines.join("\n");
        if (msg) deliver(msg);
        messageLines = [];
      };

      const processText = (text: string, isEventStream: boolean) => {
        textBuffer += text;

        let nl: number;
        while ((nl = textBuffer.indexOf("\n")) >= 0) {
          // extract one line; normalize CRLF -> LF
          let line = textBuffer.slice(0, nl);
          textBuffer = textBuffer.slice(nl + 1);
          if (line.endsWith("\r")) line = line.slice(0, -1);

          if (line === "") {
            // blank line usually signals end of an event in SSE
            // also serves as delimiter for non-'data:' servers that still separate events by blank lines
            flushMessage();
            continue;
          }

          if (isEventStream) {
            // Proper SSE comment line — ignore
            if (line.startsWith(":")) continue;

            if (line.startsWith("data:")) {
              // Strip the 'data:' prefix and optional leading space
              let data = line.slice(5);
              if (data.startsWith(" ")) data = data.slice(1);
              messageLines.push(data);
              continue;
            }

            // Ignore other SSE fields (id:, event:, retry:) for now
            // If a server sends SSE without 'data:', accept the raw line
            messageLines.push(line);
          } else {
            // Non-SSE: treat each line as a complete message line.
            // If the sender is NDJSON (one JSON object per line), you may
            // want to deliver line-by-line. We'll deliver line + '\n' so
            // the consumer gets a continuous stream just like raw mode.
            deliver(line + "\n");
          }
        }
      };

      // Finalize on stream end
      const finish = (isEventStream: boolean) => {
        // Final flush of decoder remainder
        const remainder = decoder.decode();
        if (remainder) processText(remainder, isEventStream);

        if (isEventStream) {
          // If server ended without trailing blank line, emit what we have.
          // For non-SSE we already delivered line-by-line.
          if (textBuffer) {
            let line = textBuffer;
            if (line.endsWith("\r")) line = line.slice(0, -1);
            // Try 'data:' if present, otherwise accept raw
            if (line.startsWith("data:")) {
              let data = line.slice(5);
              if (data.startsWith(" ")) data = data.slice(1);
              messageLines.push(data);
            } else if (line !== "") {
              messageLines.push(line);
            }
            textBuffer = "";
          }
          flushMessage();
        } else {
          // Non-SSE: any leftover partial line—emit as-is
          if (textBuffer) {
            deliver(textBuffer);
            textBuffer = "";
          }
        }
      };

      try {
        const response = await fetch(url, {
          ...init,
          signal: controller.signal,
        });
        if (!response.ok)
          throw new Error(`HTTP ${response.status} ${response.statusText}`);
        if (!response.body) throw new Error("No Response Body");

        const contentType = response.headers.get("content-type") || "";
        const isEventStream = /text\/event-stream/i.test(contentType);

        reader = response.body.getReader();

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          const decoded = decoder.decode(value, { stream: true });
          processText(decoded, isEventStream);
        }

        finish(isEventStream);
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
    [onLoad, onComplete, onError, onFirstChunk, initialChunkLoaded]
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
