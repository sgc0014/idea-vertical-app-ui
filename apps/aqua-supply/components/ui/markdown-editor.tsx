"use client";

import { marked } from "marked";
import dynamic from "next/dynamic";
import React, { forwardRef, useImperativeHandle } from "react";
import "react-mde/lib/styles/css/react-mde-all.css";

const ReactMde = dynamic(() => import("react-mde"), { ssr: false });

export interface EditorRef {
  setContent: (content: string) => void;
  getContent: () => string;
}

interface MarkdownEditorProps {
  initialValue?: string;
  height?: number;
  onChange?: (value: string) => void;
  placeholder?: string;
}

marked.setOptions({
  breaks: true,
  gfm: true,
});

export const MarkdownEditor = forwardRef<EditorRef, MarkdownEditorProps>(
  (
    {
      initialValue = "",
      height = 400,
      onChange,
      placeholder = "Write something...",
    },
    ref
  ) => {
    const [value, setValue] = React.useState(initialValue);
    const [selectedTab, setSelectedTab] = React.useState<"write" | "preview">(
      "write"
    );

    useImperativeHandle(ref, () => ({
      setContent: (content: string) => {
        setValue(content);
      },
      getContent: () => {
        return value || "";
      },
    }));

    const generatePreview = async (text: string) => {
      return Promise.resolve(marked(text));
    };

    return (
      <div style={{ minHeight: height }} className="mde-container">
        <ReactMde
          value={value}
          onChange={(val) => {
            setValue(val || "");
            if (onChange) onChange(val || "");
          }}
          selectedTab={selectedTab}
          onTabChange={setSelectedTab}
          generateMarkdownPreview={generatePreview}
          minEditorHeight={height - 50}
          heightUnits="px"
          childProps={{
            writeButton: {
              tabIndex: -1,
            },
            textArea: {
              placeholder,
            },
          }}
        />
        <style jsx global>{`
          .mde-header {
            background: hsl(var(--background));
            border-color: hsl(var(--border));
          }
          .mde-header button {
            color: hsl(var(--text));
          }
          .mde-header button:hover {
            color: hsl(var(--text) / 0.8);
          }
          .mde-header-item button {
            color: hsl(var(--text)) !important;
          }
          .mde-header-item button:hover {
            color: hsl(var(--text) / 0.8) !important;
          }
          .mde-header .mde-tabs button {
            border: none !important;
            padding: 0 12px !important;
            font-family: Inter;
            font-size: 14px;
          }
          .mde-header .mde-tabs button.selected {
            background-color: hsl(var(--gray-200)) !important;
          }
          .mde-container {
            border-color: hsl(var(--gray-200)) !important;
          }
          .react-mde {
            border: 1px solid hsl(var(--gray-200)) !important;
          }
          .react-mde:focus-within {
            outline: none;
            border: 1px solid hsl(var(--primary)) !important;
          }
          .mde-container textarea.mde-text:focus {
            outline: none;
          }
          .mde-container .mde-preview:focus {
            outline: none;
          }
          .mde-container textarea.mde-text {
            min-height: ${height - 50}px !important;
            color: hsl(var(--text));
            outline: none;
          }
          .mde-container textarea.mde-text::placeholder {
            color: hsl(var(--text) / 0.5);
          }
          .mde-container .mde-preview {
            min-height: ${height - 50}px !important;
            max-height: ${height - 50}px;
            overflow-y: auto;
            color: hsl(var(--text));
            outline: none;
          }
          .mde-container .mde-preview:focus-visible {
            outline: none;
            border-color: hsl(var(--primary));
          }
          .mde-container .react-mde-vertical-layout {
            min-height: ${height - 50}px;
          }
          .mde-container .mde-preview .mde-preview-content {
            padding: 10px;
          }
          .mde-tabs {
            border-top: none !important;
            color: hsl(var(--text));
          }
          .mde-tabs button {
            font-family: Inter, sans-serif;
          }
        `}</style>
      </div>
    );
  }
);

MarkdownEditor.displayName = "MarkdownEditor";
