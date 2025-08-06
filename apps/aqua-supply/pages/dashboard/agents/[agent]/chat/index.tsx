import AgentDescription from '@/components/agent/agent-description';
import { ChatInput } from '@/components/chat-input';
import { ChatMessages, Message } from '@/components/chat-messages';
import AgentsLayout from '@/components/layouts/agents-layout';
import AgentChatLayout from '@/components/layouts/chat-layout';
import { useGetAgent } from '@/hooks/data-fetching/useAgent';
import { useCreateSession } from '@/hooks/data-fetching/useSession';
import { generateSessionNameFromMessage } from '@/lib/session-utils';
import { cn } from '@/lib/utils';
import { useRouter } from 'next/router';
import { ReactElement, useState } from 'react';
import type { AttachmentMeta } from '@/components/chat-input';
import { AttachmentProvider } from '@/contexts/attachment-context';
import AgentQuestionSidebar from '@/components/ui/agent-question-sidebar';
import { useToast } from '@/hooks/use-toast';

export default function AgentChatHomePage() {
  const router = useRouter();
  const [defaultMessage, setDefaultMessage] = useState('');
  const [questionOpen, setQuestionOpen] = useState(false);
  // Added tick to reset input after sample question is clicked
  const [tick, setTick] = useState(0);

  const { toast } = useToast();

  const { data: agentResponse, isLoading } = useGetAgent(router.query.agent as string, true);

  const agent = agentResponse?.data;

  const {
    mutateAsync: createSession,
    isPending: isCreatingSession,
    cancelRequest: cancelSessionCreation,
  } = useCreateSession(agent?.id || '');

  const [messages, setMessages] = useState<Array<Message>>([]);

  const handleSubmit = async (message: string, attachments?: AttachmentMeta[]) => {
    setQuestionOpen(false);
    const newMessage = {
      id: Date.now().toString(),
      content: message,
      role: 'user' as const,
      attachments: attachments || [],
    };
    setMessages(prev => [...prev, newMessage]);

    const thinkingMessage = {
      id: (Date.now() + 1).toString(),
      content: '',
      role: 'assistant' as const,
      status: 'thinking' as const,
    };
    setMessages(prev => [...prev, thinkingMessage]);

    if (agent?.id) {
      if (router.query.chat_id) {
        router.push(
          `/dashboard/agents/${agent.id}/chat/${router.query.chat_id}?message=${encodeURIComponent(
            message
          )}&attachments=true`
        );
        return;
      }

      const newSessionName = generateSessionNameFromMessage(
        message,
        attachments?.map(att => att.name)
      );

      try {
        const response = await createSession({ session_name: newSessionName });
        // Check for not_authorized scenario
        if (response?.status_code !== 200 && response?.data) {
          toast({
            title: response.message || 'Not authorized',
            description: response.message || '',
            variant: 'destructive',
          });
          // Remove the thinking message
          setMessages(prev => prev.filter(msg => msg.status !== 'thinking'));
          return;
        }
        // Only proceed if session creation is successful and not not_authorized
        router.push(
          `/dashboard/agents/${agent.id}/chat/${response.data.id}?message=${encodeURIComponent(
            message
          )}`
        );
      } catch (error) {
        if ((error as any).name === 'AbortError') {
          console.log('The session creation has been cancelled by user inside submit', error);
          setMessages(prev =>
            prev.map(msg =>
              msg.status === 'thinking'
                ? {
                    ...msg,
                    status: 'cancelled',
                    content: 'Message was cancelled',
                    originalMessage: message,
                  }
                : msg
            )
          );
        } else {
          console.log('error', error);
          setMessages(prev =>
            prev.map(msg =>
              msg.status === 'thinking'
                ? {
                    ...msg,
                    status: 'error',
                    content: 'Failed to get response',
                    originalMessage: message,
                  }
                : msg
            )
          );
        }
      }
    }
  };

  if (isLoading) {
    return (
      <AttachmentProvider>
        <div className="flex h-full">
          <div className="flex flex-col h-full w-full pb-6">
            <div className="flex-1 p-4 flex items-center">
              <div className="max-w-3xl xl:max-w-[800px] 2xl:max-w-6xl mx-auto w-full">
                <div className="p-5 px-0 flex flex-col gap-7">
                  <AgentDescription
                    setQuestionOpen={setQuestionOpen}
                    isLoading={true}
                    setDefaultMessage={setDefaultMessage}
                    setTick={setTick}
                  />
                </div>
              </div>
            </div>
            <ChatInput
              setDefaultMessage={setDefaultMessage}
              defaultMessage={defaultMessage}
              onSubmit={handleSubmit}
              isSending={isCreatingSession}
              cancelRequest={cancelSessionCreation}
              isInitiateLoading={isCreatingSession}
            />
          </div>
          {questionOpen && (
            <AgentQuestionSidebar
              setQuestionOpen={setQuestionOpen}
              agent={agent}
              setDefaultMessage={setDefaultMessage}
              setTick={setTick}
            />
          )}
        </div>
      </AttachmentProvider>
    );
  }

  return (
    <AttachmentProvider>
      <div className="flex h-full">
        <div className="flex flex-col h-full w-full pb-6">
          <div className={cn('flex-1 p-4 flex', messages.length === 0 ? 'items-center' : 'pt-0')}>
            <div className="max-w-3xl xl:max-w-[800px] 2xl:max-w-6xl mx-auto w-full">
              <div className="p-5 px-0 flex flex-col gap-7">
                {messages.length === 0 ? (
                  <AgentDescription
                    setQuestionOpen={setQuestionOpen}
                    agent={agent}
                    setDefaultMessage={setDefaultMessage}
                    setTick={setTick}
                  />
                ) : (
                  <div className="flex flex-col gap-7">
                    <ChatMessages messages={messages} />
                  </div>
                )}
              </div>
            </div>
          </div>

          <ChatInput
            key={tick}
            setDefaultMessage={setDefaultMessage}
            defaultMessage={defaultMessage}
            onSubmit={handleSubmit}
            isSending={isCreatingSession}
            cancelRequest={cancelSessionCreation}
            isInitiateLoading={isCreatingSession}
          />
        </div>
        {questionOpen && (
          <AgentQuestionSidebar
            setQuestionOpen={setQuestionOpen}
            agent={agent}
            setDefaultMessage={setDefaultMessage}
            setTick={setTick}
          />
        )}
      </div>
    </AttachmentProvider>
  );
}

AgentChatHomePage.getLayout = function getLayout(page: ReactElement) {
  return (
    <AgentsLayout>
      <AgentChatLayout>{page}</AgentChatLayout>
    </AgentsLayout>
  );
};
