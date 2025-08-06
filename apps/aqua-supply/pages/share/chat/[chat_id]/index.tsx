import { ChatInput } from '@/components/chat-input';
import { ChatMessages, Message } from '@/components/chat-messages';
import ShareLayout from '@/components/layouts/share-layout';
import {
  AlertDialog,
  AlertDialogDescription,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogCancel,
  AlertDialogFooter,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import ChatStepsSidebar from '@/components/ui/chat-steps-sidebar';
import { Skeleton } from '@/components/ui/skeleton';
import {
  singleConversation,
  useGetSharedConversation,
} from '@/hooks/data-fetching/useConversation';
import { cn } from '@/lib/utils';
import scrollStyles from '@/styles/components/ui/scrollbar.module.css';
import { uniqueId } from 'lodash';
import { useRouter } from 'next/router';
import { useEffect, useRef, useState } from 'react';
import { AttachmentProvider } from '@/contexts/attachment-context';

const AgentChatPage = () => {
  const router = useRouter();
  const { chat_id: sessionId } = router.query;
  const [messages, setMessages] = useState<Array<Message>>([]);
  const [agentStepData, setAgentStepData] = useState({ name: '', output: '' });
  const [sharedInfo, setSharedInfo] = useState<{
    created_by: string;
    last_update: string;
    profile_image_url: string;
  }>({
    created_by: '',
    last_update: '',
    profile_image_url: '',
  });
  const [isNewChat, setIsNewChat] = useState(false);
  const [showDialog, setShowDialog] = useState<boolean>(true);
  const [globalAgentId, setGlobalAgentId] = useState<string | null>(null);
  const [lastAskedMessageId, setLastAskedMessageId] = useState<string | null>(null);
  const prevChatIdRef = useRef<string | undefined>(undefined);
  const isInitialMount = useRef(true);

  const isPollingEnabled = true;

  const { data: conversationData, isLoading: chatsLoading } = useGetSharedConversation(
    sessionId as string
  );

  // Reset when chat session changes
  useEffect(() => {
    setAgentStepData({ name: '', output: '' });

    if (isInitialMount.current) {
      isInitialMount.current = false;
      prevChatIdRef.current = router.query.chat_id as string;
      return;
    }

    // Only reset messages if we're not creating a new chat and the chat ID has actually changed
    if (!isNewChat && router.query.chat_id !== prevChatIdRef.current) {
      setMessages([]);
    }
    prevChatIdRef.current = router.query.chat_id as string;
  }, [router.query.chat_id, isNewChat]);

  useEffect(() => {
    if (conversationData?.data?.agent_id) {
      setGlobalAgentId(conversationData.data.agent_id);
    }
  }, [conversationData]);

  useEffect(() => {
    if (conversationData?.data?.conversations) {
      const formattedMessages = conversationData?.data?.conversations.conversation
        .map((conv: singleConversation) => [
          {
            id: `${conv.agent_response.message + uniqueId()}-user`,
            content: conv.user_message,
            role: 'user' as const,
            image: conv.attachments?.[0] ?? false,
          },
          {
            id: `${conv.agent_response.message + uniqueId()}-assistant`,
            content: conv.agent_response.message,
            role: 'assistant' as const,
            steps: conv.agent_response.agent_steps,
          },
        ])
        .flat();
      setMessages(formattedMessages);
      setIsNewChat(false);
      if (conversationData?.data?.conversations.conversation.length > 0) {
        setSharedInfo({
          created_by: conversationData?.data?.conversations.conversation[0]?.created_by ?? '',
          last_update: conversationData?.data?.conversations.conversation[0]?.last_update ?? '',
          profile_image_url:
            conversationData?.data?.conversations.conversation[0]?.profile_image_url ?? '',
        });
      }

      setLastAskedMessageId(null);
    }
  }, [conversationData]);

  const handleSubmit = async () => {};

  const scrollToBottom = () => {
    const chatContainer = document.querySelector('.overflow-y-auto');
    if (chatContainer) {
      chatContainer.scrollTop = chatContainer.scrollHeight;
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const content = (
    <AttachmentProvider>
      {chatsLoading ? (
        <div className="flex flex-col h-full overflow-hidden pb-6">
          <div className={cn('flex-1 overflow-y-auto mb-4', scrollStyles.scrollbarStyle)}>
            <div className="max-w-3xl mx-auto p-5 px-0">
              <div className="flex flex-col gap-7  justify-center ">
                {[1, 2, 3].map(index => (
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
            <div className="max-w-3xl mx-auto">
              <ChatInput onSubmit={handleSubmit} cancelRequest={() => {}} inputDisabled={true} />
            </div>
          </div>
        </div>
      ) : conversationData?.data?.link_expired ? (
        <AlertDialog open={showDialog}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle className="text-md text-center">Link Expired</AlertDialogTitle>
              <AlertDialogDescription className="text-sm text-center">
                This link is no longer available. Please request a new link or contact the owner for
                access
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter className="justify-center sm:justify-center mt-4">
              <AlertDialogCancel onClick={() => setShowDialog(false)}>Close</AlertDialogCancel>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      ) : (
        <div className="flex h-full">
          <div className="flex flex-col h-full w-full pb-20">
            <div className={cn('flex-1 overflow-y-auto mb-4', scrollStyles.scrollbarStyle)}>
              <div className="w-[90%] mx-auto p-5 px-0">
                <div className="flex flex-col gap-7">
                  {messages.length === 0 ? (
                    <div className="flex flex-col gap-7 items-center justify-center h-full">
                      <div className="text-center space-y-4">
                        <h2 className="text-2xl font-semibold">Start a conversation</h2>
                        <p className="text-gray-500">
                          Send a message to begin chatting with the agent
                        </p>
                      </div>
                    </div>
                  ) : (
                    <ChatMessages
                      messages={messages}
                      setAgentStepData={setAgentStepData}
                      onRegenerate={handleSubmit}
                      isPollingEnabled={isPollingEnabled}
                      isNewChat={isNewChat}
                      lastAskedMessageId={lastAskedMessageId}
                      agentId={globalAgentId}
                    />
                  )}
                </div>
              </div>
            </div>
            <div className="">
              <div className="max-w-3xl w-[90%] xl:max-w-[800px] 2xl:max-w-6xl mx-auto">
                <ChatInput
                  onSubmit={handleSubmit}
                  cancelRequest={() => {}}
                  isSending={false}
                  isDisabled={true}
                  inputDisabled={true}
                />
              </div>
            </div>
          </div>
          {agentStepData.output && (
            <ChatStepsSidebar agentStepData={agentStepData} setAgentStepData={setAgentStepData} />
          )}
        </div>
      )}
    </AttachmentProvider>
  );

  return (
    <ShareLayout sharedInfo={sharedInfo} agentId={globalAgentId}>
      {content}
    </ShareLayout>
  );
};

export default AgentChatPage;
