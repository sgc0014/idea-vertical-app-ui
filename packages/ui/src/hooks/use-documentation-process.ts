import { useMemo } from "react";

export interface DocumentationSection {
  id: string;
  title: string;
  level: number;
  content?: string;
}

export interface ProcessedDocumentation {
  content: string;
  sections: DocumentationSection[];
  tableOfContents: DocumentationSection[];
}

/**
 * Hook to process markdown documentation content
 * Extracts section IDs, creates table of contents, and processes the content
 * Wraps each section in a div container with the section ID for highlighting
 */
export const useDocumentationProcess = (
  markdownContent?: string
): ProcessedDocumentation | null => {
  return useMemo(() => {
    if (!markdownContent) {
      return null;
    }

    const sections: DocumentationSection[] = [];
    const lines = markdownContent.split("\n");
    let currentSection: DocumentationSection | null = null;
    const processedLines: string[] = [];
    let currentSectionLines: string[] = [];
    let currentSectionId = "";
    let hasFoundFirstHeading = false;

    // Process each line to extract sections and wrap them in divs
    lines.forEach((line) => {
      const headingMatch = line.match(/^(#{1,6})\s+(.+?)(?:\s+\{#([^}]+)\})?$/);
      
      if (headingMatch) {
        hasFoundFirstHeading = true;
        const level = headingMatch[1].length;
        const title = headingMatch[2].trim();
        const id = headingMatch[3] || title.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "");

        // Close previous section if exists
        if (currentSection && currentSectionLines.length > 0) {
          processedLines.push(`<div id="section-${currentSectionId}" data-section-id="${currentSectionId}">`);
          processedLines.push(...currentSectionLines);
          processedLines.push("</div>");
          currentSectionLines = [];
        }

        // Save previous section
        if (currentSection) {
          sections.push(currentSection);
        }

        // Create new section
        currentSection = {
          id,
          title,
          level,
        };
        currentSectionId = id;
        currentSectionLines.push(line);
      } else {
        // Add line to current section (or to pre-content if no section yet)
        currentSectionLines.push(line);
      }
    });

    // Close the last section
    if (currentSection && currentSectionLines.length > 0) {
      sections.push(currentSection);
      processedLines.push(`<div id="section-${currentSectionId}" data-section-id="${currentSectionId}">`);
      processedLines.push(...currentSectionLines);
      processedLines.push("</div>");
    } else if (!hasFoundFirstHeading) {
      // If no sections found, just return original content
      processedLines.push(...lines);
    }

    // Create table of contents (filter to only show h1, h2, h3)
    const tableOfContents = sections.filter(
      (section) => section.level <= 3
    );

    return {
      content: processedLines.join("\n"),
      sections,
      tableOfContents,
    };
  }, [markdownContent]);
};

