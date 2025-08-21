# Streaming API Documentation

This document describes the streaming API implementation in the aqua-supply application.

## Overview

The streaming API provides real-time data streaming capabilities using Next.js App Router and the Web Streams API. It demonstrates how to implement server-sent events and streaming responses.

## API Endpoints

### GET /api/stream

Returns a simple streaming response with 5 chunks, each delayed by 400ms.

**Response Format:**

```
👋 starting stream...
chunk 1
chunk 2
chunk 3
chunk 4
chunk 5
✅ done.
```

**Headers:**

- `Content-Type: text/plain; charset=utf-8`
- `Cache-Control: no-cache, no-transform`

### POST /api/stream

Echoes back the request body line by line with a 250ms delay between lines.

**Request Body:** Plain text with newline-separated lines

**Response Format:**

```
echo 1: Line 1
echo 2: Line 2
echo 3: Line 3
```

## Implementation Details

### Server-Side (API Routes)

The streaming API is implemented in `apps/aqua-supply/pages/api/stream.ts`:

- Uses Next.js Pages Router with proper streaming headers
- Implements chunked transfer encoding for streaming responses
- Includes proper error handling and cleanup
- Supports both GET and POST methods

### Client-Side Components

#### StreamingDemo Component

Located at `apps/aqua-supply/components/streaming-demo.tsx`:

- Provides a user interface for testing streaming endpoints
- Supports both GET and POST streams
- Includes real-time visual feedback
- Handles stream cancellation and error states

#### useStreaming Hook

Located at `apps/aqua-supply/hooks/use-streaming.ts`:

- Reusable hook for consuming streaming APIs
- Manages streaming state (loading, content, errors)
- Provides stream control (start, stop, clear)
- Supports custom callbacks for chunk processing

## Usage Examples

### Basic Streaming Component

```tsx
import { StreamingDemo } from "../components/streaming-demo";

function MyPage() {
  return (
    <div>
      <h1>Streaming Demo</h1>
      <StreamingDemo />
    </div>
  );
}
```

### Custom Streaming Hook Usage

```tsx
import { useStreaming } from "../hooks/use-streaming";

function MyComponent() {
  const { isStreaming, content, error, startStream, stopStream } = useStreaming(
    {
      onChunk: (chunk) => console.log("Received chunk:", chunk),
      onComplete: () => console.log("Stream completed"),
      onError: (error) => console.error("Stream error:", error),
    }
  );

  const handleStartStream = async () => {
    await startStream("/api/stream", {
      method: "POST",
      body: "Hello\nWorld",
      headers: { "Content-Type": "text/plain" },
    });
  };

  return (
    <div>
      <button onClick={handleStartStream} disabled={isStreaming}>
        Start Stream
      </button>
      <button onClick={stopStream} disabled={!isStreaming}>
        Stop Stream
      </button>
      <pre>{content}</pre>
      {error && <div className="error">{error}</div>}
    </div>
  );
}
```

## Testing

### Manual Testing

1. Start the development server: `npm run dev`
2. Navigate to `/streaming-demo` to test the UI
3. Use the controls to start/stop streams and view real-time output

### Automated Testing

Run the test script to verify API functionality:

```bash
cd apps/aqua-supply
node test-streaming.js
```

## Key Features

- **Real-time Streaming**: Uses Web Streams API for efficient streaming
- **Error Handling**: Comprehensive error handling with user-friendly messages
- **Stream Control**: Ability to start, stop, and cancel streams
- **Visual Feedback**: Loading states and progress indicators
- **Reusable Components**: Modular design for easy integration
- **TypeScript Support**: Full type safety throughout the implementation

## Browser Compatibility

The streaming implementation uses modern web APIs:

- `ReadableStream` (supported in all modern browsers)
- `AbortController` (supported in all modern browsers)
- `TextDecoder` (supported in all modern browsers)

For older browser support, consider adding polyfills or implementing fallback mechanisms.

## Performance Considerations

- Uses chunked transfer encoding for efficient streaming
- Implements proper cleanup to prevent memory leaks
- Supports stream cancellation to stop unnecessary processing
- Efficient chunk processing with minimal overhead

## Security Considerations

- Input validation on POST requests
- Proper error handling to prevent information disclosure
- Content-Type headers to prevent MIME confusion
- No sensitive data in stream responses
