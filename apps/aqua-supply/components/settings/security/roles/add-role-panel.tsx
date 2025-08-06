import { useState, useEffect } from 'react';
import { SidePanel } from '@/components/ui/side-panel';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { MultiSelect } from '@/components/ui/multi-select';
import { Label } from '@/components/ui/label';
import { UserCheck } from 'lucide-react';
import { Role } from '@/hooks/data-fetching/useRoles';
import { useInfinitePolicies } from '@/hooks/data-fetching/usePolicies';
import { useInfiniteGroups } from '@/hooks/data-fetching/useGroups';
import { useInfiniteUsers } from '@/hooks/data-fetching/useUsers';

interface AddRolePanelProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: {
    name: string;
    description: string;
    users: string[];
    policies: string[];
    groups: string[];
  }) => void;
  roleToEdit?: Role | null;
}

export function AddRolePanel({ isOpen, onClose, onSubmit, roleToEdit }: AddRolePanelProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [selectedPolicies, setSelectedPolicies] = useState<string[]>([]);
  const [selectedGroups, setSelectedGroups] = useState<string[]>([]);
  const infiniteGroups = useInfiniteGroups();
  const infiniteUsers = useInfiniteUsers();
  const infinitePolicies = useInfinitePolicies();

  useEffect(() => {
    if (roleToEdit) {
      setName(roleToEdit.name);
      setDescription(roleToEdit.description);
      setSelectedUsers(roleToEdit.users.map(u => u.id));
      setSelectedPolicies(roleToEdit.policies.map((p: { id: string; name: string }) => p.id)); // policies are now objects with id and name
      setSelectedGroups(roleToEdit.groups.map(g => g.id));
    } else {
      setName('');
      setDescription('');
      setSelectedUsers([]);
      setSelectedPolicies([]);
      setSelectedGroups([]);
    }
  }, [roleToEdit]);

  const handleSubmit = () => {
    if (!name || !description) {
      return;
    }

    onSubmit({
      name,
      description,
      users: selectedUsers,
      policies: selectedPolicies,
      groups: selectedGroups,
    });

    // Reset form
    setName('');
    setDescription('');
    setSelectedUsers([]);
    setSelectedPolicies([]);
    setSelectedGroups([]);
  };

  // Build selected values for users, policies, and groups
  const selectedUserValues =
    roleToEdit && Array.isArray(roleToEdit.users)
      ? roleToEdit.users.map(u => ({
          label: u.name,
          value: u.id,
          imageUrl: u.avatar || undefined,
        }))
      : [];
  const selectedPolicyValues =
    roleToEdit && Array.isArray(roleToEdit.policies)
      ? roleToEdit.policies.map(p => ({
          label: p.name,
          value: p.id,
        }))
      : [];
  const selectedGroupValues =
    roleToEdit && Array.isArray(roleToEdit.groups)
      ? roleToEdit.groups.map(g => ({
          label: g.name,
          value: g.id,
        }))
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
              <UserCheck className="w-5 h-5 text-text" />
              <h2 className="text-md text-text font-semibold">
                {roleToEdit ? 'Edit Role' : 'Role'}
              </h2>
            </div>
            <p className="text-sm text-muted-foreground">
              Define roles and assign users to manage access
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none data-[state=open]:bg-accent data-[state=open]:text-muted-foreground"
          ></button>
        </div>
      }
      footerContent={
        <div className="border-border py-3 px-2 flex justify-end gap-3 bg-background-first">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={!name || !description}>
            {roleToEdit ? 'Save Changes' : 'Save'}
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
                  placeholder="Enter role name"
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
                  placeholder="Enter role description"
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                />
              </div>

              <div>
                <Label>Users</Label>
                <MultiSelect
                  placeholder="Select users"
                  infiniteData={infiniteUsers}
                  value={selectedUsers}
                  onValueChange={setSelectedUsers}
                  showAvatars={true}
                  selectedValues={selectedUserValues}
                  hideClearAllIcon={true}
                />
              </div>

              <div>
                <Label>Policies</Label>
                <MultiSelect
                  placeholder="Select policies"
                  infiniteData={infinitePolicies}
                  value={selectedPolicies}
                  onValueChange={setSelectedPolicies}
                  selectedValues={selectedPolicyValues}
                  hideClearAllIcon={true}
                />
              </div>

              <div>
                <Label>Groups</Label>
                <MultiSelect
                  placeholder="Select groups"
                  infiniteData={infiniteGroups}
                  value={selectedGroups}
                  onValueChange={setSelectedGroups}
                  selectedValues={selectedGroupValues}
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
