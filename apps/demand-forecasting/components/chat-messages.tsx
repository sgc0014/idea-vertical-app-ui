import { Avatar } from "@/components/ui/avatar";
import textStyles from "@/styles/components/ui/text.module.css";
import {
  AgentStep,
  useDeleteCSVExport,
  useDownloadCSV,
  useDownloadCSVStatus,
} from "@/hooks/data-fetching/useConversation";
import { cn, formatBytesLocal } from "@/lib/utils";
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronUp,
  CircleCheckBig,
  Copy,
  Download,
  Settings2,
} from "lucide-react";
import Image from "next/image";
import { useEffect, useState, useRef } from "react";
import AgentSvg from "../public/images/agentSvg";
import Loader from "./ui/loader";
import styles from "../styles/components/chat-content.module.css";
import scrollStyles from "../styles/components/ui/scrollbar.module.css";
import { Button } from "./ui/button";
import { Tooltip } from "./ui/tooltip";
import { Base } from "./ui/typography";
import { AgentCharts } from "./agent-charts/agent-charts";
import React from "react";
import { useRouter } from "next/router";
import { useToast } from "@/hooks/use-toast";
import { AgentAvatar } from "./agent/agent-description";
import { useGetAgent } from "@/hooks/data-fetching/useAgent";
import { AttachmentIcon } from "./ui/attachment-icon";

export type Message = {
  id: string;
  content: string;
  role: "user" | "assistant";
  status?: "thinking" | "error" | "cancelled";
  steps?: AgentStep[];
  image?: string;
  originalMessage?: string;
  isCancelled?: boolean;
  attachments?: { name: string; type: string; s3Path: string; url: string }[];
  files?: Array<{ file_name: string; file_extension: string; s3_url: string }>;
};

interface ChatMessagesProps {
  messages: Message[];
  onRegenerate?: (message: string) => void;
  setAgentStepData?: ({
    name,
    output,
    type,
  }: {
    name: string;
    output: string;
    type?: AgentStep["type"];
  }) => void;
  isPollingEnabled?: boolean;
  isNewChat?: boolean;
  lastAskedMessageId?: string | null;
  agentId?: string | null;
  showResourcePanel?: boolean;
  setShowResourcePanel?: (open: boolean) => void;
  resourceFiles?: any[];
  setResourceFiles?: (files: any[]) => void;
}

function splitContentByTables(html: string) {
  const tableRegex = /<table[\s\S]*?<\/table>/gi;
  const tables = html.match(tableRegex) || [];
  const parts = html.split(tableRegex);
  return { parts, tables };
}
// Common method to render file download buttons
function renderFileDownloadButtons(
  files: Array<{ file_name: string; file_extension: string; s3_url: string }>,
  showAvatar: boolean = true
) {
  if (!Array.isArray(files) || files.length === 0) return null;

  return (
    <div className={cn("flex flex-row gap-2 mt-2", styles.responsiveContainer)}>
      {showAvatar && <Avatar className="invisible h-10 w-10" />}
      <div className="flex flex-row flex-wrap gap-2">
        {files.map((file, idx) => (
          <a
            key={file.s3_url + idx}
            href={file.s3_url}
            download={file.file_name}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gray-100 hover:bg-gray-200 transition-colors w-fit"
            style={{ minWidth: 220 }}
          >
            <Download className="h-5 w-5 text-text" />
            <span className="truncate text-sm font-medium text-text">
              {file.file_name}
            </span>
          </a>
        ))}
      </div>
    </div>
  );
}

// Helper to normalize sources object (linked list) to array
function normalizeSources(sourcesObj?: Record<string, any>): any[] {
  if (!sourcesObj || typeof sourcesObj !== "object") return [];
  return Object.keys(sourcesObj)
    .sort((a, b) => Number(a) - Number(b))
    .map((key) => sourcesObj[key]);
}

function findSourcesFromSteps(steps?: any[]): any[] {
  if (!steps || !Array.isArray(steps)) return [];

  const finalThoughtStep = steps.find(
    (step) => step.step_name === "Final Thought"
  );
  if (
    finalThoughtStep &&
    finalThoughtStep.sources &&
    Object.keys(finalThoughtStep.sources).length > 0
  ) {
    return normalizeSources(finalThoughtStep.sources);
  }

  return [];
}

