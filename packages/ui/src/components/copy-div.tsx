import { Copy, Check } from 'lucide-react';
import React, { useState } from 'react';
import { Button } from './button.js';
import { cn } from '@/lib/utils';

interface CopyDivProps {
  title: string;
  content: string;
  icon?: React.ReactNode;
}

const CopyDiv: React.FC<CopyDivProps> = ({ title, content, icon }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy text: ', err);
    }
  };

  return (
    <div className="mt-4 p-4 bg-gray-50 rounded-md">
      <div className="flex justify-between items-start mb-2">
        <div className="flex items-center text-gray-900 text-sm">
          {icon && <span className="mr-2">{icon}</span>}
          {title}
        </div>
        <Button
          onClick={handleCopy}
          variant={'icon'}
          className={cn(
            'size-6 !p-0 transition-colors duration-200 ',
            copied && 'bg-green-100 hover:bg-green-200'
          )}
        >
          {copied ? (
            <Check className="size-4 p-[2px] text-green-600" />
          ) : (
            <Copy className="size-4 p-[2px] text-gray-900" />
          )}
        </Button>
      </div>
      <p className="text-gray-700 text-sm leading-relaxed">{content}</p>
    </div>
  );
};

export default CopyDiv;
