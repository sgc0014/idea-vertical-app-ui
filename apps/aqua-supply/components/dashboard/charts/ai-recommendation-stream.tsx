import { StreamingMarkdownRenderer } from "@/components/ui/markdown-renderer";
import { Skeleton } from "@/components/ui/skeleton";
import { useStreamingResponse } from "@/hooks/use-streaming";
import React, { useEffect } from "react";

const BASE_URL = process.env.NEXT_PUBLIC_STREAM_API_BASE_URL;

const RecommendationsSkeleton = () => {
  return (
    <div className="space-y-2">
      <Skeleton className="h-8 w-3/4 bg-gray-300" />
      <Skeleton className="h-8 w-full bg-gray-300" />
    </div>
  );
};

export const AiRecommendationStream = ({
  filter,
}: {
  filter?: Record<string, string>;
}) => {
  const { startStream, content, stopStream, initialChunkLoaded } =
    useStreamingResponse();

  useEffect(() => {
    // Set this up after BE cleans up the endpoint
    startStream(
      BASE_URL + "/api/v1/sandhya/recommendation/recommend",

      {
        method: "POST",
        body: `{
  "lot_number": "${filter?.["Lot Number"]}",
  "sale_order": "${filter?.["Customer PO"]}"
}`,

        headers: {
          "Content-Type": "application/json",
        },
      }
    );
    return () => stopStream();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="space-y-4 my-4">
      {" "}
      {initialChunkLoaded ? (
        <StreamingMarkdownRenderer content={content} showCopyButton={false} />
      ) : (
        <RecommendationsSkeleton />
      )}
    </div>
  );
};
