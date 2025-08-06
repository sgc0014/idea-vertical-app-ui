import { useState, useEffect } from 'react';
import { SidePanel } from '@/components/ui/side-panel';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { AVAILABLE_ACTIONS } from '@/hooks/data-fetching/usePolicies';
import { MultiSelect } from '@/components/ui/multi-select';
import { Label } from '@/components/ui/label';
import { Pencil } from 'lucide-react';
import { useResources } from '@/hooks/data-fetching/useResources';
import { useInfiniteRoles } from '@/hooks/data-fetching/useRoles';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select/select';

interface AddPolicyPanelProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: {
    name: string;
    description: string;
    resource_entity: { id: string; name: string };
    actions: string[];
    roles: Array<{ id: string; name: string }>;
  }) => void;
  policyToEdit?: {
    id: string;
    name: string;
    description: string;
    resource_entity: { id: string; name: string };
    entity_type: 'agent' | 'workflow' | 'dashboard' | 'knowledge_base';
    actions: string[];
    roles: Array<{ id: string; name: string }>;
  } | null;
}

export function AddPolicyPanel({ isOpen, onClose, onSubmit, policyToEdit }: AddPolicyPanelProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedEntity, setSelectedEntity] = useState<{ id: string; name: string } | null>(null);
  const [selectedActions, setSelectedActions] = useState<string[]>([]);
  const [selectedRoles, setSelectedRoles] = useState<Array<{ id: string; name: string }>>([]);
  const { data: resourcesData } = useResources();
  const infiniteRoles = useInfiniteRoles();

  useEffect(() => {
    if (policyToEdit) {
      setName(policyToEdit.name);
      setDescription(policyToEdit.description);
      setSelectedEntity(policyToEdit.resource_entity);
      setSelectedActions(policyToEdit.actions);
      setSelectedRoles(policyToEdit.roles);
    } else {
      setName('');
      setDescription('');
      setSelectedEntity(null);
      setSelectedActions([]);
      setSelectedRoles([]);
    }
  }, [policyToEdit]);

  const handleSubmit = () => {
    if (!name || !description || !selectedEntity || selectedActions.length === 0) {
      return;
    }

    onSubmit({
      name,
      description,
      resource_entity: selectedEntity,
      actions: selectedActions,
      roles: selectedRoles,
    });

    // Reset form
    setName('');
    setDescription('');
    setSelectedEntity(null);
    setSelectedActions([]);
    setSelectedRoles([]);
  };

  const actionOptions = AVAILABLE_ACTIONS.map(action => ({
    label: action,
    value: action,
  }));

  const resources = resourcesData?.data?.resources || [];

  // Build selected values for roles
  const selectedRoleValues = selectedRoles.map(r => ({ label: r.name, value: r.id }));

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
              <Pencil className="w-5 h-5 text-text" />
              <h2 className="text-md text-text font-semibold">
                {policyToEdit ? 'Edit Policy' : 'Policy'}
              </h2>
            </div>
            <p className="text-sm text-muted-foreground">
              Define access control policies for your resources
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
          <Button
            onClick={handleSubmit}
            disabled={!name || !description || !selectedEntity || selectedActions.length === 0}
          >
            {policyToEdit ? 'Save Changes' : 'Save'}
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
                  placeholder="Enter policy name"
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
                  placeholder="Enter policy description"
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                />
              </div>

              <div>
                <Label htmlFor="entity">
                  Resource <span className="text-red-500">*</span>
                </Label>
                <Select
                  value={selectedEntity?.id || ''}
                  onValueChange={id => {
                    const entity = resources.find(r => r.id === id);
                    setSelectedEntity(entity ? { id: entity.id, name: entity.name } : null);
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select an entity" />
                  </SelectTrigger>
                  <SelectContent>
                    {resources.map(resource => (
                      <SelectItem key={resource.id} value={resource.id}>
                        {resource.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>
                  Actions <span className="text-red-500">*</span>
                </Label>
                <MultiSelect
                  placeholder="Select actions"
                  options={actionOptions}
                  value={selectedActions}
                  onValueChange={setSelectedActions}
                />
              </div>

              <div>
                <Label>Roles</Label>
                <MultiSelect
                  placeholder="Select roles"
                  infiniteData={infiniteRoles}
                  value={selectedRoles.map(r => r.id)}
                  onValueChange={ids => {
                    // Map selected IDs to role objects using infiniteRoles.options
                    const options = infiniteRoles.options;
                    setSelectedRoles(
                      ids
                        .map(id =>
                          options.find(opt => opt.value === id)
                            ? { id, name: options.find(opt => opt.value === id)!.label }
                            : selectedRoles.find(r => r.id === id) || { id, name: id }
                        )
                        .filter(Boolean)
                    );
                  }}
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