const CitationChip = ({
  citationRef,
  citationNumber,
  sources,
}: {
  citationRef: string;
  citationNumber: string;
  sources?: any;
}) => {
  const sourcesArr = normalizeSources(sources);
  const sourceIndex = parseInt(citationRef) - 1;
  const sourceFile = sourcesArr && sourcesArr[sourceIndex];

  const tooltipContent = sourceFile ? (
    <div className="p-2 max-w-xs">
      <a
        href={sourceFile.s3_url}
        target="_blank"
        rel="noopener noreferrer"
        className="block cursor-pointer"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2">
          <div className="flex items-center justify-center mr-2">
            <AttachmentIcon type={sourceFile.file_type} />
          </div>
          <div className="flex flex-col min-w-0">
            <span
              className="text-xs text-gray-500 truncate max-w-[110px]"
              title={sourceFile.file_name}
            >
              {sourceFile.file_name.length > 20
                ? sourceFile.file_name.slice(0, 17) + "..."
                : sourceFile.file_name}
            </span>
            <span className="flex flex-row items-center gap-1 text-[10px] text-gray-400 leading-tight">
              <span className="text-text">
                {(sourceFile.file_type || "").replace(".", "").toUpperCase()}
              </span>
              <span>
                {typeof sourceFile.file_size === "number"
                  ? formatBytesLocal(sourceFile.file_size)
                  : ""}
              </span>
            </span>
          </div>
        </div>
      </a>
    </div>
  ) : (
    <p>Citation {citationNumber} - Source not found</p>
  );

  return (
    <Tooltip
      message={tooltipContent}
      side="bottom"
      className="bg-background-second border border-gray-200 shadow-lg rounded-lg"
      arrowClassName="fill-background-second"
    >
      <span
        className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-gray-100 text-text text-xs font-medium select-none mx-1 cursor-pointer hover:bg-primary/10 hover:text-primary transition-colors"
        data-citation-ref={citationRef}
        data-citation-number={citationNumber}
      >
        {citationNumber}
      </span>
    </Tooltip>
  );
};

