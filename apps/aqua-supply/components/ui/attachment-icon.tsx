import {
  FileIcon,
  FileSpreadsheet,
  FileText,
  Image as ImageIcon,
  Video as VideoIcon,
} from 'lucide-react';

interface AttachmentIconProps {
  file?: File;
  type?: string;
  className?: string;
}

export function AttachmentIcon({ file, type, className = 'h-8 w-8' }: AttachmentIconProps) {
  // Determine the file type - prioritize file.type if available, otherwise use the type prop
  let fileType = '';
  let fileName = '';

  if (file) {
    fileType = file.type.toLowerCase();
    fileName = file.name.toLowerCase();
  } else if (type) {
    fileType = type.toLowerCase();
  }

  // PDF files
  if (fileType.includes('pdf')) {
    return <FileText className={`${className} text-red-500`} />;
  }

  // Spreadsheet files
  if (
    fileType.includes('sheet') ||
    fileType.includes('excel') ||
    fileType.includes('csv') ||
    fileType.includes('xls') ||
    fileType.includes('xlsx')
  ) {
    return <FileSpreadsheet className={`${className} text-green-500`} />;
  }

  // Word documents
  if (fileType.includes('word') || fileType.includes('doc') || fileType.includes('docx')) {
    return <FileText className={`${className} text-blue-500`} />;
  }

  // Images
  if (fileType.startsWith('image/')) {
    return <ImageIcon className={`${className} text-purple-500`} />;
  }

  // MP4 and video files
  if (fileType === 'video/mp4' || fileName.endsWith('.mp4')) {
    return <VideoIcon className={`${className} text-orange-500`} />;
  }

  // Text files
  if (fileType === 'text/plain' || fileType.includes('txt') || fileName.endsWith('.txt')) {
    return <FileText className={`${className} text-gray-600`} />;
  }

  // Default fallback
  return <FileIcon className={`${className} text-gray-500`} />;
}

// Export a function version for backward compatibility
export function getFileIcon(input: File | string, className?: string) {
  if (typeof input === 'string') {
    return <AttachmentIcon type={input} className={className} />;
  } else {
    return <AttachmentIcon file={input} className={className} />;
  }
}
