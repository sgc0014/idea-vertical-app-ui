import LoadingBar from "@/components/ui/loading-bar";
import { StreamingMarkdownRenderer } from "@/components/ui/markdown-renderer";
import { useLifeCycleChartRecommendation } from "@/hooks/data-fetching/useGetAIRecommendation";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@workspace/ui/lib/utils";
import React, { useEffect } from "react";

export const AiRecommendationStream = ({
  filter,
  allowAnalysisToExpand = false,
}: {
  filter?: Record<string, string>;
  allowAnalysisToExpand?: boolean;
}) => {
  const { toast } = useToast();
  const {
    data: anamolyData,
    isLoading: isLoadingRecommendation,
    error,
  } = useLifeCycleChartRecommendation({
    customer_po: filter?.["Customer PO"],
    lot_number: filter?.["Lot Number"],
    product_sku: filter?.["Product SKU"],
    id: filter?.["Anomaly ID"],
  });

  useEffect(() => {
    if (anamolyData && anamolyData.status !== 200) {
      toast({
        title: "Error",
        description: "Failed to load AI analysis",
        variant: "destructive",
      });
    }
  }, [anamolyData, toast]);

  console.log(error, anamolyData);
  return (
    <div
      className={cn(
        "space-y-4 my-4 ",
        allowAnalysisToExpand ? "max-h-auto " : "max-h-[550px] overflow-y-auto"
      )}
    >
      {" "}
      {!isLoadingRecommendation ? (
        <StreamingMarkdownRenderer
          content={anamolyData?.data?.response ?? ""}
          showCopyButton={false}
          allowCompleteHeight={allowAnalysisToExpand}
        />
      ) : (
        <LoadingBar loading={true} endProgress={85} />
      )}
    </div>
  );
};
