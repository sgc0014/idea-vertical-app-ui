export interface Insight {
  id: string;
  type: "anomaly" | "suggestion" | "warning" | "info";
  title: string;
  content: string;
  sku?: string;
  ignored?: boolean;
  note?: string;
}

/**
 * Parses insights text from the API into structured insight objects
 */
export function parseInsightsText(
  insightsText: string,
  sku?: string
): Insight[] {
  const insights: Insight[] = [];

  // Look for model selection/suggestion patterns
  if (
    insightsText.includes("selected") ||
    insightsText.includes("best model") ||
    insightsText.includes("MAPE")
  ) {
    // Extract model information
    const modelMatch = insightsText.match(
      /(?:best model|selected|chosen)\s+[^:]+:\s*([^\n]+)/i
    );
    const mapeMatch = insightsText.match(/MAPE[:\s]+([0-9.]+)%?/i);
    const modelName = insightsText.match(
      /(?:Model \d+\s*\([^)]+\)|(?:XGBoost|Holt-Winters|Exponential Smoothing|ES|Holt))/i
    )?.[0];

    if (modelMatch || mapeMatch || modelName) {
      const title = modelName ? `LLM Insights` : "LLM Insights";
      let content = insightsText; // First 500 chars
      if (insightsText.length > 500) {
        content += "...";
      }

      insights.push({
        id: `model-suggestion-${Date.now()}`,
        type: "suggestion",
        title,
        content: content,
        sku,
      });
    }
  }

  // Look for anomaly patterns
  if (
    insightsText.toLowerCase().includes("anomaly") ||
    insightsText.toLowerCase().includes("drop") ||
    insightsText.toLowerCase().includes("decrease")
  ) {
    const anomalyMatch = insightsText.match(
      /(?:anomaly|drop|decrease)[^:]*:\s*([^\n]+)/i
    );
    if (anomalyMatch || insightsText.toLowerCase().includes("%")) {
      const title = "Demand Anomaly Detected";
      let content = insightsText.substring(0, 300);
      if (insightsText.length > 300) {
        content += "...";
      }

      insights.push({
        id: `anomaly-${Date.now()}`,
        type: "anomaly",
        title,
        content,
        sku,
      });
    }
  }

  // If no structured insights found, create a general info insight
  if (insights.length === 0 && insightsText.trim()) {
    const title = "Model Performance Insights";
    const content =
      insightsText.length > 400
        ? insightsText.substring(0, 400) + "..."
        : insightsText;

    insights.push({
      id: `general-insight-${Date.now()}`,
      type: "info",
      title,
      content,
      sku,
    });
  }

  return insights;
}
