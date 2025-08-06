import { useState, useEffect } from 'react';
import { SidePanel } from '@/components/ui/side-panel';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { MultiSelect } from '@/components/ui/multi-select';
import { Label } from '@/components/ui/label';
import { Users } from 'lucide-react';
import { Group } from '@/hooks/data-fetching/useGroups';

interface AddGroupPanelProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: { name: string; description: string; users: string[]; roles: string[] }) => void;
  groupToEdit?: Group | null;
  availableUsers: {
    id: string;
    name: string;
    avatar?: string;
  }[];
  availableRoles?: { id: string; name: string }[];
}

export function AddGroupPanel({
  isOpen,
  onClose,
  onSubmit,
  groupToEdit,
  availableUsers,
  availableRoles,
}: AddGroupPanelProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [selectedRoles, setSelectedRoles] = useState<string[]>([]);

  useEffect(() => {
    if (groupToEdit) {
      setName(groupToEdit.name);
      setDescription(groupToEdit.description);
      setSelectedUsers(Array.isArray(groupToEdit.users) ? groupToEdit.users.map(u => u.id) : []);
      setSelectedRoles(groupToEdit.roles.map(r => r.id));
    } else {
      setName('');
      setDescription('');
      setSelectedUsers([]);
      setSelectedRoles([]);
    }
  }, [groupToEdit]);

  const handleSubmit = () => {
    if (!name || !description) {
      return;
    }
    onSubmit({
      name,
      description,
      users: selectedUsers,
      roles: selectedRoles,
    });
    // Reset form
    setName('');
    setDescription('');
    setSelectedUsers([]);
    setSelectedRoles([]);
  };

  // Build selected values for users and roles
  const selectedUserValues =
    groupToEdit && Array.isArray(groupToEdit.users)
      ? groupToEdit.users.map(u => ({ label: u.name, value: u.id, imageUrl: u.profile_image_url }))
      : [];
  const selectedRoleValues =
    groupToEdit && Array.isArray(groupToEdit.roles)
      ? groupToEdit.roles.map(r => ({ label: r.name, value: r.id }))
      : [];

  return (
    <SidePanel
      isOpen={isOpen}
      onClose={onClose}
      position="right"
      width="537px"
      hideCloseButton={false}
      showBackdrop={true}
      roundedBorders={false}
      className="bg-background-first dark:bg-background-first h-screen -mt-0.5"
      headerContent={
        <div className="flex items-center justify-between pr-4">
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5 text-text" />
              <h2 className="text-md text-text font-semibold">
                {groupToEdit ? 'Edit Group' : 'Group'}
              </h2>
            </div>
            <p className="text-sm text-muted-foreground">
              Create and manage groups for your organization
            </p>
          </div>
        </div>
      }
      footerContent={
        <div className="border-border py-3 px-2 flex justify-end gap-3 bg-background-first">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={!name || !description}>
            {groupToEdit ? 'Save Changes' : 'Save'}
          </Button>
        </div>
      }
    >
      <div className="flex flex-col h-[calc(100vh-9.5rem)]">
        <div className="flex-1 overflow-y-auto">
          <div className="p-6 space-y-6">
            <div className="space-y-4">
              <div>
                <Label htmlFor="name">
                  Name <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="name"
                  placeholder="Enter group name"
                  value={name}
                  onChange={e => setName(e.target.value)}
                />
              </div>

              <div>
                <Label htmlFor="description">
                  Description <span className="text-red-500">*</span>
                </Label>
                <Textarea
                  id="description"
                  placeholder="Enter group description"
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                />
              </div>

              <div>
                <Label>Users</Label>
                <MultiSelect
                  placeholder="Select users"
                  options={availableUsers.map(u => ({
                    label: u.name,
                    value: u.id,
                    imageUrl: u.avatar,
                  }))}
                  value={selectedUsers}
                  onValueChange={setSelectedUsers}
                  showAvatars
                  selectedValues={selectedUserValues}
                  hideClearAllIcon={true}
                />
              </div>

              <div>
                <Label>Roles</Label>
                <MultiSelect
                  placeholder="Select roles"
                  options={(availableRoles || []).map(r => ({ label: r.name, value: r.id }))}
                  value={selectedRoles}
                  onValueChange={setSelectedRoles}
                  selectedValues={selectedRoleValues}
                  hideClearAllIcon={true}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </SidePanel>
  );
}
