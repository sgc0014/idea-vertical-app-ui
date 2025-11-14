import { DataTableColumn } from "../components/dashboard/charts/data-table";

/**
 * Converts table data to CSV format
 * @param data - Array of data rows
 * @param columns - Array of column definitions
 * @param includeHeaders - Whether to include column headers
 * @returns CSV string
 */
export const convertToCSV = (
  data: any[],
  columns: DataTableColumn[],
  includeHeaders: boolean = true
): string => {
  if (!data.length) return "";

  const csvRows: string[] = [];

  // Add headers if requested
  if (includeHeaders) {
    const headers = columns.map((col) => `"${col.title}"`).join(",");
    csvRows.push(headers);
  }

  // Add data rows
  data.forEach((row) => {
    const values = columns.map((col) => {
      const value = row[col.key];
      // Handle nested data
      if (col.type === "nested" && row.subtableData) {
        return `"${row.subtableData.length} items"`;
      }
      // Escape quotes and wrap in quotes
      const stringValue = String(value || "").replace(/"/g, '""');
      return `"${stringValue}"`;
    });
    csvRows.push(values.join(","));
  });

  return csvRows.join("\n");
};

/**
 * Downloads a file with the given content
 * @param content - File content as string
 * @param filename - Name of the file to download
 * @param contentType - MIME type of the file
 */
export const downloadFile = (
  content: string,
  filename: string,
  contentType: string
) => {
  const blob = new Blob([content], { type: contentType });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(url);
};

/**
 * Copies text to clipboard with fallback support
 * @param text - Text to copy to clipboard
 * @returns Promise<boolean> - Success status
 */
export const copyToClipboard = async (text: string): Promise<boolean> => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (err) {
    // Fallback for older browsers
    const textArea = document.createElement("textarea");
    textArea.value = text;
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    try {
      document.execCommand("copy");
      document.body.removeChild(textArea);
      return true;
    } catch (fallbackErr) {
      document.body.removeChild(textArea);
      return false;
    }
  }
};
