import LoadingBar from "@/components/ui/loading-bar";
import { StreamingMarkdownRenderer } from "@/components/ui/markdown-renderer";
import { useLifeCycleChartRecommendation } from "@/hooks/data-fetching/useGetAIRecommendation";
import React from "react";

export const AiRecommendationStream = ({
  filter,
}: {
  filter?: Record<string, string>;
}) => {
  const { data: anamolyData, isLoading: isLoadingRecommendation } =
    useLifeCycleChartRecommendation({
      customer_po: filter?.["Customer PO"],
      lot_number: filter?.["Lot Number"],
      product_sku: filter?.["Product SKU"],
    });

  return (
    <div className="space-y-4 my-4 max-h-[550px] overflow-y-auto">
      {" "}
      {!isLoadingRecommendation ? (
        <StreamingMarkdownRenderer
          content={anamolyData?.data?.response ?? ""}
          showCopyButton={false}
        />
      ) : (
        <LoadingBar loading={true} endProgress={85} />
      )}
    </div>
  );
};
