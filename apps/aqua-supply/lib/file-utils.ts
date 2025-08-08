/**
 * Get file extension based on file type (MIME type)
 */
export function getFileExtension(fileType: string): string {
  switch (fileType) {
    case "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
      return ".docx";
    case "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet":
      return ".xlsx";
    case "application/vnd.openxmlformats-officedocument.presentationml.presentation":
      return ".pptx";
    default:
      return `.${fileType.split("/")[1]?.replace("+xml", "") || "unknown"}`;
  }
}
