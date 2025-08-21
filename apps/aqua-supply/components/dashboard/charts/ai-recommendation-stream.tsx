import { StreamingMarkdownRenderer } from "@/components/ui/markdown-renderer";
import { Skeleton } from "@/components/ui/skeleton";
import { useStreamingResponse } from "@/hooks/use-streaming";
import React, { useEffect } from "react";

const RecommendationsSkeleton = () => {
  return (
    <div className="space-y-2">
      <Skeleton className="h-8 w-3/4 bg-gray-300" />
      <Skeleton className="h-8 w-full bg-gray-300" />
    </div>
  );
};

export const AiRecommendationStream = () => {
  const { startStream, content, stopStream, initialChunkLoaded } =
    useStreamingResponse();

  console.log("content", content);

  useEffect(() => {
    startStream(
      "http://34.207.68.98:8000/api/v1/sandhya/recommendation/recommend",
      {
        method: "POST",
        body: `{"lot_number":"string"}`,

        headers: {
          "Content-Type": "application/json",
        },
      }
    );
    return () => stopStream();
  }, []);

  return (
    <div
      className="space-y-4 my-4"
      style={{ WebkitUserSelect: "text", userSelect: "text" }}
    >
      {" "}
      {initialChunkLoaded ? (
        <StreamingMarkdownRenderer content={content} showCopyButton={true} />
      ) : (
        <RecommendationsSkeleton />
      )}
    </div>
  );
};
