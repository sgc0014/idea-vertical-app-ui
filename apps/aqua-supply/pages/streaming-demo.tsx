import React from "react";
import { StreamingDemo } from "../components/streaming-demo";
import { Box } from "../components/ui/box";
import { Code } from "lucide-react";

export default function StreamingDemoPage() {
  return (
    <div className="container mx-auto py-8 space-y-6">
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold">Streaming API Demo</h1>
        <p className="text-muted-foreground">
          Test the streaming API endpoints with real-time data flow
        </p>
      </div>

      <StreamingDemo />

      <Box className="border rounded-lg p-6 bg-card">
        <div className="mb-4">
          <h2 className="text-xl font-semibold flex items-center gap-2">
            <Code className="h-5 w-5" />
            API Endpoints
          </h2>
          <p className="text-sm text-muted-foreground">
            Available streaming endpoints and their usage
          </p>
        </div>
        <div className="space-y-4">
          <div className="space-y-2">
            <h3 className="font-semibold">GET /api/stream</h3>
            <p className="text-sm text-muted-foreground">
              Returns a simple streaming response with 5 chunks, each delayed by
              400ms.
            </p>
            <pre className="bg-muted p-3 rounded text-sm font-mono">
              {`// Response format:
👋 starting stream...
chunk 1
chunk 2
chunk 3
chunk 4
chunk 5
✅ done.`}
            </pre>
          </div>

          <div className="space-y-2">
            <h3 className="font-semibold">POST /api/stream</h3>
            <p className="text-sm text-muted-foreground">
              Echoes back the request body line by line with a 250ms delay
              between lines.
            </p>
            <pre className="bg-muted p-3 rounded text-sm font-mono">
              {`// Request body: "Line 1\\nLine 2\\nLine 3"
// Response format:
echo 1: Line 1
echo 2: Line 2
echo 3: Line 3`}
            </pre>
          </div>
        </div>
      </Box>

      <Box className="border rounded-lg p-6 bg-card">
        <div className="mb-4">
          <h2 className="text-xl font-semibold">Features</h2>
          <p className="text-sm text-muted-foreground">
            What this demo showcases
          </p>
        </div>
        <div>
          <ul className="space-y-2 text-sm">
            <li className="flex items-center gap-2">
              <span className="w-2 h-2 bg-green-500 rounded-full" />
              Real-time streaming with ReadableStream API
            </li>
            <li className="flex items-center gap-2">
              <span className="w-2 h-2 bg-green-500 rounded-full" />
              AbortController for cancelling streams
            </li>
            <li className="flex items-center gap-2">
              <span className="w-2 h-2 bg-green-500 rounded-full" />
              Error handling and display
            </li>
            <li className="flex items-center gap-2">
              <span className="w-2 h-2 bg-green-500 rounded-full" />
              Visual feedback during streaming
            </li>
            <li className="flex items-center gap-2">
              <span className="w-2 h-2 bg-green-500 rounded-full" />
              Support for both GET and POST endpoints
            </li>
          </ul>
        </div>
      </Box>
    </div>
  );
}
