import React from 'react';
import { AttachmentIcon } from '@/components/ui/attachment-icon';
import { formatBytesLocal } from '@/lib/utils';
import { X } from 'lucide-react';

interface ResourceSidebarProps {
  open: boolean;
  onClose: () => void;
  resources: Array<{
    file_name: string;
    file_size: number;
    file_type: string;
    s3_url: string;
  }>;
}

const ResourceSidebar: React.FC<ResourceSidebarProps> = ({ open, onClose, resources }) => {
  if (!open) return null;
  return (
    <div className="border-l border-gray-300 text-text min-w-[320px] max-w-[320px] flex flex-col bg-background-second">
      <div className="flex items-center justify-between px-4 py-3">
        <span className="font-semibold text-base">Resources ({resources.length})</span>
        <button className="text-gray-400 hover:text-gray-700 text-xl font-bold" onClick={onClose}>
          <X className="w-5 h-5 text-text" />
        </button>
      </div>
      <div className="overflow-y-auto flex-1 px-2 py-2">
        {resources.map((src, idx) => (
          <a
            key={src.file_name + idx}
            href={src.s3_url || '#'}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3 rounded-lg px-2 py-1 mb-2 bg-gray-50 hover:bg-gray-100"
            style={{ textDecoration: 'none' }}
          >
            <span className="flex items-center justify-center w-7 h-5 rounded-full bg-gray-100 text-gray-500 text-xs font-medium select-none">
              {idx + 1}
            </span>
            <div className="flex items-center justify-center mr-2">
              <AttachmentIcon type={src.file_type} />
            </div>
            <div className="flex flex-col min-w-0 flex-1">
              <span className="text-xs text-gray-500 truncate flex-1" title={src.file_name}>
                {src.file_name}
              </span>
              <span className="flex flex-row items-center gap-1 text-[10px] text-gray-400 leading-tight">
                <span className="text-text">
                  {(src.file_type || '').replace('.', '').toUpperCase()}
                </span>
                <span>
                  {typeof src.file_size === 'number' ? formatBytesLocal(src.file_size) : ''}
                </span>
              </span>
            </div>
          </a>
        ))}
      </div>
    </div>
  );
};

export default ResourceSidebar;
