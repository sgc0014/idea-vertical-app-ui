import { SidePanel } from '@/components/ui/side-panel';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { useEffect, useState, useMemo } from 'react';
import { UserPlus } from 'lucide-react';
import { MultiSelect } from '@/components/ui/multi-select';
import { useAccount } from '@/contexts/account-context';
import { useRoles } from '@/hooks/data-fetching/useRoles';
import { useInfiniteGroups } from '@/hooks/data-fetching/useGroups';

interface AddUserPanelProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (userData: {
    email: string;
    first_name: string;
    last_name: string;
    groups: string[];
    roles: string[];
  }) => void;
  isLoading?: boolean;
}

interface FormData {
  email: string;
  firstName: string;
  lastName: string;
  roles: { id: string; name: string }[];
  groups: { id: string; name: string }[];
}

export function AddUserPanel({ isOpen, onClose, onSubmit, isLoading }: AddUserPanelProps) {
  const { selectedUser, setSelectedUser } = useAccount();
  const { data: rolesData } = useRoles();
  const infiniteGroups = useInfiniteGroups();
  const [formData, setFormData] = useState<FormData>({
    email: '',
    firstName: '',
    lastName: '',
    roles: [],
    groups: [],
  });

  useEffect(() => {
    if (selectedUser) {
      const [firstName, ...lastNameParts] = selectedUser.full_name.split(' ');
      const newFormData = {
        email: selectedUser.email,
        firstName: firstName,
        lastName: lastNameParts.join(' '),
        roles: selectedUser.roles || [],
        groups: selectedUser.groups || [],
      };
      setFormData(newFormData);
    } else {
      setFormData({
        email: '',
        firstName: '',
        lastName: '',
        roles: [],
        groups: [],
      } as FormData);
    }
  }, [selectedUser, rolesData?.data]);

  // Create options from the fetched roles and groups
  const availableRoles = useMemo(() => {
    const roles = rolesData?.data || [];
    return roles.map(role => ({ value: role.id, label: role.name }));
  }, [rolesData]);

  // Build selected values for roles and groups
  const selectedRoleValues = formData.roles.map(r => ({ label: r.name, value: r.id }));
  const selectedGroupValues = formData.groups.map(g => ({ label: g.name, value: g.id }));

  const handleSubmit = async () => {
    try {
      await onSubmit({
        email: formData.email,
        first_name: formData.firstName,
        last_name: formData.lastName,
        roles: formData.roles.map(r => r.id),
        groups: formData.groups.map(g => g.id),
      });
      setFormData({
        email: '',
        firstName: '',
        lastName: '',
        roles: [],
        groups: [],
      });
      setSelectedUser(null);
      onClose();
    } catch (error) {
      console.error('Failed to add user:', error);
    }
  };

  const handleClose = () => {
    setSelectedUser(null);
    onClose();
  };

  return (
    <SidePanel
      isOpen={isOpen}
      onClose={handleClose}
      position="right"
      width="537px"
      hideCloseButton={false}
      showBackdrop={true}
      roundedBorders={false}
      className="bg-background-first dark:bg-background-first h-screen -mt-0.5"
      headerContent={
        <div className="flex items-center justify-between pr-4">
          <div className="flex items-center gap-2">
            <UserPlus className="h-5 w-5 text-text" />
            <h2 className="text-md text-text font-semibold">
              {selectedUser ? 'Edit User' : 'Add User'}
            </h2>
          </div>
          <button
            onClick={handleClose}
            className="text-muted-foreground hover:text-foreground rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none data-[state=open]:bg-accent data-[state=open]:text-muted-foreground"
          >
            <span className="sr-only">Close</span>
          </button>
        </div>
      }
      footerContent={
        <div className="border-border py-3 px-2 flex justify-end gap-3 bg-background-first">
          <Button variant="outline" onClick={handleClose}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={!formData.email || !formData.firstName || !formData.lastName || isLoading}
            isLoading={isLoading}
          >
            {selectedUser ? 'Save Changes' : 'Save'}
          </Button>
        </div>
      }
    >
      <div className="flex flex-col h-[calc(100vh-150px)]">
        <div className="flex-1 overflow-y-auto">
          <div className="p-6">
            <div className="space-y-6">
              <div>
                <h3 className="text-sm font-medium mb-4 text-text">User details</h3>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="email">
                      Email ID <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="email"
                      type="email"
                      value={formData.email}
                      onChange={e => setFormData(prev => ({ ...prev, email: e.target.value }))}
                      placeholder="Email"
                    />
                  </div>
                  <div>
                    <Label htmlFor="firstName">
                      First Name <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="firstName"
                      value={formData.firstName}
                      onChange={e => setFormData(prev => ({ ...prev, firstName: e.target.value }))}
                      placeholder="First Name"
                    />
                  </div>
                  <div>
                    <Label htmlFor="lastName">
                      Last Name <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="lastName"
                      value={formData.lastName}
                      onChange={e => setFormData(prev => ({ ...prev, lastName: e.target.value }))}
                      placeholder="Last Name"
                    />
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-medium mb-4 text-text">Assign Permissions</h3>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="roles">Roles</Label>
                    <MultiSelect
                      options={availableRoles}
                      value={formData.roles.map(r => r.id)}
                      onValueChange={ids => {
                        setFormData(prev => ({
                          ...prev,
                          roles: availableRoles
                            .filter(opt => ids.includes(opt.value))
                            .map(opt => ({ id: opt.value, name: opt.label })),
                        }));
                      }}
                      selectedValues={selectedRoleValues}
                      hideClearAllIcon={true}
                    />
                  </div>
                  <div>
                    <Label htmlFor="groups">Groups</Label>
                    <MultiSelect
                      infiniteData={infiniteGroups}
                      value={formData.groups.map(g => g.id)}
                      onValueChange={ids => {
                        setFormData(prev => ({
                          ...prev,
                          groups: ids.map(id => {
                            const found = prev.groups.find(g => g.id === id);
                            return found || { id, name: '' };
                          }),
                        }));
                      }}
                      selectedValues={selectedGroupValues}
                      hideClearAllIcon={true}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </SidePanel>
  );
}
