import React, { useState } from "react";

export default function ApiTestPage() {
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);

  const testGetStream = async () => {
    setLoading(true);
    setResult("");

    try {
      const response = await fetch("/api/stream");

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error("No response body");
      }

      const decoder = new TextDecoder();

      while (true) {
        const { done, value } = await reader.read();

        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        setResult((prev) => prev + chunk);
      }
    } catch (error) {
      setResult(
        `Error: ${error instanceof Error ? error.message : "Unknown error"}`
      );
    } finally {
      setLoading(false);
    }
  };

  const testPostStream = async () => {
    setLoading(true);
    setResult("");

    try {
      const response = await fetch("/api/stream", {
        method: "POST",
        body: "Line 1\nLine 2\nLine 3",
        headers: {
          "Content-Type": "text/plain",
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error("No response body");
      }

      const decoder = new TextDecoder();

      while (true) {
        const { done, value } = await reader.read();

        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        setResult((prev) => prev + chunk);
      }
    } catch (error) {
      setResult(
        `Error: ${error instanceof Error ? error.message : "Unknown error"}`
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mx-auto py-8 space-y-6">
      <h1 className="text-3xl font-bold">API Test Page</h1>

      <div className="space-y-4">
        <button
          onClick={testGetStream}
          disabled={loading}
          className="px-4 py-2 bg-blue-500 text-white rounded disabled:opacity-50"
        >
          Test GET Stream
        </button>

        <button
          onClick={testPostStream}
          disabled={loading}
          className="px-4 py-2 bg-green-500 text-white rounded disabled:opacity-50"
        >
          Test POST Stream
        </button>
      </div>

      <div className="border rounded p-4 bg-gray-100">
        <h2 className="font-semibold mb-2">Result:</h2>
        <pre className="whitespace-pre-wrap">
          {result || "No result yet..."}
        </pre>
      </div>
    </div>
  );
}
