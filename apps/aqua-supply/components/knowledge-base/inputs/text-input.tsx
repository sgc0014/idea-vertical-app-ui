import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { EditorRef, MarkdownEditor } from '@/components/ui/markdown-editor';
import {
  useCreateKnowledgeBaseResource,
  useGetKnowledgeBase,
} from '@/hooks/data-fetching/useKnowledgebase';
import { useGetPresignedUrl, useUploadToS3 } from '@/hooks/data-fetching/useS3Upload';
import { toast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { FileText } from 'lucide-react';
import { Inter } from 'next/font/google';
import { useRouter } from 'next/router';
import { useEffect, useRef, useState } from 'react';

const inter = Inter({ subsets: ['latin'] });

interface TextInputProps {
  open: boolean;
  onClose: () => void;
}

export function TextInput({ open, onClose }: TextInputProps) {
  const [name, setName] = useState<string>('');

  const editorRef = useRef<EditorRef>(null);
  const router = useRouter();
  const knowledgebaseId = router.query.knowledge_base as string;

  const { data: knowledgebaseData } = useGetKnowledgeBase(knowledgebaseId);

  const [isUploading, setIsUploading] = useState<boolean>(false);

  const knowledgebase = knowledgebaseData?.data;

  useEffect(() => {
    if (!open) {
      setName('');

      if (editorRef.current) {
        editorRef.current.setContent('');
      }
    }
  }, [open]);

  const { mutateAsync: getPresignedUrl } = useGetPresignedUrl();
  const { mutateAsync: uploadToS3 } = useUploadToS3();
  const { mutateAsync: createKnowledgeBaseResource } =
    useCreateKnowledgeBaseResource(knowledgebaseId);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setIsUploading(true);
    const selectedFiles = Array.from(e.target.files || []);
    if (!knowledgebase?.s3_folder_name) return;

    const validTypes = ['text/plain', 'text/markdown'];
    const validFiles = selectedFiles.filter(file => {
      if (!validTypes.includes(file.type)) {
        toast({
          title: 'Invalid file type',
          description: 'Please upload only TXT or MD files',
          variant: 'destructive',
        });
        return false;
      }

      return true;
    });

    if (validFiles.length === 0) return;

    try {
      const presignedUrlResponse = await getPresignedUrl({
        s3_folder_name: knowledgebase.s3_folder_name,
        files: validFiles.map(file => ({
          content_type: file.type,
          file_name: file.name,
        })),
      });

      if (!presignedUrlResponse.data) throw new Error('Failed to get presigned URLs');
      try {
        Promise.all(
          validFiles.map(async (file, index) => {
            const presignedUrl = presignedUrlResponse.data[index].presigned_url;

            await uploadToS3({
              presignedUrl,
              file,
            });

            await createKnowledgeBaseResource({
              resource_type: 'markdown_text',
              kb_id: knowledgebaseId,
              assets: [
                {
                  file_name: file.name,
                  extension: `.${file.type.split('/')[1].replace('+xml', '')}`,
                },
              ],
            });
          })
        );

        toast({
          title: 'Files uploaded successfully',
        });
      } catch (error) {
        console.error('Error uploading file:', error);
        toast({
          title: 'Upload failed',
          description: `Failed to upload`,
          variant: 'destructive',
        });
      } finally {
        setIsUploading(false);
        onClose();
      }
    } catch (error) {
      console.error('Error uploading files:', error);
      toast({
        title: 'Upload failed',
        description: 'Failed to initiate file upload',
        variant: 'destructive',
      });
    } finally {
      setIsUploading(false);
      onClose();
    }
  };

  const handleSave = async () => {
    setIsUploading(true);
    try {
      const editorContent = editorRef.current?.getContent();
      if (!editorContent || !name) return;

      const fileName = `${name}.md`;
      const file = new File([editorContent], fileName, { type: 'text/markdown' });

      if (!knowledgebase?.s3_folder_name) return;

      const presignedUrlResponse = await getPresignedUrl({
        s3_folder_name: knowledgebase?.s3_folder_name,
        files: [{ content_type: 'text/markdown', file_name: fileName }],
      });

      const presignedUrl = presignedUrlResponse.data[0].presigned_url;
      await uploadToS3({ presignedUrl, file });

      await createKnowledgeBaseResource({
        resource_type: 'markdown_text',
        kb_id: knowledgebaseId,
        assets: [{ file_name: fileName, extension: '.md' }],
      });
    } catch (error) {
      toast({
        title: 'Error saving markdown',
        variant: 'destructive',
      });
      console.error('Error saving markdown:', error);
    } finally {
      setIsUploading(false);
      onClose();
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent size="md" className={cn(' flex flex-col ', inter.className)}>
        <DialogHeader className="space-y-3">
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            <DialogTitle className="text-text">Add Markdown/Text</DialogTitle>
          </div>
          <p className="text-sm text-gray-500">You can paste your markdown or plain text below</p>
        </DialogHeader>

        <div className="flex-1 space-y-4 mt-2 overflow-y-auto">
          <div className="space-y-2">
            <Label htmlFor="name" className="text-sm font-medium">
              Name<span className="text-error">*</span>
            </Label>
            <Input
              id="name"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Name"
              className="max-w-full bg-transparent"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="message" className="text-sm font-medium">
              Your message
            </Label>
            <div className="min-h-[200px]">
              {open && (
                <MarkdownEditor
                  ref={editorRef}
                  initialValue=""
                  height={200}
                  placeholder="Type or paste your markdown or plain text here..."
                />
              )}
            </div>
          </div>

          <div className="text-sm text-gray-500">
            Upload instead?{' '}
            <label className="text-primary cursor-pointer underline hover:underline">
              Select file .txt, .md
              <input
                type="file"
                accept=".txt,.md"
                multiple
                className="hidden"
                onChange={handleFileUpload}
              />
            </label>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button className="bg-transparent hover:bg-gray-100 text-text" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={!name || isUploading} isLoading={isUploading}>
            Save
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
