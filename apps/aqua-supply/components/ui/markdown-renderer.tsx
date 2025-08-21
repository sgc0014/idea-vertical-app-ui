"use client";

import { marked } from "marked";
import React, { useEffect, useMemo } from "react";

// Configure marked for safe rendering
marked.setOptions({
  breaks: true,
  gfm: true,
  headerIds: false,
  mangle: false,
});

interface MarkdownRendererProps {
  content: string;
  className?: string;
  onContentChange?: (html: string) => void;
}

export const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({
  content,
  className = "",
  onContentChange,
}) => {
  const htmlContent = useMemo(() => {
    if (!content) return "";
    try {
      return marked(content);
    } catch (error) {
      console.error("Error parsing markdown:", error);
      return content; // Fallback to plain text
    }
  }, [content]);

  useEffect(() => {
    if (onContentChange) {
      onContentChange(htmlContent);
    }
  }, [htmlContent, onContentChange]);

  return (
    <div
      className={`markdown-renderer ${className}`}
      dangerouslySetInnerHTML={{ __html: htmlContent }}
    />
  );
};

// Lightweight streaming markdown renderer with auto-scroll
interface StreamingMarkdownRendererProps {
  content: string;
  className?: string;
  autoScroll?: boolean;
  maxHeight?: string;
}

export const StreamingMarkdownRenderer: React.FC<
  StreamingMarkdownRendererProps
> = ({ content, className = "", autoScroll = true, maxHeight = "400px" }) => {
  const containerRef = React.useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom when content changes
  useEffect(() => {
    if (autoScroll && containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [content, autoScroll]);

  return (
    <div
      ref={containerRef}
      className={`streaming-markdown-container ${className}`}
      style={{
        maxHeight,
        overflowY: "auto",
        border: "1px solid hsl(var(--border))",
        borderRadius: "6px",
        padding: "12px",
        backgroundColor: "hsl(var(--background))",
      }}
    >
      <MarkdownRenderer content={content} />
      <style jsx>{`
        .streaming-markdown-container {
          font-family:
            -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
          line-height: 1.6;
        }
        .streaming-markdown-container :global(h1) {
          font-size: 1.5em;
          font-weight: 600;
          margin: 1em 0 0.5em 0;
          color: hsl(var(--foreground));
        }
        .streaming-markdown-container :global(h2) {
          font-size: 1.3em;
          font-weight: 600;
          margin: 1em 0 0.5em 0;
          color: hsl(var(--foreground));
        }
        .streaming-markdown-container :global(h3) {
          font-size: 1.1em;
          font-weight: 600;
          margin: 1em 0 0.5em 0;
          color: hsl(var(--foreground));
        }
        .streaming-markdown-container :global(p) {
          margin: 0.5em 0;
          color: hsl(var(--foreground));
        }
        .streaming-markdown-container :global(code) {
          background-color: hsl(var(--muted));
          padding: 0.2em 0.4em;
          border-radius: 3px;
          font-family:
            "SF Mono", Monaco, "Cascadia Code", "Roboto Mono", Consolas,
            "Courier New", monospace;
          font-size: 0.9em;
        }
        .streaming-markdown-container :global(pre) {
          background-color: hsl(var(--muted));
          padding: 1em;
          border-radius: 6px;
          overflow-x: auto;
          margin: 1em 0;
        }
        .streaming-markdown-container :global(pre code) {
          background: none;
          padding: 0;
        }
        .streaming-markdown-container :global(blockquote) {
          border-left: 4px solid hsl(var(--border));
          margin: 1em 0;
          padding-left: 1em;
          color: hsl(var(--muted-foreground));
        }
        .streaming-markdown-container :global(ul),
        .streaming-markdown-container :global(ol) {
          margin: 0.5em 0;
          padding-left: 1.5em;
        }
        .streaming-markdown-container :global(li) {
          margin: 0.25em 0;
        }
        .streaming-markdown-container :global(strong) {
          font-weight: 600;
        }
        .streaming-markdown-container :global(em) {
          font-style: italic;
        }
        .streaming-markdown-container :global(a) {
          color: hsl(var(--primary));
          text-decoration: none;
        }
        .streaming-markdown-container :global(a:hover) {
          text-decoration: underline;
        }
        .streaming-markdown-container :global(table) {
          border-collapse: collapse;
          width: 100%;
          margin: 1em 0;
        }
        .streaming-markdown-container :global(th),
        .streaming-markdown-container :global(td) {
          border: 1px solid hsl(var(--border));
          padding: 0.5em;
          text-align: left;
        }
        .streaming-markdown-container :global(th) {
          background-color: hsl(var(--muted));
          font-weight: 600;
        }
        .streaming-markdown-container :global(hr) {
          border: none;
          border-top: 1px solid hsl(var(--border));
          margin: 1em 0;
        }
      `}</style>
    </div>
  );
};
