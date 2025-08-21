import React, { useState, useCallback } from "react";
import { Button } from "./ui/button";
import { Box } from "./ui/box";
import { Textarea } from "./ui/textarea";
import { Badge } from "./ui/badge";
import { Loader2, Play, Square, Send } from "lucide-react";
import { useStreaming } from "../hooks/use-streaming";

interface StreamingDemoProps {
  className?: string;
}

export function StreamingDemo({ className }: StreamingDemoProps) {
  const [postData, setPostData] = useState("Line 1\nLine 2\nLine 3");

  const {
    isStreaming,
    content: streamContent,
    error,
    startStream,
    stopStream,
    clearContent,
  } = useStreaming();

  const handleStartStream = useCallback(
    async (endpoint: "GET" | "POST", body?: RequestInit["body"]) => {
      const url = "/api/stream";
      const options: RequestInit = {
        method: endpoint,
        headers: {
          "Content-Type": "application/json",
        },
      };

      if (endpoint === "POST") {
        options.body = postData;
      }

      await startStream(url, options);
    },
    [startStream, postData]
  );

  return (
    <div className={`space-y-6 ${className}`}>
      <Box className="border rounded-lg p-6 bg-card">
        <div className="mb-4">
          <h2 className="text-xl font-semibold flex items-center gap-2">
            <Play className="h-5 w-5" />
            Streaming API Demo
          </h2>
          <p className="text-sm text-muted-foreground">
            Test the streaming API endpoints with real-time data flow
          </p>
        </div>
        <div className="space-y-4">
          {/* Controls */}
          <div className="flex flex-wrap gap-2">
            <Button
              onClick={() => handleStartStream("GET")}
              disabled={isStreaming}
              className="flex items-center gap-2"
            >
              {isStreaming ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Play className="h-4 w-4" />
              )}
              Start GET Stream
            </Button>

            <Button
              onClick={() => handleStartStream("POST")}
              disabled={isStreaming}
              variant="outline"
              className="flex items-center gap-2"
            >
              {isStreaming ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              Start POST Stream
            </Button>

            <Button
              onClick={stopStream}
              disabled={!isStreaming}
              variant="destructive"
              className="flex items-center gap-2"
            >
              <Square className="h-4 w-4" />
              Stop Stream
            </Button>

            <Button onClick={clearContent} variant="outline" size="sm">
              Clear
            </Button>
          </div>

          {/* POST Data Input */}
          <div className="space-y-2">
            <label className="text-sm font-medium">
              POST Data (for POST stream):
            </label>
            <Textarea
              value={postData}
              onChange={(e) => setPostData(e.target.value)}
              placeholder="Enter data to stream back..."
              rows={3}
              disabled={isStreaming}
            />
          </div>

          {/* Status */}
          <div className="flex items-center gap-2">
            <Badge variant={isStreaming ? "default" : "secondary"}>
              {isStreaming ? "Streaming..." : "Idle"}
            </Badge>
            {error && <Badge variant="destructive">Error: {error}</Badge>}
          </div>

          {/* Stream Output */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Stream Output:</label>
            <div className="relative">
              <pre className="bg-muted p-4 rounded-md text-sm font-mono whitespace-pre-wrap min-h-[200px] max-h-[400px] overflow-y-auto border">
                {streamContent || "No stream content yet..."}
              </pre>
              {isStreaming && (
                <div className="absolute top-2 right-2">
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                </div>
              )}
            </div>
          </div>
        </div>
      </Box>
    </div>
  );
}
