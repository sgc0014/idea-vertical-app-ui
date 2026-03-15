import { create } from "zustand";

interface CapturedResponse {
  queryKey: unknown[];
  data: unknown;
  endpoint: string;
  capturedAt: number;
}

interface CopilotDataStore {
  responses: Record<string, CapturedResponse>;
  setResponse: (key: string, response: CapturedResponse) => void;
  clearResponses: () => void;
  getSnapshot: () => string;
}

const MAX_SNAPSHOT_SIZE = 50_000; // ~50KB cap for LLM context
const MAX_ARRAY_ITEMS = 20;
const MAX_STRING_LENGTH = 200;
const MAX_ENTRIES = 30;

function summarizeValue(value: unknown, depth = 0): unknown {
  if (depth > 4) return "[nested]";

  if (value === null || value === undefined) return value;

  if (typeof value === "string") {
    // Skip base64/binary-looking strings
    if (value.length > 100 && /^[A-Za-z0-9+/=]+$/.test(value)) {
      return "[binary data]";
    }
    return value.length > MAX_STRING_LENGTH
      ? value.slice(0, MAX_STRING_LENGTH) + "..."
      : value;
  }

  if (typeof value === "number" || typeof value === "boolean") return value;

  if (Array.isArray(value)) {
    const truncated = value.slice(0, MAX_ARRAY_ITEMS).map((item) => summarizeValue(item, depth + 1));
    if (value.length > MAX_ARRAY_ITEMS) {
      return [...truncated, `... (${value.length} total items)`];
    }
    return truncated;
  }

  if (typeof value === "object") {
    const result: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      result[k] = summarizeValue(v, depth + 1);
    }
    return result;
  }

  return String(value);
}

export const useCopilotDataStore = create<CopilotDataStore>((set, get) => ({
  responses: {},

  setResponse: (key, response) =>
    set((state) => ({
      responses: { ...state.responses, [key]: response },
    })),

  clearResponses: () => set({ responses: {} }),

  getSnapshot: () => {
    const { responses } = get();
    const entries = Object.values(responses)
      .sort((a, b) => b.capturedAt - a.capturedAt)
      .slice(0, MAX_ENTRIES);

    const summary = entries.map((entry) => ({
      endpoint: entry.endpoint,
      data: summarizeValue(entry.data),
    }));

    let result = JSON.stringify(summary);
    if (result.length > MAX_SNAPSHOT_SIZE) {
      result = result.slice(0, MAX_SNAPSHOT_SIZE) + "...[truncated]";
    }
    return result;
  },
}));
