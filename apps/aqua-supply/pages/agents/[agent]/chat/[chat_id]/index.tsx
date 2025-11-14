import { AgentAvatar } from "@/components/agent/agent-description";
import { AIHubSidebar } from "@/components/agent/sidebar/ai-hub-sidebar";
import { ChatInput } from "@/components/chat-input";
import { ChatList } from "@/components/agent/sidebar/chatlist";
import { ChatMessages, Message } from "@/components/chat-messages";
import DashboardLayout from "@/components/layouts/dashboard-layout";
import ResourceSidebar from "@/components/resource-sidebar";
import AgentQuestionSidebar from "@/components/ui/agent-question-sidebar";
import { Button } from "@/components/ui/button";
import ChatStepsSidebar from "@/components/ui/chat-steps-sidebar";
import { Skeleton } from "@/components/ui/skeleton";
import { Large, Small } from "@/components/ui/typography";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  AttachmentProvider,
  useAttachmentIds,
} from "@/contexts/attachment-context";
import { useGetAgent } from "@/hooks/data-fetching/useAgent";
import {
  useGetConversation,
  useGetSteps,
  useInitiateConversation,
  useSendMessage,
} from "@/hooks/data-fetching/useConversation";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import scrollStyles from "@/styles/components/ui/scrollbar.module.css";
import { useQueryClient } from "@tanstack/react-query";
import SmallAgentSvg from "@/public/images/smallAgentSvg";

import { useRouter } from "next/router";
import { ReactElement, useEffect, useRef, useState } from "react";
import { ChevronRight } from "lucide-react";

// Add AttachmentMeta type for attachments
interface AttachmentMeta {
  name: string;
  type: string;
  s3Path: string;
  url: string;
}

