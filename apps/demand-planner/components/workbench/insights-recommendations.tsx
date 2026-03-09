import React, { useState, useMemo } from "react";
import { Lightbulb, ChevronUp, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { parseInsightsText, Insight } from "@/utilities/parse-insights";
import InlineComparison from "./inline-comparison";
import { InfoIcon } from "@workspace/ui/components/dashboard/info-icon";

export type { Insight };

interface InsightsRecommendationsProps {
  insightsText?: string | null;
  isLoading?: boolean;
  error?: Error | null;
  sku?: string | null;
  className?: string;
  onIgnore?: (id: string) => void;
  onAddNote?: (id: string, note: string) => void;
  mlBuilderId?: string | null;
  runIdentifierId?: string | null;
  yrWkNb?: string | null;
  aggregatedColumn?: string | null;
}

export default function InsightsRecommendations({
  insightsText,
  isLoading = false,
  error = null,
  sku = null,
  className,
  mlBuilderId,
  runIdentifierId,
  yrWkNb,
  aggregatedColumn,
}: InsightsRecommendationsProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [expandedInsights, setExpandedInsights] = useState<Set<string>>(
    new Set()
  );

  // Parse insights text into structured insights
  const insights = useMemo(() => {
    if (!insightsText) return [];
    return parseInsightsText(insightsText, sku || undefined);
  }, [insightsText, sku]);

  const visibleInsights = insights;

  const toggleInsightExpansion = (id: string) => {
    setExpandedInsights((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(id)) {
        newSet.delete(id);
      } else {
        newSet.add(id);
      }
      return newSet;
    });
  };

  const isContentLong = (content: string, maxLength: number = 200) => {
    return content.length > maxLength;
  };

  const truncateContent = (content: string, maxLength: number = 200) => {
    if (content.length <= maxLength) return content;
    return content.substring(0, maxLength).trim() + "...";
  };

  const is404Error = (error: Error | null): boolean => {
    if (!error) return false;
    const message = error.message || "";
    return (
      message.includes("404") ||
      message.includes("status: 404") ||
      message.includes("No ML runs found")
    );
  };

  return (
    <div
      className={cn(
        "bg-white dark:bg-background rounded-xl border border-gray-200 dark:border-gray-800 ",
        className
      )}
    >
      {/* Header */}
      <div
        className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-800 cursor-pointer hover:bg-gray-50/50 dark:hover:bg-gray-800/30 transition-colors"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-center gap-3">
          <Lightbulb className="h-5 w-5 text-yellow-500 dark:text-yellow-400" />
          <h2 className="text-base font-semibold text-gray-900 dark:text-text">
            Insights & Recommendations
          </h2>
          <InfoIcon infoTag="insights-recommendations" size={14} />
          <Badge variant="default" className="bg-blue-500 text-white border-0">
            {visibleInsights.length}
          </Badge>
        </div>
        {isExpanded ? (
          <ChevronUp className="h-5 w-5 text-gray-400" />
        ) : (
          <ChevronDown className="h-5 w-5 text-gray-400" />
        )}
      </div>

      {/* Content */}
      {isExpanded && (
        <div className="p-4 space-y-3  overflow-y-auto scrollbar-thin scrollbar-thumb-gray-300 dark:scrollbar-thumb-gray-700 scrollbar-track-transparent">
          {isLoading ? (
            <div className="space-y-3">
              {[...Array(3)].map((_, index) => (
                <div
                  key={index}
                  className="rounded-lg border-l-4 border-gray-300 dark:border-gray-700 p-3 bg-gray-50/50 dark:bg-gray-800/30"
                >
                  <div className="flex items-start gap-3">
                    <Skeleton className="h-7 w-7 rounded-lg flex-shrink-0" />
                    <div className="flex-1 min-w-0 space-y-2">
                      <Skeleton className="h-4 w-32" />
                      <Skeleton className="h-3 w-full" />
                      <Skeleton className="h-3 w-4/5" />
                      <Skeleton className="h-3 w-3/4" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : error && !is404Error(error) ? (
            <div className="text-center py-8 text-red-600 dark:text-red-400 text-sm">
              Error loading insights: {"Something went wrong. Please try again"}
            </div>
          ) : visibleInsights.length === 0 ? (
            <div className="text-center py-8 text-gray-500 dark:text-gray-400 text-sm">
              No insights available
            </div>
          ) : (
            visibleInsights.map((insight) => {
              const isInsightExpanded = expandedInsights.has(insight.id);
              const isLong = isContentLong(insight.content, 200);
              const displayContent = isInsightExpanded
                ? insight.content
                : truncateContent(insight.content, 200);

              return (
                <div
                  key={insight.id}
                  className={cn(
                    "rounded-lg shadow-sm  p-3 bg-gray-50/50 dark:bg-gray-800/30 transition-all"
                  )}
                >
                  <div className="flex items-start gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="space-y-2 ">
                        <p className="text-sm bg-[#1CC7FE0D]  text-gray-600 dark:text-gray-400 leading-relaxed whitespace-pre-wrap break-words">
                          {displayContent}
                        </p>
                        <div className="flex items-center gap-3 flex-wrap">
                          {isLong && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleInsightExpansion(insight.id);
                              }}
                              className="text-xs text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 font-medium transition-colors"
                            >
                              {isInsightExpanded ? "Show less" : "Read more"}
                            </button>
                          )}
                        </div>
                        {mlBuilderId &&
                          runIdentifierId &&
                          yrWkNb &&
                          aggregatedColumn && (
                            <InlineComparison
                              mlBuilderId={mlBuilderId}
                              runIdentifierId={runIdentifierId}
                              yrWkNb={yrWkNb}
                              aggregatedColumn={aggregatedColumn}
                            />
                          )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