export function ChatMessages({
  messages,
  onRegenerate,
  setAgentStepData,
  isPollingEnabled = false,
  isNewChat = false,
  lastAskedMessageId = null,
  agentId = null,
  setShowResourcePanel,
  setResourceFiles,
}: ChatMessagesProps) {
  const router = useRouter();
  const { toast } = useToast();
  const currentAgentId = agentId ?? (router.query.agent as string);
  const currentSessionId = router.query.chat_id as string;
  const [expandedSteps, setExpandedSteps] = useState<Record<string, boolean>>(
    {}
  );
  const [isExporting, setIsExporting] = useState(false);
  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null);
  // Tab state per message/table index
  const [tabState, setTabState] = useState<
    Record<string, Record<number, "table" | "chart">>
  >({});
  const [showFilter, setShowFilter] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [downloadProcessId, setDownloadProcessId] = useState<string>("");
  const [pipelineId, setPipelineId] = useState<string>("");
  const downloadCSVQuery = useDownloadCSV(currentAgentId, currentSessionId);
  const downloadCSVStatusQuery = useDownloadCSVStatus(
    currentAgentId,
    currentSessionId,
    downloadProcessId,
    pipelineId
  );
  
  const deleteCSVExportMutation = useDeleteCSVExport();
  const { data: agentResponse } = useGetAgent(currentAgentId as string);
  const agent = agentResponse?.data;
  const isPolling =
    !!downloadProcessId &&
    !!pipelineId &&
    !downloadCSVStatusQuery.data?.data?.done;

  // Find the assistant message that follows the last asked message
  const getLastAskedAssistantMessage = () => {
    if (!lastAskedMessageId) return null;
    const lastAskedIndex = messages.findIndex(
      (m) => m.id === lastAskedMessageId
    );
    if (lastAskedIndex === -1) return null;
    const nextMessage = messages[lastAskedIndex + 1];
    return nextMessage?.role === "assistant" ? nextMessage : null;
  };

  const lastAskedAssistantMessage = getLastAskedAssistantMessage();

  const toggleSteps = (messageId: string) => {
    setExpandedSteps((prev) => ({
      ...prev,
      [messageId]: !prev[messageId],
    }));
  };

  const handleExportTable = async (content: string, message: Message) => {
    setIsExporting(true);
    try {
      // Get the process ID from the message steps
      const processId =
        message.steps?.find((step) => step.type === "final_message")
          ?.process_id ||
        message.steps?.[0]?.process_id ||
        "";

      // Call the API with the process ID
      const result = await downloadCSVQuery.mutateAsync({
        processId,
        table_html: content,
      });

      if (result?.data) {
        const { data_process_required, process_id, export_pipeline_run_id } =
          result.data;

        if (data_process_required && process_id && export_pipeline_run_id) {
          // If data processing is required, start polling with the process ID
          setDownloadProcessId(process_id);
          setPipelineId(export_pipeline_run_id);
        } else {
          // If no data processing required, use existing UI approach
          const parser = new DOMParser();
          const doc = parser.parseFromString(content, "text/html");
          const tables = doc.getElementsByTagName("table");

          if (tables.length > 0) {
            const csvRows = [];
            const table = tables[0];

            // Get headers
            const headers: any[] = [];
            const headerCells = table.querySelectorAll("th");
            headerCells.forEach((cell: any) =>
              headers.push(`"${cell.textContent.trim()}"`)
            );
            if (headers.length > 0) csvRows.push(headers.join(","));

            // Get data rows
            const rows = table.querySelectorAll("tr");
            rows.forEach((row) => {
              const dataCells = row.querySelectorAll("td");
              if (dataCells.length > 0) {
                const rowData: any[] = [];
                dataCells.forEach((cell: any) =>
                  rowData.push(`"${cell.textContent.trim()}"`)
                );
                csvRows.push(rowData.join(","));
              }
            });

            // Create and download CSV file
            const csvContent = csvRows.join("\n");
            const blob = new Blob([csvContent], {
              type: "text/csv;charset=utf-8;",
            });
            const link = document.createElement("a");
            const url = URL.createObjectURL(blob);
            link.setAttribute("href", url);
            link.setAttribute("download", "table_data.csv");
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
          }
        }
      }
    } catch (error) {
      console.error("Error exporting table:", error);
    } finally {
      setIsExporting(false);
    }
  };

  useEffect(() => {
    const status = downloadCSVStatusQuery.data?.data;
    if (status?.done && status.pre_signed_url) {
      const link = document.createElement("a");
      link.setAttribute("href", status.pre_signed_url);
      link.setAttribute("download", "table_data.csv");
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      setDownloadProcessId("");
    }
  }, [
    downloadCSVStatusQuery.data?.data,
    downloadProcessId,
    deleteCSVExportMutation,
  ]);

  // Add new effect for showing toast when polling starts
  useEffect(() => {
    if (downloadProcessId && pipelineId) {
      toast({
        title: "Download Started",
        description:
          "Your file is being processed. It will be downloaded automatically when ready.",
      });
    }
  }, [downloadProcessId, pipelineId, toast]);

  const handleCopyContent = async (content: string, messageId: string) => {
    const tempDiv = document.createElement("div");
    tempDiv.innerHTML = content;

    // Add border styles to table elements
    const tables = tempDiv.getElementsByTagName("table");
    for (const table of tables) {
      table.style.borderCollapse = "collapse";
      table.style.width = "100%";

      const cells = table.getElementsByTagName("td");
      const headers = table.getElementsByTagName("th");

      [...cells, ...headers].forEach((cell) => {
        cell.style.border = "1px solid black";
        cell.style.padding = "8px";
      });
    }

    const textContent = tempDiv.textContent || tempDiv.innerText || "";
    const htmlContent = tempDiv.innerHTML;

    try {
      // Create a clipboard item with both text and HTML formats
      const clipboardItem = new ClipboardItem({
        "text/plain": new Blob([textContent], { type: "text/plain" }),
        "text/html": new Blob([htmlContent], { type: "text/html" }),
      });

      await navigator.clipboard.write([clipboardItem]);
    } catch (err) {
      // Fallback to text-only copy if rich copy fails
      console.log("error while copying", err);
      await navigator.clipboard.writeText(textContent);
    }

    setCopiedMessageId(messageId);
    setTimeout(() => setCopiedMessageId(null), 1000);
  };

  const getAnimatedContent = (content: string) => {
    // Create a temporary div to parse the HTML
    const tempDiv = document.createElement("div");
    tempDiv.innerHTML = content;

    // Function to process text nodes
    const processTextNode = (node: Text) => {
      const phrases = node.textContent?.match(/[^.!?]+[.!?]+/g) || [
        node.textContent || "",
      ];
      const span = document.createElement("span");
      span.innerHTML = phrases
        .map(
          (phrase, index) =>
            `<span style="opacity: 0; animation: fadeIn 0.5s ease-in forwards; animation-delay: ${
              index * 0.2
            }s">${phrase.trim()}</span>`
        )
        .join(" ");
      node.parentNode?.replaceChild(span, node);
    };

    // Function to traverse nodes
    const traverseNodes = (node: Node) => {
      if (node.nodeType === Node.TEXT_NODE && node.textContent?.trim()) {
        processTextNode(node as Text);
      } else if (node.nodeType === Node.ELEMENT_NODE) {
        // Skip processing for certain elements
        const skipElements = [
          "table",
          "thead",
          "tbody",
          "tr",
          "th",
          "td",
          "pre",
          "code",
        ];
        if (!skipElements.includes((node as Element).tagName.toLowerCase())) {
          Array.from(node.childNodes).forEach(traverseNodes);
        }
      }
    };

    Array.from(tempDiv.childNodes).forEach(traverseNodes);

    return tempDiv.innerHTML;
  };

  // Responsive source file cards state
  const [visibleSourceCount, setVisibleSourceCount] = useState(3);
  const sourceContainerRef = useRef<HTMLDivElement | null>(null);

  function calculateVisibleCount(containerWidth: number) {
    const cardWidth = 192;
    const gap = 16;
    if (!containerWidth) return 3;
    const n = Math.floor((containerWidth + gap) / (cardWidth + gap));
    return Math.max(1, n);
  }

  useEffect(() => {
    function updateVisibleCount() {
      if (sourceContainerRef.current) {
        const width = sourceContainerRef.current.offsetWidth;
        setVisibleSourceCount(calculateVisibleCount(width));
      }
    }
    updateVisibleCount();
    window.addEventListener("resize", updateVisibleCount);
    return () => window.removeEventListener("resize", updateVisibleCount);
  }, []);

  const renderContentWithCitations = (html: string, sources?: any[]) => {
    // Regex to match <span class="citation" data-ref="(\d+)">\[(\d+)\]<\/span>
    const citationRegex =
      /<span class="citation" data-ref="(\d+)">\[(\d+)\]<\/span>/g;
    const nodes: React.ReactNode[] = [];
    let lastIndex = 0;
    let match;
    let key = 0;
    while ((match = citationRegex.exec(html)) !== null) {
      // Push text before the citation
      if (match.index > lastIndex) {
        nodes.push(
          <span
            key={`text-${key++}`}
            dangerouslySetInnerHTML={{
              __html: html.slice(lastIndex, match.index),
            }}
          />
        );
      }
      // Push the CitationChip only
      const citationRef = match[1];
      const citationNumber = match[2];
      nodes.push(
        <CitationChip
          key={`citation-${key++}`}
          citationRef={citationRef}
          citationNumber={citationNumber}
          sources={sources}
        />
      );
      lastIndex = match.index + match[0].length;
    }
    // Push any remaining text after the last citation
    if (lastIndex < html.length) {
      nodes.push(
        <span
          key={`text-${key++}`}
          dangerouslySetInnerHTML={{ __html: html.slice(lastIndex) }}
        />
      );
    }
    return nodes;
  };

  return (
    <div
      className={cn(
        "flex-1 overflow-x-hidden overflow-y-auto p-0 max-w-[calc(100%-1px)] space-y-6",
        scrollStyles.scrollbarStyle
      )}
    >
      {messages.map((message, index) => {
        // Find the user message that precedes this message
        const userMessage = messages
          .slice(0, index)
          .reverse()
          .find((m) => m.role === "user");
        const isTabsEnabled =
          message.role === "assistant" &&
          message.content &&
          message.content.includes("<table");
        const shouldAnimate =
          isNewChat && message.id === lastAskedAssistantMessage?.id;
        let multiTableContent: React.ReactNode = null;
        if (isTabsEnabled) {
          const { parts, tables } = splitContentByTables(message.content);

          multiTableContent = (
            <>
              {tables.map((table, idx): React.ReactNode => {
                const selectedTab = tabState[message.id]?.[idx] || "table";
                return (
                  <div key={idx} className="mb-2">
                    {/* Non-table content before this table */}
                    {parts[idx] && (
                      <div
                        className={cn(
                          "space-y-2 flex gap-3 text-text",
                          styles.responsiveContainer
                        )}
                      >
                        <Avatar className="invisible h-10 w-10 " />
                        <div
                          className={`text-sm sm:text-base leading-6 ${styles.chatContent}`}
                        >
                          {renderContentWithCitations(
                            shouldAnimate
                              ? getAnimatedContent(parts[idx])
                              : parts[idx],
                            findSourcesFromSteps(message.steps)
                          )}
                        </div>
                      </div>
                    )}
                    {/* Tabs UI */}
                    <div
                      className={cn(
                        "flex items-center justify-between",
                        styles.responsiveContainer
                      )}
                    >
                      <div className="flex gap-2">
                        <Avatar className="invisible h-10 w-10 " />
                        {/* Tabs */}
                        <div className="flex gap-2">
                          <button
                            className={cn(
                              "px-3 py-1 text-sm font-medium rounded-t-md",
                              selectedTab === "table"
                                ? "bg-gray-50 text-primary"
                                : "bg-transparent text-gray-500"
                            )}
                            style={{ border: "none" }}
                            onClick={() =>
                              setTabState((prev) => ({
                                ...prev,
                                [message.id]: {
                                  ...prev[message.id],
                                  [idx]: "table",
                                },
                              }))
                            }
                          >
                            Table
                          </button>
                          <button
                            className={cn(
                              "px-3 py-1 text-sm font-medium rounded-t-md",
                              selectedTab === "chart"
                                ? "bg-gray-50 text-primary"
                                : "bg-transparent text-gray-500"
                            )}
                            style={{ border: "none" }}
                            onClick={() =>
                              setTabState((prev) => ({
                                ...prev,
                                [message.id]: {
                                  ...prev[message.id],
                                  [idx]: "chart",
                                },
                              }))
                            }
                          >
                            Chart
                          </button>
                        </div>
                      </div>

                      {/* Buttons */}
                      {selectedTab === "chart" && (
                        <div className="flex gap-2 mb-2">
                          <button
                            type="button"
                            className={cn(
                              "flex items-center px-3 py-1 border rounded text-xs font-medium",
                              showEdit
                                ? "text-gray-700 bg-gray-100"
                                : "text-gray-700 hover:bg-gray-50"
                            )}
                            onClick={() => {
                              setShowEdit((v) => !v);
                              if (!showEdit) {
                                setShowFilter(false);
                              }
                            }}
                          >
                            <Settings2 className="mr-1 h-4 w-4" />
                            Edit
                          </button>
                        </div>
                      )}
                    </div>
                    {/* Tab content */}
                    <div
                      className={` ${
                        table.split("<th").length - 1 <= 4 &&
                        cn(
                          styles.responsiveContainer,
                          "flex items-start space-x-2"
                        )
                      } `}
                    >
                      {table.split("<th").length - 1 <= 4 && (
                        <Avatar className="invisible h-10 w-10 " />
                      )}

                      <div
                        className={`space-y-2 text-text flex-1 ${
                          selectedTab === "chart" && styles.responsiveContainer
                        } ${
                          table.split("<th").length - 1 <= 4 &&
                          cn(styles.responsiveContainer, "overflow-auto")
                        } bg-gray-50 rounded-b-md p-4 -mt-1 mb-2`}
                      >
                        {/* This is the table content,  */}
                        {selectedTab === "table" && table && (
                          <div
                            className={cn(
                              styles.tableWrapper,
                              "bg-white dark:bg-background-second"
                            )}
                          >
                            <div
                              className={`text-sm sm:text-base bg-white dark:bg-background-second dark:[&>table]:bg-background-second leading-6 ${styles.chatContent}`}
                            >
                              {renderContentWithCitations(
                                shouldAnimate
                                  ? getAnimatedContent(table)
                                  : table,
                                findSourcesFromSteps(message.steps)
                              )}
                            </div>
                          </div>
                        )}
                        {selectedTab === "chart" && (
                          <div
                            className={cn(
                              "text-sm sm:text-base leading-6 text-gray-400",
                              styles.responsiveContainer
                            )}
                          >
                            <AgentCharts
                              showFilter={showFilter}
                              setShowFilter={setShowFilter}
                              showEdit={showEdit}
                              setShowEdit={setShowEdit}
                              agentId={currentAgentId}
                              sessionId={currentSessionId}
                              processId={
                                message.steps?.find(
                                  (step) => step.type === "final_message"
                                )?.process_id ||
                                message.steps?.[0]?.process_id ||
                                ""
                              }
                              userMessage={userMessage?.content || ""}
                              stepOutput={
                                message.steps?.find(
                                  (step) => step.type === "final_message"
                                )?.step_output || ""
                              }
                              tableDataHtml={table}
                            />
                          </div>
                        )}
                      </div>
                    </div>
                    {/* Export and Copy buttons for each table */}
                    {message.role === "assistant" && (
                      <div
                        className={cn(
                          "flex items-center gap-2",
                          styles.responsiveContainer,
                          "!mt-2"
                        )}
                      >
                        <Avatar className="invisible h-10 w-10 " />

                        <Tooltip message={<p>Export table</p>} side="bottom">
                          <Button
                            variant="icon_rounded"
                            size="icon"
                            disabled={isExporting || isPolling}
                            onClick={() => handleExportTable(table, message)}
                          >
                            {isExporting || isPolling ? (
                              <Loader size={20} />
                            ) : (
                              <Download className="h-5 w-5" />
                            )}
                          </Button>
                        </Tooltip>
                        <Tooltip message={<p>Copy</p>} side="bottom">
                          <Button
                            variant="icon_rounded"
                            size="icon"
                            onClick={() => handleCopyContent(table, message.id)}
                          >
                            {copiedMessageId === message.id ? (
                              <Check className="h-5 w-5" />
                            ) : (
                              <Copy className="h-5 w-5" />
                            )}
                          </Button>
                        </Tooltip>
                      </div>
                    )}
                  </div>
                );
              })}
              {/* Any trailing non-table content after the last table */}
              {parts[tables.length] && (
                <div
                  className={cn(
                    "flex gap-3 text-text mb-2",
                    styles.responsiveContainer
                  )}
                >
                  <Avatar className="invisible h-10 w-10 " />

                  <div
                    className={`text-sm sm:text-base leading-6 ${styles.chatContent}`}
                  >
                    {renderContentWithCitations(
                      shouldAnimate
                        ? getAnimatedContent(parts[tables.length])
                        : parts[tables.length],
                      findSourcesFromSteps(message.steps)
                    )}
                  </div>
                </div>
              )}
              {/* Render file download buttons for assistant messages with files in tabs mode */}
              {message.role === "assistant" &&
                renderFileDownloadButtons(message.files || [])}
            </>
          );
        }

        // --- SOURCE FILES UI ---
        let sources: any[] = [];
        if (
          message.role === "assistant" &&
          Array.isArray(message.steps) &&
          message.steps.length > 0
        ) {
          sources = findSourcesFromSteps(message.steps);
        }

        return (
          <div
            key={message.id}
            className={cn(
              "flex mx-auto w-full",
              message.role === "user"
                ? `${styles.responsiveContainer} flex-row-reverse gap-3 items-end`
                : "flex-row"
            )}
          >
            {message.role !== "assistant" && (
              <Avatar className={cn("h-10 w-10 bg-gray-500")} />
            )}

            <div
              className={cn(
                "rounded-xl pt-0",
                message.role === "user"
                  ? "p-3 bg-primary/10 flex flex-col gap-2 justify-end"
                  : "w-full"
              )}
            >
              {/* Render attachment bubble above user message */}
              {message.role === "user" &&
                Array.isArray(message.attachments) &&
                message.attachments.length > 0 && (
                  <div
                    className={cn(
                      "mb-2 flex flex-row gap-2",
                      styles.responsiveContainer,
                      "!mr-0"
                    )}
                  >
                    {message.attachments.map((att) => (
                      <div
                        key={att.s3Path}
                        className="rounded-lg bg-background-first px-2 py-1 flex flex-row items-center min-w-0 h-10"
                        style={{ color: "#fff" }}
                      >
                        <div className="flex items-center justify-center mr-2">
                          <AttachmentIcon type={att.type} />
                        </div>
                        <div className="flex flex-col min-w-0">
                          <a
                            href={att.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="truncate font-medium max-w-[70px] text-xs text-gray-500"
                            title={att.name}
                          >
                            {att.name.length > 14
                              ? att.name.slice(0, 8) +
                                "..." +
                                att.name.slice(-6)
                              : att.name}
                          </a>
                          <span className="text-[10px] text-text leading-tight">
                            {(att.name.split(".").pop() || "").toUpperCase()}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              {message.role === "assistant" &&
                !message.isCancelled &&
                message.status !== "error" && (
                  <div className={cn("flex gap-3", styles.responsiveContainer)}>
                    <AgentAvatar
                      className="w-11 h-10"
                      agent={{ agent_icon_uri: agent?.agent_icon_uri }}
                    />
                    <div className="w-full overflow-x-auto">
                      {message.status === "thinking" && (
                        <div
                          className={`inline-flex ${textStyles.text_animation} text-center font-medium mt-2 mb-4`}
                        >
                          Thinking...
                        </div>
                      )}
                      <ChatSteps
                        steps={message.steps}
                        messageId={message.id}
                        expandedSteps={expandedSteps}
                        toggleSteps={toggleSteps}
                        setAgentStepData={setAgentStepData}
                        isCancelled={message.isCancelled}
                        isPollingEnabled={isPollingEnabled}
                        renderContentWithCitations={renderContentWithCitations}
                      />
                      {/* Render source files directly below steps */}
                      {sources.length > 0 && (
                        <div
                          className="flex flex-row gap-4 mb-4 mt-2"
                          ref={sourceContainerRef}
                        >
                          {sources
                            .slice(0, visibleSourceCount)
                            .map((src, idx) => (
                              <a
                                key={src.file_name + idx}
                                href={src.s3_url || "#"}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="rounded-lg bg-gray-50 px-2 py-1 flex flex-row items-center min-w-0 w-48 h-12 border border-gray-100 hover:shadow"
                                style={{ textDecoration: "none" }}
                              >
                                <div className="flex items-center justify-center mr-2">
                                  <AttachmentIcon type={src.file_type} />
                                </div>
                                <div className="flex flex-col min-w-0">
                                  <span
                                    className="text-xs text-gray-500 truncate max-w-[110px]"
                                    title={src.file_name}
                                  >
                                    {src.file_name.length > 20
                                      ? src.file_name.slice(0, 17) + "..."
                                      : src.file_name}
                                  </span>
                                  <span className="flex flex-row items-center gap-1 text-[10px] text-gray-400 leading-tight">
                                    <span className="text-text">
                                      {(src.file_type || "")
                                        .replace(".", "")
                                        .toUpperCase()}
                                    </span>
                                    <span>
                                      {typeof src.file_size === "number"
                                        ? formatBytesLocal(src.file_size)
                                        : ""}
                                    </span>
                                  </span>
                                </div>
                              </a>
                            ))}
                          {sources.length > visibleSourceCount && (
                            <div
                              className="rounded-lg bg-gray-50 px-2 py-1 flex flex-row items-center min-w-0 w-32 h-12 border border-gray-100 text-gray-700 font-medium text-xs cursor-pointer select-none justify-center"
                              onClick={() => {
                                if (setResourceFiles && setShowResourcePanel) {
                                  setResourceFiles(sources);
                                  setShowResourcePanel(true);
                                }
                                setAgentStepData?.({ name: "", output: "" });
                              }}
                            >
                              Show All{" "}
                              <span className="ml-1">
                                +{sources.length - visibleSourceCount}
                              </span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              {message.image && (
                <div
                  className={cn(
                    "mb-2 flex justify-end",
                    styles.responsiveContainer
                  )}
                >
                  <Image
                    src={message.image}
                    alt="Preview"
                    className="h-20 w-20 object-cover rounded-lg"
                    width={20}
                    height={20}
                  />
                </div>
              )}
              {isTabsEnabled ? (
                <>{multiTableContent}</>
              ) : (
                message.content && (
                  <div
                    className={cn(
                      styles.responsiveContainer,
                      "space-y-2 text-text",
                      message.role === "user" && "!m-0 !mr-auto"
                    )}
                  >
                    {message.role === "user" ? (
                      <pre
                        className={`text-sm sm:text-base leading-6 whitespace-pre-wrap font-inter ${styles.chatContent}`}
                        style={{ margin: 0, fontFamily: "inherit" }}
                      >
                        {message.content}
                      </pre>
                    ) : (
                      <div className="flex gap-3">
                        <Avatar className="invisible">
                          <AgentSvg animate={message.status === "thinking"} />
                        </Avatar>
                        <div
                          className={`text-sm sm:text-base leading-6 ${styles.chatContent}`}
                        >
                          {renderContentWithCitations(
                            shouldAnimate
                              ? getAnimatedContent(message.content)
                              : message.content,
                            findSourcesFromSteps(message.steps)
                          )}
                        </div>
                      </div>
                    )}
                    {/* Render file download buttons for assistant messages with files */}
                    {message.role === "assistant" &&
                      renderFileDownloadButtons(message.files || [])}
                    {message.role === "assistant" && (
                      <div className="flex gap-2 mt-2">
                        <Avatar className="invisible h-10 w-10" />
                        {message.content.includes("<table") && (
                          <Tooltip message={<p>Export table</p>} side="bottom">
                            <Button
                              variant="icon_rounded"
                              size="icon"
                              disabled={isExporting || isPolling}
                              onClick={() =>
                                handleExportTable(message.content, message)
                              }
                            >
                              {isExporting || isPolling ? (
                                <Loader size={20} />
                              ) : (
                                <Download className="h-5 w-5" />
                              )}
                            </Button>
                          </Tooltip>
                        )}
                        <Tooltip message={<p>Copy</p>} side="bottom">
                          <Button
                            variant="icon_rounded"
                            size="icon"
                            onClick={() =>
                              message.content &&
                              handleCopyContent(message.content, message.id)
                            }
                          >
                            {copiedMessageId === message.id ? (
                              <Check className="h-5 w-5" />
                            ) : (
                              <Copy className="h-5 w-5" />
                            )}
                          </Button>
                        </Tooltip>
                      </div>
                    )}
                  </div>
                )
              )}
              {message.status === "error" && (
                <div className="space-y-4">
                  <div className="text-error text-sm">
                    Hmm...something seems to have gone wrong.
                  </div>
                  <div className="text-sm text-gray-500">
                    There was an error generating a response
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      if (onRegenerate && message.originalMessage) {
                        onRegenerate(message.originalMessage);
                      }
                    }}
                    disabled={!onRegenerate || !message.originalMessage}
                  >
                    Regenerate
                  </Button>
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

interface ChatStepsProps {
  steps: Message["steps"];
  messageId: string;
  expandedSteps: Record<string, boolean>;
  toggleSteps: (messageId: string) => void;
  setAgentStepData?: ({
    name,
    output,
    type,
  }: {
    name: string;
    output: string;
    type?: AgentStep["type"];
  }) => void;
  isPollingEnabled: boolean;
  isCancelled?: boolean;
  renderContentWithCitations: (
    html: string,
    sources?: any[]
  ) => React.ReactNode;
}

function ChatSteps({
  steps,
  messageId,
  expandedSteps,
  toggleSteps,
  setAgentStepData,
  isPollingEnabled,
  isCancelled,
  renderContentWithCitations,
}: ChatStepsProps) {
  const [isManuallyExpanded, setIsManuallyExpanded] = useState(false);
  const lastStep = steps?.[steps.length - 1];
  const isAllStepsCompleted =
    lastStep?.done && lastStep?.type === "final_message";

  useEffect(() => {
    // Only auto-expand if not manually controlled
    if (isPollingEnabled && !isManuallyExpanded && !isAllStepsCompleted) {
      if (!expandedSteps[messageId]) {
        toggleSteps(messageId);
      }
    }
  }, [
    isPollingEnabled,
    isAllStepsCompleted,
    messageId,
    expandedSteps,
    toggleSteps,
    isManuallyExpanded,
  ]);

  const handleToggleSteps = (messageId: string) => {
    setIsManuallyExpanded(true);
    toggleSteps(messageId);
  };

  if (!isPollingEnabled || isCancelled) return null;

  return (
    <>
      <style>
        {`
          @keyframes fadeIn {
            from { opacity: 0; }
            to { opacity: 1; }
          }
        `}
      </style>
      <div
        onClick={() => handleToggleSteps(messageId)}
        className={`mb-4 p-4 rounded-xl border border-gray-20 hover:cursor-pointer w-full`}
      >
        <Button
          variant="ghost"
          size="sm"
          className="w-full flex justify-between items-center p-0 h-auto hover:bg-transparent"
        >
          <div className="flex justify-start items-center gap-3">
            {isAllStepsCompleted ? (
              <CircleCheckBig size={20} className="text-success" />
            ) : (
              <Loader size={20} />
            )}
            <Base className="font-medium text-text">
              Steps{" "}
              {isAllStepsCompleted &&
                steps &&
                `(${steps.length}/${steps.length})`}
            </Base>
          </div>
          {expandedSteps[messageId] ? (
            <ChevronUp className="h-5 w-5 text-gray-500" />
          ) : (
            <ChevronDown className="h-5 w-5 text-gray-500" />
          )}
        </Button>

        {expandedSteps[messageId] && (
          <div className="mt-3 space-y-0">
            {steps?.map((step, index) => {
              const agentStepData = {
                name: step.step_name,
                output: step.step_output || "",
                type: step.type,
              };

              return (
                <div
                  className="flex mr-4 group rounded-lg py-2 px-4 transition-all"
                  key={index}
                  onClick={(e) => {
                    e.stopPropagation();
                    setAgentStepData?.(agentStepData);
                  }}
                >
                  <div
                    className="relative flex flex-col items-center mr-3 mt-1"
                    style={{ width: 24 }}
                  >
                    <div className="z-10">
                      {step.done || !isPollingEnabled ? (
                        <CircleCheckBig size={14} className="text-success" />
                      ) : (
                        <Loader size={14} />
                      )}
                    </div>
                    {index < (steps?.length || 0) - 1 && (
                      <div
                        className="absolute left-1/2 border-l-2 border-dashed border-gray-300"
                        style={{
                          top: 18,
                          bottom: -18,
                          transform: "translateX(-50%)",
                          height: "calc(100% - 4px)",
                        }}
                      />
                    )}
                  </div>
                  <div className="flex-1 w-full">
                    {step.type !== "tool_call" && step.type !== "agent" && (
                      <div className="flex items-center gap-2">
                        <>
                          <span className="font-medium text-sm text-gray-700">
                            {step.step_name}
                          </span>
                          {step.agent && (
                            <span className="ml-2 px-2 py-0.5 rounded bg-gray-200 text-xs text-gray-700 align-middle">
                              {step.agent}
                            </span>
                          )}
                          {step.step_output && (
                            <ArrowUpRight
                              size={16}
                              className="text-gray-400 group-hover:text-primary ml-auto"
                            />
                          )}
                        </>
                      </div>
                    )}
                    {step.reasoning && step.type !== "tool_call" && (
                      <div
                        className={`text-sm text-gray-700 leading-6 w-full ${styles.chatContent} ${styles.reasoningTable}`}
                      >
                        {renderContentWithCitations(
                          isPollingEnabled &&
                            expandedSteps[messageId] &&
                            !isAllStepsCompleted &&
                            !step.done
                            ? step.reasoning
                                .match(/[^.!?]+[.!?]+/g)
                                ?.map(
                                  (sentence, i) =>
                                    `<span style="opacity: 0; animation: fadeIn 0.5s ease-in forwards; animation-delay: ${
                                      i * 0.2
                                    }s">${sentence.trim()}</span>`
                                )
                                .join(" ") || step.reasoning
                            : step.reasoning,
                          step.sources ? normalizeSources(step.sources) : []
                        )}
                      </div>
                    )}
                    {/* Agent type step box */}
                    {step.type === "agent" &&
                      (step.reasoning === "<p></p>" ||
                        step.reasoning === "") && (
                        <div
                          className={`text-sm text-gray-700`}
                          style={{
                            opacity:
                              isPollingEnabled &&
                              expandedSteps[messageId] &&
                              !isAllStepsCompleted &&
                              !step.done
                                ? 0
                                : 1,
                            animation:
                              isPollingEnabled &&
                              expandedSteps[messageId] &&
                              !isAllStepsCompleted &&
                              !step.done
                                ? "fadeIn 0.5s ease-in forwards"
                                : "none",
                            animationDelay: "0.2s",
                          }}
                        >
                          {step.step_name}
                        </div>
                      )}
                    {/* Toolcall step_name box with fade-in animation */}
                    {step.type === "tool_call" &&
                      (() => {
                        const reasoningPhraseCount = step.reasoning
                          ? step.reasoning.split(".").filter(Boolean).length
                          : 0;
                        const shouldAnimate =
                          isPollingEnabled &&
                          expandedSteps[messageId] &&
                          !isAllStepsCompleted;
                        const style = shouldAnimate
                          ? {
                              opacity: 0,
                              animation: `fadeIn 0.5s ease-in forwards`,
                              animationDelay: `${reasoningPhraseCount * 0.2}s`,
                              fontWeight: 500,
                            }
                          : { fontWeight: 500 };
                        return (
                          <div
                            className={`flex items-center gap-2 px-3 py-1.5 bg-gray-100 rounded-lg text-text text-sm mt-1 w-fit shadow-sm ${
                              step.done ? "text-success" : ""
                            }`}
                            style={style}
                          >
                            <span className="mx-1 text-text">
                              {step.step_name}
                            </span>
                            <ArrowUpRight className="w-4 h-4 text-text ml-1" />
                          </div>
                        );
                      })()}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
