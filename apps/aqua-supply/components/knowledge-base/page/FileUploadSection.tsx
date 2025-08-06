import { Tooltip } from '@/components/ui/tooltip';
import {
  useCreateKnowledgeBaseResource,
  useGetKnowledgeBase,
} from '@/hooks/data-fetching/useKnowledgebase';
import { useGetPresignedUrl, useUploadToS3 } from '@/hooks/data-fetching/useS3Upload';
import { toast } from '@/hooks/use-toast';
import { getFileExtension } from '@/lib/file-utils';
import { cn } from '@/lib/utils';

import { Upload } from 'lucide-react';
import { useRouter } from 'next/router';
import React, { useRef, useState } from 'react';
import { DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';

export interface UploadedFile {
  id: string;
  name: string;
  size: string;
  type: string;
  status: 'uploading' | 'completed' | 'error';
  progress?: number;
  error?: string;
}

interface FileUploadSectionProps {
  onFileProcessing: (fileId: string) => void;
  onUploadComplete?: () => void;
}

export const FileUploadSection: React.FC<FileUploadSectionProps> = ({
  onFileProcessing,
  onUploadComplete,
}) => {
  const [isDragging, setIsDragging] = React.useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const router = useRouter();

  const knowledgebaseId = router.query.knowledge_base as string;
  const isCreateKnowledgebase = knowledgebaseId === 'new';

  const { mutateAsync: getPresignedUrl } = useGetPresignedUrl();
  const { mutateAsync: uploadToS3 } = useUploadToS3();
  const { mutateAsync: createResource } = useCreateKnowledgeBaseResource(knowledgebaseId);

  const { data: knowledgebaseData } = useGetKnowledgeBase(knowledgebaseId);

  const knowledgebase = knowledgebaseData?.data;

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    handleFileSelect(e.dataTransfer.files);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const [uploadProgress, setUploadProgress] = useState<{
    [key: string]: { presigned: boolean; uploaded: boolean; metadata: boolean };
  }>({});

  const calculateOverallProgress = () => {
    if (Object.keys(uploadProgress).length === 0) return 0;
    const totalSteps = Object.keys(uploadProgress).length * 3; // 3 steps per file
    const completedSteps = Object.values(uploadProgress).reduce((acc, curr) => {
      return acc + (curr.presigned ? 1 : 0) + (curr.uploaded ? 1 : 0) + (curr.metadata ? 1 : 0);
    }, 0);
    return Math.round((completedSteps / totalSteps) * 100);
  };

  const handleFileSelect = async (files: FileList) => {
    const selectedFiles = Array.from(files);
    const validTypes = [
      'text/csv',
      'application/pdf',
      'image/png',
      'image/jpeg',
      'image/tiff',
      'image/bmp',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      'text/html',
      'text/asciidoc',
    ];

    const validFiles = selectedFiles.filter(file => {
      if (!validTypes.includes(file.type)) {
        toast({
          title: 'Invalid file type',
          description:
            'Please upload only CSV, PDF, PNG, JPEG, DOCX, XLSX, HTML, PPTX, ADOC, TIFF, BMP files',
          variant: 'destructive',
        });
        return false;
      }
      return true;
    });

    if (validFiles.length === 0 || !knowledgebase?.s3_folder_name) return;

    const newFiles = validFiles.map(file => ({
      id: Math.random().toString(36).substring(7),
      name: file.name,
      size: `${(file.size / (1024 * 1024)).toFixed(2)} MB`,
      type: file.type,
      status: 'uploading' as const,
      progress: 0,
    }));

    // Initialize progress tracking for new files
    const newProgress = { ...uploadProgress };
    newFiles.forEach(file => {
      newProgress[file.id] = { presigned: false, uploaded: false, metadata: false };
    });
    setUploadProgress(newProgress);

    try {
      const presignedUrlResponse = await getPresignedUrl({
        s3_folder_name: knowledgebase.s3_folder_name,
        files: validFiles.map(file => ({
          content_type: file.type,
          file_name: file.name,
        })),
      });

      if (!presignedUrlResponse.data) throw new Error('Failed to get presigned URLs');

      // Update progress after getting presigned URLs
      const updatedProgress = { ...newProgress };
      newFiles.forEach(file => {
        updatedProgress[file.id].presigned = true;
      });
      setUploadProgress(updatedProgress);
      try {
        await Promise.all(
          validFiles.map(async (file, index) => {
            const presignedUrl = presignedUrlResponse.data[index].presigned_url;
            const fileId = newFiles[index].id;

            await uploadToS3({
              presignedUrl,
              file,
            });

            // Update progress after S3 upload
            setUploadProgress(prev => ({
              ...prev,
              [fileId]: { ...prev[fileId], uploaded: true },
            }));

            const resourceResponse = await createResource({
              resource_type: 'file_system',
              kb_id: knowledgebaseId,
              assets: [
                {
                  file_name: file.name,
                  extension: getFileExtension(file.type),
                },
              ],
            });
            // Start polling for this file's status
            if (resourceResponse?.data?.resources?.[0]?.id) {
              onFileProcessing(resourceResponse.data.resources[0].id);
            }
          })
        );

        setUploadProgress(prev => {
          const updatedProgress = { ...prev };
          Object.keys(updatedProgress).forEach(key => {
            updatedProgress[key] = { presigned: true, uploaded: true, metadata: true };
          });
          return updatedProgress;
        });

        toast({
          title: 'Upload successful',
        });
        if (onUploadComplete) onUploadComplete();
      } catch (error) {
        console.log('error', error);

        toast({
          title: 'Upload failed',

          variant: 'destructive',
        });
      }
    } catch (error) {
      console.log('error', error);
      toast({
        title: 'Upload failed',
        description: 'Failed to initiate file upload',
        variant: 'destructive',
      });
    } finally {
      setTimeout(() => {
        setUploadProgress({});
      }, 2000);
    }
  };

  return (
    <Tooltip
      message={<p>Save basic info before uploading resources</p>}
      render={isCreateKnowledgebase}
    >
      <div className={cn('space-y-4')}>
        <DialogHeader className="mb-2 text-left">
          <DialogTitle>Upload From Device</DialogTitle>
          <DialogDescription>
            Choose files from your local device to add to the knowledge base.
          </DialogDescription>
        </DialogHeader>
        <input
          type="file"
          ref={fileInputRef}
          className="hidden"
          multiple
          accept=".csv,.pdf,.png,.jpg,.jpeg,.docx,.xlsx,.html,.pptx,.adoc,.tiff,.bmp,.txt"
          onChange={e => {
            if (e.target.files) {
              handleFileSelect(e.target.files);
            }
          }}
          disabled={isCreateKnowledgebase}
        />
        <div
          className={cn(
            'w-full min-h-[110px] border !bg-background-second rounded-xl border-dashed border-gray-300 cursor-pointer transition-colors px-6 flex flex-col items-center justify-center text-center',
            isDragging ? 'border-primary bg-primary/5' : 'bg-gray-100 hover:bg-gray-200',
            isCreateKnowledgebase && 'cursor-not-allowed'
          )}
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onClick={() => fileInputRef.current?.click()}
        >
          {Object.keys(uploadProgress).length > 0 ? (
            <div className="h-full w-full flex items-center justify-center">
              <div className="w-full space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-text">
                    Uploading files... {calculateOverallProgress()}% complete
                  </span>
                </div>
                <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-primary transition-all duration-300"
                    style={{ width: `${calculateOverallProgress()}%` }}
                  />
                </div>
              </div>
            </div>
          ) : (
            <>
              <Upload className="h-7 w-7 text-gray-500 mb-2" />
              <span className="text-base text-text text-sm">
                Drop files here or{' '}
                <span
                  className="text-primary underline cursor-pointer"
                  onClick={e => {
                    e.stopPropagation();
                    fileInputRef.current?.click();
                  }}
                >
                  browse files
                </span>
              </span>
              <div className="text-xs text-gray-500 mt-2 text-center">
                Supports CSV, PDF, PNG, JPG, .docx, .txt (Max 5 mb per file)
              </div>
            </>
          )}
        </div>
      </div>
    </Tooltip>
  );
};
