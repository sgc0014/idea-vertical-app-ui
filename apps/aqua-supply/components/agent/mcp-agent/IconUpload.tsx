import { useRef, useState } from 'react';
import { Pencil, Upload, Wrench } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

export function IconUpload({
  className,
  handleChange,
  value,
}: {
  className?: string;
  handleChange: (value: string) => void;
  value: string;
}) {
  const [isDragging, setIsDragging] = useState(false);
  const [open, setOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (file: File) => {
    if (!file.type.startsWith('image/')) {
      alert('Please upload an image file');
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      alert('File size must be less than 2MB');
      return;
    }

    const reader = new FileReader();
    reader.onload = e => {
      const base64String = (e.target?.result as string) || '';

      handleChange(base64String);
      setOpen(false); // Close popover after successful upload
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFileSelect(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleBrowseClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        asChild
        //   disabled={agentState?.is_ideaboxai_template_agent}
      >
        <div
          className={cn(
            'group relative w-16 h-16 rounded-full border flex items-center justify-center bg-background-second cursor-pointer hover:bg-gray-300 transition-colors',
            className
          )}
        >
          {value ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              className="w-full h-full object-cover rounded-full"
              src={value}
              alt="Agent avatar"
            />
          ) : (
            <Wrench />
          )}

          <div className="absolute inset-0 flex items-center justify-center bg-black/40 rounded-full opacity-0 group-hover:opacity-100 transition-opacity">
            <Pencil className="w-5 h-5 text-white" />
          </div>
        </div>
      </PopoverTrigger>
      <PopoverContent side="right" align="start" sideOffset={12} className="w-80">
        <div className="space-y-4">
          <div className="flex flex-col gap-2">
            <h4 className="font-medium">Upload</h4>
            <input
              type="file"
              ref={fileInputRef}
              className="hidden"
              accept="image/*"
              onChange={e => {
                const file = e.target.files?.[0];
                if (file) handleFileSelect(file);
              }}
            />
            <div
              className={`border-2 border-dashed rounded-lg p-4 transition-colors cursor-pointer ${
                isDragging ? 'bg-gray-100 border-primary' : 'hover:bg-gray-50'
              }`}
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onClick={handleBrowseClick}
            >
              <div className="flex flex-col items-center gap-2 text-center">
                <Upload className="w-6 h-6" />
                <div>
                  <p>
                    Drop files here or <span className="text-primary">browse files</span>
                  </p>
                  <p className="text-sm text-gray-500">Image file only. Max 2 MB</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
