import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { Link, Play, Plus, Trash2 } from 'lucide-react';
import { Inter } from 'next/font/google';
import { useEffect, useState } from 'react';

const inter = Inter({ subsets: ['latin'] });

interface LinkInputProps {
  open: boolean;
  onClose: () => void;
  variant?: 'link' | 'youtube';
}

export function LinkInput({ open, onClose, variant = 'link' }: LinkInputProps) {
  const [links, setLinks] = useState<string[]>([]);
  const [showUrlInput, setShowUrlInput] = useState<boolean>(false);
  const [newLink, setNewLink] = useState<string>('');

  useEffect(() => {
    if (!open) {
      setLinks([]);
      setNewLink('');
    }
  }, [open]);

  const config = {
    link: {
      title: 'Add Link',
      description: 'Add knowledge from a URL to crawl the content',
      icon: Link,
    },
    youtube: {
      title: 'Add Youtube',
      description: 'Add Youtube Transcript to Knowledge',
      icon: Play,
    },
  };

  const { title, description, icon: Icon } = config[variant];

  const handleAddLink = () => {
    if (newLink) {
      setLinks([...links, newLink]);
      setNewLink('');
      setShowUrlInput(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent
        className={cn(
          'sm:max-w-[680px] flex flex-col rounded-[12px] p-4 border',
          inter.className,
          'max-h-[90vh]'
        )}
      >
        <DialogHeader className="space-y-3 flex-shrink-0">
          <div className="flex items-center gap-2">
            <Icon className="h-4 w-4" />
            <DialogTitle className="text-text">{title}</DialogTitle>
          </div>
          <p className="text-sm text-gray-500 mb-1">{description}</p>
        </DialogHeader>

        <div className="flex-1 space-y-4 mt-2 min-h-0">
          <Button
            variant="outline"
            className="h-10 px-4 py-2 text-sm bg-gray-100 hover:bg-gray-200 text-text rounded-md inline-flex items-center gap-2.5"
            onClick={() => setShowUrlInput(true)}
            disabled={links.length >= 10}
          >
            <Plus className="h-4 w-4" />
            Add URL
          </Button>

          {showUrlInput && (
            <div className="border border-gray-200 rounded-md p-4">
              <Label className="block text-sm text-gray-700 mb-2">URLs</Label>
              <Input
                type="text"
                placeholder="Type or paste a URL..."
                value={newLink}
                onChange={e => setNewLink(e.target.value)}
                className="w-full border border-gray-200 rounded-md p-2 text-sm"
              />
              <div className="flex justify-end gap-2 mt-4">
                <Button
                  className="bg-transparent hover:bg-gray-100 text-text text-sm"
                  onClick={() => setShowUrlInput(false)}
                >
                  Cancel
                </Button>
                <Button onClick={handleAddLink} disabled={!newLink}>
                  Save
                </Button>
              </div>
            </div>
          )}

          <div
            className={`space-y-2 overflow-y-auto ${
              showUrlInput ? 'max-h-[140px]' : 'max-h-[325px]'
            }`}
          >
            <div className="text-sm text-text font-medium">Links ({links.length}/10)</div>
            <div>
              {links.length === 0 ? (
                <div className="text-sm text-gray-400">No links added</div>
              ) : (
                <div className="space-y-1">
                  {links.map((link, index) => (
                    <div
                      key={index}
                      className="group flex items-center justify-between h-10 bg-background border border-border rounded-md px-2 pr-6 gap-3 w-full hover:bg-gray-100"
                    >
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        <div className="h-6 w-6 rounded-full bg-gray-100 flex items-center justify-center">
                          <Icon className="h-4 w-4 text-primary flex-shrink-0" />
                        </div>
                        <span className="text-sm text-text truncate">{link}</span>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="w-6 h-6 hover:bg-transparent flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity hover:text-error"
                        onClick={() => {
                          setLinks(links.filter((_, i) => i !== index));
                        }}
                      >
                        <Trash2 className="" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2 mt-4 pt-4 flex-shrink-0">
          <Button className="bg-transparent hover:bg-gray-100 text-text" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={onClose}>Save</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
