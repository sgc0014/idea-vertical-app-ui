/**
 * Normalize global filter values that may be stored as array strings.
 * e.g. "['Aldi, Inc.']" or "[\"Aldi, Inc.\"]" -> "Aldi, Inc."
 * Handles manifest default values (single-quoted or JSON). Used by dashboard
 * charts, alert queries, and threshold dropdowns so filters stay in sync.
 */
export function extractIfArrayString(input: string): string;
export function extractIfArrayString(input: unknown): unknown;
export function extractIfArrayString(input: unknown): unknown {
  if (typeof input !== "string") return input;
  const s = input.trim();
  try {
    const parsed = JSON.parse(s);
    if (
      Array.isArray(parsed) &&
      parsed.length === 1 &&
      typeof parsed[0] === "string"
    ) {
      return parsed[0];
    }
    return input;
  } catch {
    // Manifest often uses single-quoted default: "['Aldi, Inc.']" which is not valid JSON
    const singleQuotedMatch = s.match(/^\s*\[\s*'([^']*)'\s*\]\s*$/);
    if (singleQuotedMatch) {
      return singleQuotedMatch[1];
    }
    return input;
  }
}

/**
 * Parse a filter value that may represent multiple selected values.
 * Handles JSON array strings e.g. '["id1","id2"]' -> ["id1","id2"]
 * Falls back to wrapping a plain string in an array.
 */
export function parseMultiSelectValues(input: unknown): string[] {
  if (typeof input !== "string" || !input.trim()) return [];
  const s = input.trim();
  try {
    const parsed = JSON.parse(s);
    if (Array.isArray(parsed)) {
      return parsed.filter((v): v is string => typeof v === "string");
    }
  } catch {
    // Not JSON — treat as single value
  }
  return [s];
}
