import { AgentObservability } from '@/hooks/data-fetching/useAgentsObservability';
import { ModelObservability } from '@/hooks/data-fetching/useModelsObservability';

export function exportToCSV<T extends Record<string, any>>(
  data: T[],
  filename: string,
  headers: { key: keyof T; label: string }[]
): void {
  if (data.length === 0) {
    console.warn('No data to export');
    return;
  }

  try {
    // Create CSV content
    const csvHeaders = headers.map(h => h.label).join(',');
    const csvRows = data.map(row =>
      headers
        .map(header => {
          const value = row[header.key];
          // Handle different data types and escape commas
          if (typeof value === 'string' && value.includes(',')) {
            return `"${value}"`;
          }
          return value;
        })
        .join(',')
    );

    const csvContent = [csvHeaders, ...csvRows].join('\n');

    // Create and download file
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `${filename}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  } catch (error) {
    console.error('Error exporting CSV:', error);
    throw error;
  }
}

export function exportAgentsData(data: {
  agents: AgentObservability[];
  totalCost: string | number;
}): void {
  const headers = [
    { key: 'name' as keyof AgentObservability, label: 'Name' },
    { key: 'createdBy' as keyof AgentObservability, label: 'Created By' },
    { key: 'visibility' as keyof AgentObservability, label: 'Visibility' },
    { key: 'inputTokens' as keyof AgentObservability, label: 'Input Tokens' },
    { key: 'outputTokens' as keyof AgentObservability, label: 'Output Tokens' },
    { key: 'cost' as keyof AgentObservability, label: 'Cost ($)' },
    { key: 'isMultiAgent' as keyof AgentObservability, label: 'Multi Agent' },
  ];

  // Add total cost as a summary row
  const dataWithTotal = [
    ...data.agents,
    {
      id: 'total',
      name: 'TOTAL',
      createdBy: '',
      visibility: '',
      inputTokens: data.agents.reduce((sum, agent) => sum + agent.inputTokens, 0),
      outputTokens: data.agents.reduce((sum, agent) => sum + agent.outputTokens, 0),
      cost: data.agents.reduce((sum, agent) => sum + agent.cost, 0),
      isMultiAgent: false,
    } as AgentObservability,
  ];

  exportToCSV(dataWithTotal, 'agents-observability', headers);
}

export function exportModelsData(data: {
  models: ModelObservability[];
  totalCost: string | number;
}): void {
  const headers = [
    { key: 'name' as keyof ModelObservability, label: 'LLM Name' },
    { key: 'inputTokens' as keyof ModelObservability, label: 'Input Tokens' },
    { key: 'outputTokens' as keyof ModelObservability, label: 'Output Tokens' },
    { key: 'totalCost' as keyof ModelObservability, label: 'Total Cost ($)' },
  ];

  // Add total cost as a summary row
  const dataWithTotal = [
    ...data.models,
    {
      id: 'total',
      name: 'TOTAL',
      inputTokens: data.models.reduce((sum, model) => sum + model.inputTokens, 0),
      outputTokens: data.models.reduce((sum, model) => sum + model.outputTokens, 0),
      totalCost: data.models.reduce((sum, model) => sum + model.totalCost, 0),
    } as ModelObservability,
  ];

  exportToCSV(dataWithTotal, 'models-observability', headers);
}
