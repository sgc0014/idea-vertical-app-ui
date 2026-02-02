import { LifeCycleChartAnomaliesResponse } from "@/hooks/data-fetching/useGetAIRecommendation";
import React from "react";
import { AlertTriangle, Quote, TrendingUp } from "lucide-react";
import { Separator } from "@workspace/ui/components/separator";
import { useTranslation } from "@workspace/ui/hooks/use-translation";

export const RecommendationComponent = ({
  data,
}: {
  data?: LifeCycleChartAnomaliesResponse;
}) => {
  const { t } = useTranslation();
  if (!data) return null;
  return (
    <div className="bg-background-second rounded-lg p-4 pt-2 space-y-4">
      <Separator />
      <div className="bg-background-first rounded-lg p-4">
        <div className="flex items-center gap-2 mb-3">
          <AlertTriangle className="h-5 w-5 text-red-500" />
          <h3 className="font-semibold text-gray-900">{t("Issue")}</h3>
        </div>
        <p className="text-gray-700">{t(data.issue)}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-background-first rounded-lg p-4">
          <div className="flex items-center gap-2 mb-3">
            <Quote className="h-5 w-5 text-orange-500" />
            <h3 className="font-semibold text-orange-600">{t("Potential Causes")}</h3>
          </div>
          <ul className="space-y-2">
            {data.potential_causes.map((cause, index) => (
              <li key={index} className="flex items-start gap-2">
                <span className="w-2 h-2 bg-gray-400 rounded-full mt-2 flex-shrink-0"></span>
                <span className="text-gray-700 text-sm">{t(cause)}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-background-first rounded-lg p-4">
          <div className="flex items-center gap-2 mb-3">
            <TrendingUp className="h-5 w-5 text-green-500" />
            <h3 className="font-semibold text-green-600">{t("Recommendations")}</h3>
          </div>
          <ul className="space-y-2">
            {data.recommended_actions.map((action, index) => (
              <li key={index} className="flex items-start gap-2">
                <span className="w-2 h-2 bg-gray-400 rounded-full mt-2 flex-shrink-0"></span>
                <span className="text-gray-700 text-sm">{t(action)}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};
