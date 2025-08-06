import React from 'react';
import { AvatarUpload } from '../AvatarUpload';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useStore } from '@/contexts/agent-context';
import { useShallow } from 'zustand/react/shallow';

export const GeneralMCPForm = () => {
  const [name, description, setName, setDescription] = useStore(
    useShallow(state => [state.name, state.description, state.setName, state.setDescription])
  );
  return (
    <div className="space-y-4 mt-2">
      <div className="space-y-2">
        <Label>Icon</Label>
        <AvatarUpload className="w-10 h-10" />
      </div>

      <div className="space-y-2">
        <Label>
          Name <span className="text-red-500">*</span>
        </Label>
        <Input
          className="bg-background-second"
          placeholder="Type agent name"
          value={name}
          onChange={e => setName(e.target.value)}
        />
      </div>

      <div className="space-y-2">
        <Label>Description</Label>
        <Textarea
          placeholder="Brief describe what this tool can do..."
          className="min-h-[100px]"
          value={description}
          onChange={e => setDescription(e.target.value)}
        />
      </div>
    </div>
  );
};
