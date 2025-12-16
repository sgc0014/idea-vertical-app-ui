"use client";

import React, { useEffect, useRef, useState } from "react";
import Markdown from "markdown-to-jsx";
import { useDocumentationPanel } from "../context/documentation-panel-context";
import { useDocumentationProcess } from "../hooks/use-documentation-process";
import { ScrollArea } from "./scroll-area";
import { Button } from "./button";
import { X, Loader2 } from "lucide-react";
import { cn } from "../lib/utils";
import { Skeleton } from "./skeleton";

export interface DocumentationPanelProps {
  className?: string;
  defaultPath?: string;
  data?: any;
  isLoading?: boolean;
  error?: Error | null;
}

export const DocumentationPanel = ({
  className,
  defaultPath,
  data,
  isLoading: loading,
  error,
}: DocumentationPanelProps) => {
  const { isOpen, isEnabled, closePanel, currentSectionId, documentationPath } =
    useDocumentationPanel();

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [highlightedSectionId, setHighlightedSectionId] = useState<
    string | null
  >(null);

  // Process markdown content
  // data is MainResponse, so we need data.data.content
  const processedDoc = useDocumentationProcess(data?.data?.content);

  // Scroll to section when currentSectionId changes and highlight it
  useEffect(() => {
    if (currentSectionId && scrollContainerRef.current) {
      // First try to find the section container div
      const sectionContainer = scrollContainerRef.current.querySelector(
        `[data-section-id="${currentSectionId}"]`
      ) as HTMLElement;

      // Fallback to finding the heading element if container not found
      const element =
        sectionContainer ||
        (scrollContainerRef.current.querySelector(
          `#${currentSectionId}`
        ) as HTMLElement);

      if (element) {
        // Set the highlighted section (persists until panel closes or new section selected)
        setHighlightedSectionId(currentSectionId);

        // Scroll to the element
        element.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
  }, [currentSectionId]);

  // Clear highlight when panel closes
  useEffect(() => {
    if (!isOpen) {
      setHighlightedSectionId(null);
    }
  }, [isOpen]);

  // Apply highlighting to section containers
  useEffect(() => {
    if (!scrollContainerRef.current) return;

    // Remove highlighting from all sections
    const allSections =
      scrollContainerRef.current.querySelectorAll("[data-section-id]");
    allSections.forEach((section) => {
      section.classList.remove(
        "bg-primary/20",
        "border-l-4",
        "border-primary",
        "rounded-md",
        "px-2",
        "py-2",
        "-mx-2",
        "my-2"
      );
    });

    // Add highlighting to the selected section
    if (highlightedSectionId) {
      const sectionContainer = scrollContainerRef.current.querySelector(
        `[data-section-id="${highlightedSectionId}"]`
      ) as HTMLElement;
      if (sectionContainer) {
        sectionContainer.classList.add(
          "bg-primary/20",
          "border-l-4",
          "border-primary",
          "rounded-md",
          "px-2",
          "py-2",
          "-mx-2",
          "my-2",
          "transition-all",
          "duration-500"
        );
      }
    }
  }, [highlightedSectionId, data?.data?.content]);

  if (!isEnabled || !isOpen) {
    return null;
  }

  return (
    <div className={cn("h-full flex flex-col bg-background", className)}>
      {/* Header - Aligned with dashboard header */}
      <div className="flex items-center justify-between p-4 border-b border-border flex-shrink-0 bg-background-second">
        <h2 className="text-base font-semibold"></h2>
        <Button
          variant="ghost"
          size="icon"
          onClick={closePanel}
          className="h-8 w-8"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>

      {/* Content with dedicated scroller */}
      <div className="flex-1 min-h-0 overflow-hidden">
        <ScrollArea className="h-full w-full">
          <div ref={scrollContainerRef} className="lg:p-6 p-4">
            {loading && (
              <div className="space-y-4">
                {/* Title skeleton */}
                <Skeleton className="h-7 w-3/4" />

                {/* Paragraph skeletons */}
                <div className="space-y-2">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-5/6" />
                </div>

                {/* Heading skeleton */}
                <Skeleton className="h-6 w-2/3 mt-6" />

                {/* Paragraph skeletons */}
                <div className="space-y-2">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-4/5" />
                </div>

                {/* List skeletons */}
                <div className="space-y-2 pl-4">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-5/6" />
                  <Skeleton className="h-4 w-4/5" />
                </div>

                {/* Heading skeleton */}
                <Skeleton className="h-6 w-1/2 mt-6" />

                {/* Paragraph skeletons */}
                <div className="space-y-2">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-3/4" />
                </div>

                {/* Table-like skeleton */}
                <div className="space-y-2 mt-4">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-5/6" />
                </div>
              </div>
            )}

            {error && (
              <div className="py-12">
                <p className="text-xs text-destructive">
                  Error:{" "}
                  {error instanceof Error
                    ? error.message
                    : "Failed to fetch documentation"}
                </p>
              </div>
            )}

            {!loading && !error && data?.data && processedDoc && (
              <div className="prose prose-sm max-w-none dark:prose-invert text-xs overflow-x-hidden">
                <Markdown
                  options={{
                    forceBlock: false,
                    forceInline: false,
                    overrides: {
                      div: {
                        component: ({ children, ...props }: any) => {
                          // Check if this is a section container
                          const sectionId =
                            props["data-section-id"] || props["dataSectionId"];
                          if (sectionId) {
                            return (
                              <div
                                {...props}
                                data-section-id={sectionId}
                                className="section-container"
                              >
                                {children}
                              </div>
                            );
                          }
                          // Default div rendering
                          return <div {...props}>{children}</div>;
                        },
                      },
                      h1: {
                        component: ({ children, ...props }: any) => {
                          // Extract ID from children if it's in format {#id}
                          const text =
                            React.Children.toArray(children).join("");
                          const idMatch = text.match(/\{#([^}]+)\}/);
                          const id = idMatch ? idMatch[1] : undefined;
                          const cleanText = idMatch
                            ? text.replace(/\{#[^}]+\}\s*/, "").trim()
                            : text;

                          return (
                            <h1
                              {...props}
                              id={id}
                              className="text-lg font-bold mb-3 lg:mt-6 scroll-mt-4"
                            >
                              {cleanText}
                            </h1>
                          );
                        },
                      },
                      h2: {
                        component: ({ children, ...props }: any) => {
                          // Extract ID from children if it's in format {#id}
                          const text =
                            React.Children.toArray(children).join("");
                          const idMatch = text.match(/\{#([^}]+)\}/);
                          const id = idMatch ? idMatch[1] : undefined;
                          const cleanText = idMatch
                            ? text.replace(/\{#[^}]+\}\s*/, "").trim()
                            : text;

                          return (
                            <h2
                              {...props}
                              id={id}
                              className="text-base font-semibold mt-5 mb-2 scroll-mt-4"
                            >
                              {cleanText}
                            </h2>
                          );
                        },
                      },
                      h3: {
                        component: ({ children, ...props }: any) => {
                          // Extract ID from children if it's in format {#id}
                          const text =
                            React.Children.toArray(children).join("");
                          const idMatch = text.match(/\{#([^}]+)\}/);
                          const id = idMatch ? idMatch[1] : undefined;
                          const cleanText = idMatch
                            ? text.replace(/\{#[^}]+\}\s*/, "").trim()
                            : text;

                          return (
                            <h3
                              {...props}
                              id={id}
                              className="text-sm font-semibold mt-4 mb-2 scroll-mt-4"
                            >
                              {cleanText}
                            </h3>
                          );
                        },
                      },
                      p: {
                        props: {
                          className: "mb-3 text-xs",
                        },
                      },
                      ul: {
                        props: {
                          className: "list-disc pl-5 mb-3 text-xs",
                        },
                      },
                      ol: {
                        props: {
                          className: "list-decimal pl-5 mb-3 text-xs",
                        },
                      },
                      li: {
                        props: {
                          className: "mb-1 text-xs",
                        },
                      },
                      code: {
                        props: {
                          className:
                            "bg-muted px-1.5 py-0.5 rounded text-xs font-mono",
                        },
                      },
                      pre: {
                        props: {
                          className:
                            "bg-muted p-3 rounded-lg mb-3 overflow-x-auto text-xs",
                        },
                      },
                      a: {
                        props: {
                          className: "text-primary hover:underline",
                        },
                      },
                      blockquote: {
                        props: {
                          className:
                            "border-l-4 border-border pl-4 italic my-4",
                        },
                      },
                      strong: {
                        props: {
                          className: "font-semibold",
                        },
                      },
                      em: {
                        props: {
                          className: "italic",
                        },
                      },
                      hr: {
                        props: {
                          className: "border-t border-border my-4",
                        },
                      },
                      table: {
                        component: ({ children, ...props }: any) => {
                          return (
                            <div className="overflow-x-auto mb-3 max-w-[405px] -mx-4 lg:-mx-6 px-4 lg:px-6">
                              <table
                                {...props}
                                className="w-full border-collapse text-xs min-w-max"
                              >
                                {children}
                              </table>
                            </div>
                          );
                        },
                      },
                      th: {
                        props: {
                          className:
                            "border border-border p-2 bg-muted font-semibold text-xs whitespace-nowrap",
                        },
                      },
                      td: {
                        props: {
                          className: "border border-border p-2 text-xs",
                        },
                      },
                    },
                  }}
                >
                  {processedDoc.content}
                </Markdown>
              </div>
            )}

            {!loading &&
              !error &&
              (!data || !data.data || !data.data.content) && (
                <div className="py-12 text-center">
                  <p className="text-xs text-muted-foreground">
                    No documentation available
                  </p>
                </div>
              )}
          </div>
        </ScrollArea>
      </div>
    </div>
  );
};