export default function AgentChatPage() {
  const router = useRouter();
  const { chat_id: sessionId, agent: agentId } = router.query;
  const [messages, setMessages] = useState<Array<Message>>([]);
  const [agentStepData, setAgentStepData] = useState({ name: "", output: "" });
  const [isNewChat, setIsNewChat] = useState(false);
  const [lastAskedMessageId, setLastAskedMessageId] = useState<string | null>(
    null
  );
  const prevChatIdRef = useRef<string | undefined>(undefined);
  const isInitialMount = useRef(true);
  const [questionOpen, setQuestionOpen] = useState(false);
  const [defaultMessage, setDefaultMessage] = useState("");
  const [tick, setTick] = useState(0);
  const [isAgentPopoverOpen, setIsAgentPopoverOpen] = useState(false);

  const {
    attachmentIds,
    attachmentDetails,
    setAttachmentIds,
    setAttachmentDetails,
  } = useAttachmentIds();
  const queryClient = useQueryClient();
  // Add effect to sync with React Query cache
  useEffect(() => {
    const cachedAttachments = queryClient.getQueryData(["attachmentDetails"]);
    if (cachedAttachments && !attachmentDetails.length) {
      setAttachmentDetails(cachedAttachments as AttachmentMeta[]);
    }
  }, [queryClient, setAttachmentDetails, attachmentDetails.length]);

  const urlMessageRef = useRef<string>("");
  const [skipInitialFetch, setSkipInitialFetch] = useState(true);

  const { data: agentResponse, isLoading: isAgentsLoading } = useGetAgent(
    agentId as string,
    true
  );
  const agent = agentResponse?.data;

  const isPollingEnabled = !!agent?.config?.is_langgraph_agent;

  const { data: conversationData, isLoading: chatsLoading } =
    useGetConversation(
      agentId as string,
      sessionId as string,
      skipInitialFetch || !agent,
      isPollingEnabled
    );

  const {
    mutateAsync: sendMessage,
    isPending: isSending,
    cancelRequest,
  } = useSendMessage(agentId as string, sessionId as string);

  const { toast } = useToast();

  useEffect(() => {
    const message = router.query.message;
    const hasAttachments = router.query.attachments === "true";

    if (!message && !hasAttachments) {
      setSkipInitialFetch(false);
    }

    if (
      typeof message === "string" &&
      message &&
      messages.length === 0 &&
      !hasAttachments
    ) {
      let decodedMessage: string;

      try {
        decodedMessage = decodeURIComponent(message);
      } catch (error) {
        console.error(error);
        decodedMessage = message;
      }
      urlMessageRef.current = decodedMessage;
      handleSubmit(decodedMessage);
    }

    if (hasAttachments && messages.length === 0) {
      let decodedMessage: string;
      try {
        decodedMessage = decodeURIComponent(message as string);
      } catch (error) {
        console.error(error);
        decodedMessage = message as string;
      }
      urlMessageRef.current = decodedMessage;
      handleSubmit(decodedMessage);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Reset when chat session changes
  useEffect(() => {
    setAgentStepData({ name: "", output: "" });

    if (isInitialMount.current) {
      isInitialMount.current = false;
      prevChatIdRef.current = router.query.chat_id as string;
      return;
    }

    // Only reset messages if we're not creating a new chat and the chat ID has actually changed
    if (!isNewChat && router.query.chat_id !== prevChatIdRef.current) {
      setSkipInitialFetch(false);
      setMessages([]);
      setAttachmentIds([]); // Reset attachment IDs
      setAttachmentDetails([]); // Reset attachment details
    }
    prevChatIdRef.current = router.query.chat_id as string;
  }, [router.query.chat_id, isNewChat, setAttachmentIds, setAttachmentDetails]);

  useEffect(() => {
    if (conversationData?.code === 1) {
      router.replace(`/agents/`);
    } else if (conversationData?.data?.conversations.conversation) {
      const formattedMessages = conversationData.data.conversations.conversation
        .map((conv) => [
          {
            id: `${conv.conversation_datetime}-user`,
            content: conv.user_message,
            role: "user" as const,
            attachments:
              Array.isArray(conv.attachments) && conv.attachments.length > 0
                ? conv.attachments.map((att) => ({
                    name:
                      att.file_name ||
                      att.s3_folder_path?.split("/").pop() ||
                      "file",
                    type: att.file_extension || "application/octet-stream",
                    s3Path: att.s3_folder_path,
                    url: `https://ideaboxai-test.s3.amazonaws.com/${att.s3_folder_path}`,
                  }))
                : [],
          },
          {
            id: `${conv.conversation_datetime}-assistant`,
            content: conv.is_cancelled
              ? "Message was cancelled."
              : conv.agent_response.message,
            role: "assistant" as const,
            steps: conv.is_cancelled ? [] : conv.agent_response.agent_steps,
            isCancelled: conv.is_cancelled,
            files: conv.agent_response.files,
          },
        ])
        .flat();
      setMessages(formattedMessages);
      setIsNewChat(false);
      setLastAskedMessageId(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversationData]);

  const {
    mutateAsync: initiateConversation,
    isPending: isInitiating,
    cancelRequest: cancelInitiateConversation,
  } = useInitiateConversation(agentId as string, sessionId as string);
  const [processId, setProcessId] = useState<string>("");
  const { data: stepsData } = useGetSteps(
    agentId as string,
    sessionId as string,
    processId,
    !processId
  );

  useEffect(() => {
    const steps = stepsData?.data.steps;
    const files = stepsData?.data.files;
    if (steps?.length && processId) {
      const lastStep = steps[steps.length - 1];
      if (lastStep.done && lastStep.type === "final_message") {
        const assistantResponse = {
          id: (Date.now() + 2).toString(),
          content: lastStep.step_output,
          role: "assistant" as const,
          steps,
          files: files || [],
        };
        setMessages((prev) =>
          prev.map((msg) =>
            msg.status === "thinking" ? assistantResponse : msg
          )
        );
        setProcessId("");
        // Reset animation state after content is loaded and animation completes
        setTimeout(() => {
          setIsNewChat(false);
        }, 2000); // 2 seconds should be enough for the animation to complete
      } else {
        setMessages((prev) =>
          prev.map((msg) =>
            msg.status === "thinking" ? { ...msg, steps } : msg
          )
        );
      }
    }
  }, [stepsData, processId]);

  const handleSubmit = async (message: string) => {
    setQuestionOpen(false);
    // Reset attachments if this is the first message in a new chat
    if (prevChatIdRef.current !== router.query.chat_id) {
      setAttachmentIds([]);
      setAttachmentDetails([]);
      prevChatIdRef.current = router.query.chat_id as string;
    }
    setIsNewChat(true);
    // Create user message with all attachments
    const newMessage = {
      id: Date.now().toString(),
      content: message,
      role: "user" as const,
      attachments: attachmentDetails || [],
    };
    setMessages((prev) => [...prev, newMessage]);
    setLastAskedMessageId(newMessage.id);

    const thinkingMessage = {
      id: (Date.now() + 1).toString(),
      content: "",
      role: "assistant" as const,
      status: "thinking" as const,
    };
    setMessages((prev) => [...prev, thinkingMessage]);

    try {
      if (isPollingEnabled) {
        const response = await initiateConversation({
          user_message: message,
          attachment_ids: attachmentIds || [],
        });

        // Check for not_authorized scenario
        if (
          response?.status_code !== 200 &&
          response?.data &&
          (response.data as any).not_authorized
        ) {
          toast({
            title: response.message || "Not authorized",
            description: response.message || "",
            variant: "destructive",
          });
          // Remove the thinking message
          setMessages((prev) =>
            prev.filter((msg) => msg.status !== "thinking")
          );
          return;
        }

        if (response?.data) {
          setProcessId(response.data.process_id);
          setAttachmentIds([]);
          setAttachmentDetails([]);
        }
      } else {
        const response = await sendMessage({
          user_message: message,
          attachment_ids: attachmentIds || [],
        });

        if (response?.data) {
          const assistantResponse = {
            id: (Date.now() + 2).toString(),
            content: response.data.message,
            role: "assistant" as const,
            steps: response.data.agent_steps,
            files: response.data.files,
          };
          setMessages((prev) =>
            prev.map((msg) =>
              msg.status === "thinking" ? assistantResponse : msg
            )
          );
          setTimeout(() => {
            setIsNewChat(false);
          }, 2000);
        }
      }
    } catch (error) {
      if ((error as any).name === "AbortError") {
        setMessages((prev) =>
          prev.map((msg) =>
            msg.status === "thinking"
              ? {
                  ...msg,
                  status: "cancelled",
                  content: "Message was cancelled",
                  originalMessage: message,
                  isCancelled: true,
                }
              : msg
          )
        );
      } else {
        setMessages((prev) =>
          prev.map((msg) =>
            msg.status === "thinking"
              ? {
                  ...msg,
                  status: "error",
                  content: "Failed to get response",
                  originalMessage: message,
                }
              : msg
          )
        );
      }
    } finally {
      /* eslint-disable @typescript-eslint/no-unused-vars */
      const {
        message: _,
        attachments: __,
        attachment_details: ___,
        ...restQuery
      } = router.query;
      router.replace(
        {
          pathname: router.pathname,
          query: restQuery,
        },
        undefined,
        { shallow: true }
      );
    }
  };

  const scrollToBottom = () => {
    const chatContainer = document.querySelector(".scroll-contain");
    if (chatContainer) {
      chatContainer.scrollTop = chatContainer.scrollHeight;
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const [showResourcePanel, setShowResourcePanel] = useState(false);
  const [resourceFiles, setResourceFiles] = useState<any[]>([]);

  const handleSetAgentStepData = (data: { name: string; output: string }) => {
    setAgentStepData(data);
    if (data.output) setShowResourcePanel(false);
  };

  if (chatsLoading || isAgentsLoading) {
    return (
      <div className="flex flex-col h-full overflow-hidden pb-6 w-full">
        <div
          className={cn(
            "flex-1 overflow-y-auto mb-4 scroll-contain",
            scrollStyles.scrollbarStyle
          )}
        >
          <div className="max-w-3xl xl:max-w-[800px] 2xl:max-w-6xl mx-auto p-5 px-0">
            <div className="flex flex-col gap-7">
              {[1, 2, 3].map((index) => (
                <div key={index} className="flex flex-col gap-4">
                  <div className="flex gap-4 items-start">
                    <Skeleton className="h-8 w-8 rounded-full" />
                    <div className="space-y-2 flex-1">
                      <Skeleton className="h-4 w-24" />
                      <div className="space-y-2">
                        <Skeleton className="h-4 w-3/4" />
                        <Skeleton className="h-4 w-1/2" />
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-4 items-start">
                    <Skeleton className="h-8 w-8 rounded-full" />
                    <div className="space-y-2 flex-1">
                      <Skeleton className="h-4 w-24" />
                      <div className="space-y-2">
                        <Skeleton className="h-4 w-2/3" />
                        <Skeleton className="h-4 w-3/4" />
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="">
          <div className="max-w-3xl w-[90%] xl:max-w-[800px] 2xl:max-w-6xl mx-auto">
            <ChatInput
              key={tick}
              onSubmit={handleSubmit}
              cancelRequest={cancelRequest}
              isSending={isSending}
              isInitiateLoading={isInitiating}
              setQuestionOpen={setQuestionOpen}
              questionOpen={questionOpen}
              defaultMessage={defaultMessage}
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full">
      <div className="flex flex-col h-full w-full pb-6 overflow-hidden ">
        <div className=" px-4 pt-4">
          <Popover
            open={isAgentPopoverOpen}
            onOpenChange={setIsAgentPopoverOpen}
          >
            <PopoverTrigger asChild>
              <Button
                variant="secondary"
                className="lg:hidden bg-background-hover justify-between gap-2 "
              >
                <SmallAgentSvg />
                <span className="text-sm font-semibold text-gray-700 dark:text-gray-200">
                  Agents
                </span>
                <ChevronRight />
              </Button>
            </PopoverTrigger>
            <PopoverContent align="start" className="w-[320px] p-0">
              <div className="max-h-80 overflow-y-auto p-2">
                <ChatList
                  isCollapsed
                  onAgentSelect={() => setIsAgentPopoverOpen(false)}
                />
              </div>
            </PopoverContent>
          </Popover>
        </div>
        <div
          className={cn(
            "flex-1 overflow-y-auto mb-4 scroll-contain",
            scrollStyles.scrollbarStyle
          )}
        >
          <div className="w-[90%] mx-auto p-5 px-0">
            <div className="flex flex-col gap-7">
              {messages.length === 0 ? (
                <div className="flex items-center justify-center min-h-[60vh]">
                  <div className="border border-gray-300 p-3 rounded-xl gap-3 flex flex-col max-w-3xl w-[90%] xl:max-w-[800px] 2xl:max-w-6xl">
                    <div className="flex justify-between items-center">
                      <AgentAvatar agent={agent} />

                      <span className="text-gray-400 text-xs text-right">
                        Builder
                        <br />
                        {agent?.created_by_display_name}
                      </span>
                    </div>
                    <Large>{agent?.name}</Large>
                    <Small className="text-gray-700">
                      {agent?.description}
                    </Small>
                  </div>
                </div>
              ) : (
                <ChatMessages
                  messages={messages}
                  setAgentStepData={handleSetAgentStepData}
                  onRegenerate={handleSubmit}
                  isPollingEnabled={isPollingEnabled}
                  isNewChat={isNewChat}
                  lastAskedMessageId={lastAskedMessageId}
                  showResourcePanel={showResourcePanel}
                  setShowResourcePanel={setShowResourcePanel}
                  resourceFiles={resourceFiles}
                  setResourceFiles={setResourceFiles}
                />
              )}
            </div>
          </div>
        </div>
        <div className="">
          <div className="max-w-3xl w-[90%] xl:max-w-[800px] 2xl:max-w-6xl mx-auto">
            <ChatInput
              key={tick}
              onSubmit={handleSubmit}
              cancelRequest={async () => {
                try {
                  if (isPollingEnabled) {
                    await cancelInitiateConversation();
                    if (processId) {
                      setProcessId("");
                      setMessages((prev) =>
                        prev.map((msg) =>
                          msg.status === "thinking"
                            ? {
                                ...msg,
                                status: "cancelled",
                                content: "Message was cancelled",
                                steps: [],
                                isCancelled: true,
                              }
                            : msg
                        )
                      );
                    }
                  } else {
                    cancelRequest();
                  }
                } catch (error) {
                  console.log(
                    "There was some error while stopping chat: ",
                    error
                  );
                }
              }}
              isSending={isSending || isInitiating || !!processId}
              isDisabled={!!processId}
              isInitiateLoading={isInitiating}
              setQuestionOpen={setQuestionOpen}
              questionOpen={questionOpen}
              defaultMessage={defaultMessage}
            />
          </div>
        </div>
      </div>
      {agentStepData.output && (
        <ChatStepsSidebar
          agentStepData={agentStepData}
          setAgentStepData={handleSetAgentStepData}
        />
      )}
      {questionOpen && (
        <AgentQuestionSidebar
          setQuestionOpen={setQuestionOpen}
          agent={agent}
          setDefaultMessage={setDefaultMessage}
          setTick={setTick}
        />
      )}
      {showResourcePanel && (
        <ResourceSidebar
          open={showResourcePanel}
          onClose={() => setShowResourcePanel(false)}
          resources={resourceFiles}
        />
      )}
    </div>
  );
}

AgentChatPage.getLayout = function getLayout(page: ReactElement) {
  return (
    <DashboardLayout
      centerChildren={true}
      className="flex flex-col h-screen w-full overflow-hidden min-h-full"
    >
      <div className="flex w-full flex-1 gap-3 overflow-hidden">
        <div className="hidden h-full z-0 lg:block">
          <AIHubSidebar />
        </div>

        <div className="flex-1 h-full w-full bg-background-second  overflow-hidden rounded-2xl">
          <main className="flex flex-col h-full ">
            <div className="pr-1 rounded-2xl flex-1 flex flex-col overflow-hidden border border-gray-200">
              <AttachmentProvider>{page}</AttachmentProvider>
            </div>
          </main>
        </div>
      </div>
    </DashboardLayout>
  );
};
