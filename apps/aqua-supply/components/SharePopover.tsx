import { Share2, Timer, Link2, CircleCheckBig, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { Button } from './ui/button';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select/select';
import { Label } from './ui/label';
import { useGetSessions } from '@/hooks/data-fetching/useSession';
import { useRouter } from 'next/router';
import { ShareResponse, useShareAgent } from '@/hooks/data-fetching/useAgent';
import { useQueryClient } from '@tanstack/react-query';
import { MainResponse } from '@/hooks/data-fetching/types';

const EXPIRY_OPTIONS = [
  { value: '1 hour', label: '1 hour' },
  { value: '1 day', label: '1 day' },
  { value: '1 week', label: '1 week' },
  { value: '1 month', label: '1 month' },
  { value: '6 month', label: '6 months' },
  { value: 'never', label: 'Never' },
];

const copyToClipboard = async (text: string): Promise<boolean> => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (error) {
    console.log('Failed to copy to clipboard:', error);
    // Fallback for clipboard errors
    const textArea = document.createElement('textarea');
    textArea.value = text;
    document.body.appendChild(textArea);
    textArea.select();
    try {
      document.execCommand('copy');
      return true;
    } catch (fallbackError) {
      console.error('Failed to copy:', fallbackError);
      return false;
    } finally {
      document.body.removeChild(textArea);
    }
  }
};

function SharePopover() {
  const router = useRouter();
  const { chat_id: sessionId, agent: agentId } = router.query;
  const { data: sessionsData } = useGetSessions(agentId as string);
  const user_id = sessionsData?.data?.agent_sessions[0]?.user_id ?? '';
  const [isPopoverOpen, setIsPopoverOpen] = useState(false);
  const [copyButtonText, setCopyButtonText] = useState('Copy Link');
  const [expiryTime, setExpiryTime] = useState('6-months');
  const [, setShareUrl] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const queryClient = useQueryClient();
  const data = queryClient.getQueriesData({ queryKey: ['query-share-url', agentId, expiryTime] });

  const { mutateAsync: shareAgent } = useShareAgent();

  const handleShare = async () => {
    try {
      const payload = {
        agent_id: agentId as string,
        session_id: sessionId as string,
        expiry_time: expiryTime,
        user_id: user_id,
      };

      const response = data?.length
        ? (data[0][1] as MainResponse<ShareResponse>)
        : await shareAgent(payload);
      const shareUrl = `${window.location.origin}/share/chat/${response?.data?.share_conversation_uuid}`;
      if (shareUrl) {
        setShareUrl(shareUrl);
        return shareUrl;
      }
      return null;
    } catch (error) {
      console.error('Error sharing:', error);
      return null;
    }
  };

  const handleCopyLink = async () => {
    try {
      setIsLoading(true);
      const urlToCopy = await handleShare();
      if (!urlToCopy) {
        setCopyButtonText('Failed to generate link');
        setTimeout(() => {
          setCopyButtonText('Copy Link');
        }, 3000);
        return;
      }

      const success = await copyToClipboard(urlToCopy);
      setCopyButtonText(success ? 'Copied' : 'Failed to copy');

      setTimeout(() => {
        setCopyButtonText('Copy Link');
      }, 3000);
    } catch (error) {
      console.error('Error in handleCopyLink:', error);
      setCopyButtonText('Failed to copy');
      setTimeout(() => {
        setCopyButtonText('Copy Link');
      }, 3000);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div>
      {' '}
      <Popover open={isPopoverOpen} onOpenChange={setIsPopoverOpen}>
        <PopoverTrigger asChild className="z-50">
          <Button variant={'ghost'} className="bg-gray-200">
            <Share2 size={20} />
            Share
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[320px] shadow-soft-1 bg-transparent border-none  !p-0  space-y-2 mr-[118px]">
          <div className="bg-popover text-popover-foreground rounded-lg shadow-md p-4">
            <p className="text-sm font-medium  mb-4">Share this Thread</p>

            <div className="flex items-center space-x-3 mb-4">
              <div className="p-2 bg-gray-100 rounded-full">
                <Share2 size={18} className="text-primary" />
              </div>
              <div>
                <p className="text-sm font-medium">Anyone with the link</p>
                <p className="text-sm text-gray-500">Anyone with the link can view</p>
              </div>
            </div>

            <div className="flex items-center space-x-3 mb-6">
              <div className="p-2 bg-gray-100 rounded-full">
                <Timer size={18} className="text-primary" />
              </div>
              <div className="flex-1">
                <Label>Link Expiration</Label>

                <Select defaultValue="6 month" onValueChange={value => setExpiryTime(value)}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select expiration" />
                  </SelectTrigger>
                  <SelectContent>
                    {EXPIRY_OPTIONS.map(option => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <Button
              variant={'outline'}
              className={`w-full border-none bg-accent ${
                copyButtonText === 'Copied' ? 'text-success hover:text-success' : ''
              }`}
              onClick={handleCopyLink}
              disabled={isLoading}
            >
              {isLoading ? (
                <Loader2 size={20} className="animate-spin" />
              ) : copyButtonText === 'Copy Link' ? (
                <Link2 size={20} />
              ) : (
                <CircleCheckBig size={20} className="text-success" />
              )}
              {isLoading ? 'Generating Link...' : copyButtonText}
            </Button>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}

export default SharePopover;
