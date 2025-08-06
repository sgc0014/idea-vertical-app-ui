import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Search, WrenchIcon, X } from 'lucide-react';
import styles from '../../styles/components/chat-content.module.css';
import Image from 'next/image';
import { AgentStep } from '@/hooks/data-fetching/useConversation';
import QuestionIconSvg from '../../../public/images/questionSvg';
import FileCheckIconSvg from '../../../public/images/fileCheckSvg';

interface ChatStepsSidebarProps {
  agentStepData: {
    name: string;
    output: string;
    type?: AgentStep['type'];
  };
  setAgentStepData: ({
    name,
    output,
    type,
  }: {
    name: string;
    output: string;
    type?: AgentStep['type'];
  }) => void;
}

// Helper to extract Tavily Tool Output JSON from HTML
function extractTavilyResults(html: string) {
  const match = html.match(/<h2>Tool Output<\/h2>\s*<p>([\s\S]*?)<\/p>/);
  if (!match) return null;
  try {
    const jsonStr = match[1].replace(/<br\s*\/>/g, '\n');
    return JSON.parse(jsonStr);
  } catch {
    return null;
  }
}

const ChatStepsSidebar = ({ agentStepData, setAgentStepData }: ChatStepsSidebarProps) => {
  return (
    <div
      className={cn(
        'border-l border-gray-300 text-text min-w-[320px] max-w-[320px] flex flex-col gap-2',
        styles.reasoningContent
      )}
    >
      <div className="flex justify-between p-2">
        <div className="flex flex-col gap-4">
          <div className="flex gap-2 items-center">
            {agentStepData?.type === 'tool_call' ? (
              <>
                <WrenchIcon strokeWidth={1.5} />{' '}
                <span className="font-medium text-base">Tools</span>
              </>
            ) : (
              <>
                {agentStepData?.type === 'final_message' ? (
                  <FileCheckIconSvg width={18} height={18} />
                ) : (
                  <QuestionIconSvg width={18} height={18} color="red" />
                )}{' '}
                <span className="font-medium">{agentStepData?.name}</span>
              </>
            )}
          </div>

          {agentStepData?.type === 'tool_call' && (
            <span className="break-words overflow-hidden font-medium text-sm mb-2.5">
              {agentStepData?.name}
            </span>
          )}
        </div>
        <Button
          size="icon"
          variant="ghost"
          onClick={() => setAgentStepData({ name: '', output: '' })}
          className="h-2 w-2 p-2 opacity-70 hover:opacity-100 rounded-sm hover:bg-transparent mt-1 focus:ring-2 focus:ring-primary focus:ring-offset-2"
        >
          <X />
        </Button>
      </div>
      <div className="overflow-y-auto p-2 pt-0">
        {agentStepData?.name?.includes('tavily_search') ? (
          (() => {
            const resultsObj = extractTavilyResults(agentStepData.output);
            if (!resultsObj || !Array.isArray(resultsObj.results))
              return <div>Invalid or no results.</div>;
            return (
              <div>
                <div className="flex items-center gap-2 mb-2 py-2 pl-4">
                  <Search className="h-4 w-4" />
                  <div className="text-xs text-gray-500">Search results</div>
                </div>
                <ul className="space-y-4">
                  {resultsObj.results.map((item: any, idx: number) => (
                    <li key={idx} className="pl-4">
                      <div className="flex gap-3">
                        {(item.image || item.icon) && (
                          <div className="relative h-12 w-12 flex-shrink-0">
                            <Image
                              src={item.image || item.icon}
                              alt={item.title}
                              fill
                              className="object-cover rounded-md"
                            />
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <a
                            href={item.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-semibold text-primary underline"
                          >
                            {item.title}
                          </a>
                          <div className="text-sm text-gray-700 mt-1">{item.content}</div>
                          <div className="text-xs text-gray-400 mt-1">{item.url}</div>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })()
        ) : (
          <div
            className={cn(styles.chatContent)}
            dangerouslySetInnerHTML={{ __html: agentStepData?.output || '' }}
          />
        )}
      </div>
    </div>
  );
};

export default ChatStepsSidebar;
