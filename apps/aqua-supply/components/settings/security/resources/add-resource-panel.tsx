import { SidePanel } from '@/components/ui/side-panel';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select/select';
import { MultiSelect } from '@/components/ui/multi-select';
import { MultiTextInput } from '@/components/ui/multi-text-input';
import { Package, Plus, X } from 'lucide-react';
import { useState, useMemo, useEffect } from 'react';
import {
  generateSingleConditionDescription,
  generateCombinedDescription,
} from '@/utilities/generate_conditions_descriptions';
import {
  useGetEntities,
  useGetEntityAttributes,
  useGetAttributeConditions,
} from '@/hooks/data-fetching/useResources';
import { useApiDropdown } from '@/hooks/use-api-dropdown';
import { Skeleton } from '@/components/ui/skeleton';

interface Condition {
  field: string;
  operator: string;
  value: string | string[];
}

interface ConditionGroup {
  conditions: Condition[];
  groupLogic: 'and' | 'or';
}

interface Resource {
  id: string;
  name: string;
  description: string;
  entity_id: string;
  condition: {
    logic: string;
    rules: Array<{
      logic: string;
      rules: Array<{
        field: string;
        name: string;
        value: string | string[];
        operator: string;
      }>;
    }>;
  };
  created_at: string;
  created_by: string;
  updated_at: string;
  updated_by: string;
}

interface AddResourcePanelProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: {
    name: string;
    description: string;
    entity_id: string;
    condition: {
      logic: string;
      rules: Array<{
        logic: string;
        rules: Array<{
          field: string;
          name: string;
          value: string | string[];
          operator: string;
        }>;
      }>;
    };
  }) => Promise<void>;
  resourceToEdit?: Resource | null;
  isSaving?: boolean;
}

const MERGE_OPERATORS = [
  { label: 'and', value: 'and' },
  { label: 'or', value: 'or' },
];

export function AddResourcePanel({
  isOpen,
  onClose,
  onSubmit,
  resourceToEdit,
  isSaving = false,
}: AddResourcePanelProps) {
  const { data: entitiesData, isLoading: isEntitiesLoading } = useGetEntities();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [entity, setEntity] = useState('');
  const [conditionGroups, setConditionGroups] = useState<ConditionGroup[]>([
    { conditions: [{ field: '', operator: '', value: '' }], groupLogic: 'and' },
  ]);

  const { data: attributesData, isLoading: isAttributesLoading } = useGetEntityAttributes(entity);

  // Track selected conditions and their metadata for handling different input types
  const [selectedConditionMetadata, setSelectedConditionMetadata] = useState<
    Map<string, { data_type: string; category: string; endpoint: string | null }>
  >(new Map());

  // Get all unique attribute IDs that have been selected
  const selectedAttributeIds = useMemo(() => {
    const ids = new Set<string>();
    conditionGroups.forEach(group => {
      group.conditions.forEach(condition => {
        if (condition.field && condition.field.trim() !== '') {
          ids.add(condition.field);
        }
      });
    });
    return Array.from(ids);
  }, [conditionGroups]);

  // Get conditions for the first selected attribute (to avoid conditional hooks)
  const firstSelectedAttributeId = selectedAttributeIds[0] || '';
  const { data: firstAttributeConditions, isLoading: isFirstAttributeLoading } =
    useGetAttributeConditions(firstSelectedAttributeId);

  // Get conditions for the second selected attribute (if any)
  const secondSelectedAttributeId = selectedAttributeIds[1] || '';
  const { data: secondAttributeConditions, isLoading: isSecondAttributeLoading } =
    useGetAttributeConditions(secondSelectedAttributeId);

  // Get conditions for the third selected attribute (if any)
  const thirdSelectedAttributeId = selectedAttributeIds[2] || '';
  const { data: thirdAttributeConditions, isLoading: isThirdAttributeLoading } =
    useGetAttributeConditions(thirdSelectedAttributeId);

  // Get API dropdown data for all endpoints that are used
  const apiEndpoints = useMemo(() => {
    const endpoints = new Set<string>();
    selectedConditionMetadata.forEach(metadata => {
      if (
        metadata.category === 'API_DROP_DOWN' &&
        metadata.endpoint &&
        metadata.endpoint.trim() !== ''
      ) {
        endpoints.add(metadata.endpoint);
      }
    });
    return Array.from(endpoints).filter(endpoint => endpoint && endpoint.trim() !== '');
  }, [selectedConditionMetadata]);

  // Use the new API dropdown hook
  const { getOptionsFromApiData, getLoadingState, mapIdsToNames } = useApiDropdown({
    endpoints: apiEndpoints,
    maxEndpoints: 3,
  });

  // Create a map for quick lookup of conditions by attribute ID
  const attributeConditionsMap = useMemo(() => {
    const map = new Map<
      string,
      Array<{
        id: string;
        condition: string;
        data_type: string;
        category: string;
        endpoint: string | null;
      }>
    >();

    if (firstSelectedAttributeId && firstAttributeConditions?.data?.conditions) {
      map.set(firstSelectedAttributeId, firstAttributeConditions.data.conditions);
    }
    if (secondSelectedAttributeId && secondAttributeConditions?.data?.conditions) {
      map.set(secondSelectedAttributeId, secondAttributeConditions.data.conditions);
    }
    if (thirdSelectedAttributeId && thirdAttributeConditions?.data?.conditions) {
      map.set(thirdSelectedAttributeId, thirdAttributeConditions.data.conditions);
    }

    return map;
  }, [
    firstSelectedAttributeId,
    firstAttributeConditions,
    secondSelectedAttributeId,
    secondAttributeConditions,
    thirdSelectedAttributeId,
    thirdAttributeConditions,
  ]);

  // Function to get loading state for a specific condition's attribute
  const getConditionLoadingState = (attributeId: string) => {
    if (attributeId === firstSelectedAttributeId) return isFirstAttributeLoading;
    if (attributeId === secondSelectedAttributeId) return isSecondAttributeLoading;
    if (attributeId === thirdSelectedAttributeId) return isThirdAttributeLoading;
    return false;
  };

  // Function to get condition metadata for a specific condition
  const getConditionMetadata = (conditionId: string) => {
    return selectedConditionMetadata.get(conditionId);
  };

  const [groupMergeOperator, setGroupMergeOperator] = useState<'and' | 'or'>('and');

  // Transform attributes data to match the expected format for description generation
  const fieldOptions = useMemo(() => {
    return (
      attributesData?.data?.attributes?.map(attr => ({
        label: attr.attribute,
        value: attr.id,
      })) || []
    );
  }, [attributesData?.data?.attributes]);

  // Transform conditions data to match the expected format for description generation
  const operatorOptions = useMemo(() => {
    const allConditions: Array<{
      id: string;
      condition: string;
      data_type: string;
      category: string;
      endpoint: string | null;
    }> = [];
    attributeConditionsMap.forEach(conditions => {
      allConditions.push(...conditions);
    });

    return allConditions.map(conditionItem => ({
      label: conditionItem.condition,
      value: conditionItem.condition,
    }));
  }, [attributeConditionsMap]);

  // Function to get display value for condition description
  const getDisplayValue = (
    condition: Condition,
    metadata: { data_type: string; category: string; endpoint: string | null } | undefined
  ): string => {
    if (!metadata)
      return Array.isArray(condition.value) ? condition.value.join(', ') : condition.value;

    // For API dropdown items, map IDs back to names
    if (metadata.category === 'API_DROP_DOWN' && metadata.endpoint) {
      return mapIdsToNames(metadata.endpoint, condition.value);
    }

    // For other types, return the value as is
    return Array.isArray(condition.value) ? condition.value.join(', ') : condition.value;
  };

  useEffect(() => {
    if (resourceToEdit && isOpen) {
      setName(resourceToEdit.name);
      setDescription(resourceToEdit.description);
      setEntity(resourceToEdit.entity_id);

      // Convert the new condition structure to the old format for the UI
      // This is a temporary conversion - the UI still uses the old format
      const convertedGroups: ConditionGroup[] = resourceToEdit.condition?.rules?.map(rule => ({
        conditions:
          rule.rules?.map(condition => ({
            field: condition.field || '',
            operator: condition.operator || '',
            value: condition.value || '',
          })) || [],
        groupLogic: (rule.logic as 'and' | 'or') || 'and',
      })) || [{ conditions: [{ field: '', operator: '', value: '' }], groupLogic: 'and' }];

      setConditionGroups(convertedGroups);

      // Load condition metadata for all conditions in the resource
      const loadConditionMetadata = async () => {
        const newMetadata = new Map<
          string,
          { data_type: string; category: string; endpoint: string | null }
        >();

        // Wait for entity attributes to load
        if (resourceToEdit.entity_id) {
          // We need to wait for the attributes to load before we can get condition metadata
          // This will be handled by the existing attribute loading logic
        }

        // Set initial metadata for conditions that have field and operator
        convertedGroups.forEach((group, groupIndex) => {
          group.conditions.forEach((condition, conditionIndex) => {
            if (condition.field && condition.operator) {
              const conditionId = `${groupIndex}-${conditionIndex}`;
              // We'll populate this metadata once the attributes are loaded
              // For now, we'll set a placeholder that will be updated
              newMetadata.set(conditionId, {
                data_type: 'STRING', // Default, will be updated
                category: 'USER_INPUT', // Default, will be updated
                endpoint: null,
              });
            }
          });
        });

        setSelectedConditionMetadata(newMetadata);
      };

      loadConditionMetadata();
    } else if (!isOpen) {
      setName('');
      setDescription('');
      setEntity('');
      setConditionGroups([
        { conditions: [{ field: '', operator: '', value: '' }], groupLogic: 'and' },
      ]);
      setSelectedConditionMetadata(new Map());
    }
  }, [resourceToEdit, isOpen]);

  // Update condition metadata when attributes are loaded
  useEffect(
    () => {
      if (attributesData?.data?.attributes && resourceToEdit && isOpen) {
        const newMetadata = new Map(selectedConditionMetadata);
        let hasChanges = false;

        conditionGroups.forEach((group, groupIndex) => {
          group.conditions.forEach((condition, conditionIndex) => {
            if (condition.field && condition.operator) {
              const conditionId = `${groupIndex}-${conditionIndex}`;

              // Find the attribute for this field
              const attribute = attributesData.data.attributes.find(
                attr => attr.id === condition.field
              );
              if (attribute) {
                // Find the condition metadata for this operator
                const conditionsForField = attributeConditionsMap.get(condition.field) || [];
                const selectedCondition = conditionsForField.find(
                  c => c.condition === condition.operator
                );

                if (selectedCondition) {
                  const currentMetadata = newMetadata.get(conditionId);
                  if (
                    !currentMetadata ||
                    currentMetadata.data_type !== selectedCondition.data_type ||
                    currentMetadata.category !== selectedCondition.category ||
                    currentMetadata.endpoint !== selectedCondition.endpoint
                  ) {
                    newMetadata.set(conditionId, {
                      data_type: selectedCondition.data_type,
                      category: selectedCondition.category,
                      endpoint: selectedCondition.endpoint,
                    });
                    hasChanges = true;
                  }
                }
              }
            }
          });
        });

        if (hasChanges) {
          setSelectedConditionMetadata(newMetadata);
        }
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      attributesData?.data?.attributes,
      attributeConditionsMap,
      conditionGroups,
      resourceToEdit,
      isOpen,
    ]
  );

  // Ensure we load condition metadata for all conditions when editing
  useEffect(() => {
    if (resourceToEdit && isOpen && attributesData?.data?.attributes) {
      // This effect ensures that all conditions in the resource have their metadata loaded
      // It runs after the attributes are loaded and the condition metadata is updated
      const missingMetadata = conditionGroups.some((group, groupIndex) =>
        group.conditions.some((condition, conditionIndex) => {
          if (condition.field && condition.operator) {
            const conditionId = `${groupIndex}-${conditionIndex}`;
            const metadata = selectedConditionMetadata.get(conditionId);
            return !metadata || metadata.data_type === 'STRING'; // Check if we have real metadata
          }
          return false;
        })
      );

      if (missingMetadata) {
        // Trigger a re-evaluation of the condition metadata
        const newMetadata = new Map(selectedConditionMetadata);
        let hasChanges = false;

        conditionGroups.forEach((group, groupIndex) => {
          group.conditions.forEach((condition, conditionIndex) => {
            if (condition.field && condition.operator) {
              const conditionId = `${groupIndex}-${conditionIndex}`;
              const currentMetadata = newMetadata.get(conditionId);

              // Only update if we don't have proper metadata yet
              if (!currentMetadata || currentMetadata.data_type === 'STRING') {
                const conditionsForField = attributeConditionsMap.get(condition.field) || [];
                const selectedCondition = conditionsForField.find(
                  c => c.condition === condition.operator
                );

                if (selectedCondition) {
                  newMetadata.set(conditionId, {
                    data_type: selectedCondition.data_type,
                    category: selectedCondition.category,
                    endpoint: selectedCondition.endpoint,
                  });
                  hasChanges = true;
                }
              }
            }
          });
        });

        if (hasChanges) {
          setSelectedConditionMetadata(newMetadata);
        }
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    resourceToEdit,
    isOpen,
    attributesData?.data?.attributes,
    attributeConditionsMap,
    conditionGroups,
  ]);

  const handleAddCondition = (groupIndex: number) => {
    const newGroups = [...conditionGroups];
    newGroups[groupIndex].conditions.push({
      field: '',
      operator: '',
      value: '',
    });
    setConditionGroups(newGroups);
  };

  const handleRemoveCondition = (groupIndex: number, conditionIndex: number) => {
    const newGroups = [...conditionGroups];
    newGroups[groupIndex].conditions.splice(conditionIndex, 1);
    if (newGroups[groupIndex].conditions.length === 0) {
      newGroups.splice(groupIndex, 1);
    }
    setConditionGroups(newGroups);
  };

  const handleConditionChange = (
    groupIndex: number,
    conditionIndex: number,
    field: keyof Condition,
    value: string | string[]
  ) => {
    const newGroups = structuredClone(conditionGroups);
    newGroups[groupIndex].conditions[conditionIndex] = {
      ...newGroups[groupIndex].conditions[conditionIndex],
      [field]: value,
    };

    // If field or operator is being changed, reset the value to prevent invalid combinations
    if (field === 'field' || field === 'operator') {
      newGroups[groupIndex].conditions[conditionIndex].value = '';
    }

    // If operator is being changed, track the condition metadata
    if (field === 'operator') {
      const condition = newGroups[groupIndex].conditions[conditionIndex];
      const conditionsForField = attributeConditionsMap.get(condition.field) || [];
      const selectedCondition = conditionsForField.find(c => c.condition === value);

      if (selectedCondition) {
        const conditionId = `${groupIndex}-${conditionIndex}`;
        const newMetadata = new Map(selectedConditionMetadata);
        newMetadata.set(conditionId, {
          data_type: selectedCondition.data_type,
          category: selectedCondition.category,
          endpoint: selectedCondition.endpoint,
        });
        setSelectedConditionMetadata(newMetadata);
      }
    }

    setConditionGroups(newGroups);
  };

  const handleGroupLogicChange = (groupIndex: number, value: 'and' | 'or') => {
    const newGroups = structuredClone(conditionGroups);
    newGroups[groupIndex].groupLogic = value;
    setConditionGroups(newGroups);
  };

  const handleAddConditionGroup = () => {
    setConditionGroups([
      ...conditionGroups,
      { conditions: [{ field: '', operator: '', value: '' }], groupLogic: 'and' },
    ]);
  };

  const handleSubmit = () => {
    // Create a mapping from field ID to attribute name
    const fieldToNameMap = new Map<string, string>();
    attributesData?.data?.attributes?.forEach(attr => {
      fieldToNameMap.set(attr.id, attr.attribute);
    });

    // Convert the UI format back to the API format
    const condition = {
      logic: groupMergeOperator,
      rules: conditionGroups.map(group => ({
        logic: group.groupLogic,
        rules: group.conditions.map(condition => ({
          field: condition.field,
          name: fieldToNameMap.get(condition.field) || '',
          value: condition.value,
          operator: condition.operator,
        })),
      })),
    };

    onSubmit({
      name,
      description,
      entity_id: entity,
      condition,
    });
  };

  const hasIncompleteConditions = useMemo(() => {
    return conditionGroups.some(group =>
      group.conditions.some(
        condition =>
          !condition.field ||
          !condition.operator ||
          (Array.isArray(condition.value) ? condition.value.length === 0 : !condition.value)
      )
    );
  }, [conditionGroups]);

  if (isEntitiesLoading) {
    return (
      <SidePanel
        isOpen={isOpen}
        onClose={onClose}
        position="right"
        width="900px"
        hideCloseButton={false}
        showBackdrop={true}
        roundedBorders={false}
        className="bg-background-first dark:bg-background-first h-screen -mt-0.5"
      >
        <div className="p-6 space-y-6">
          <Skeleton className="h-8 w-1/3" />
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      </SidePanel>
    );
  }

  return (
    <SidePanel
      isOpen={isOpen}
      onClose={onClose}
      position="right"
      width="900px"
      hideCloseButton={false}
      showBackdrop={true}
      roundedBorders={false}
      className="bg-background-first dark:bg-background-first h-screen -mt-0.5"
      headerContent={
        <div className="flex items-center justify-between pr-4">
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <Package className="w-5 h-5 text-text" />
              <h2 className="text-md text-text font-semibold">
                {resourceToEdit ? 'Edit Resource' : 'Resource'}
              </h2>
            </div>
            <p className="text-sm text-muted-foreground">
              Allows you to permit actions only on resource matching these conditions
            </p>
          </div>
        </div>
      }
      footerContent={
        <div className="border-border py-3 px-2 flex justify-end gap-3 bg-background-first">
          <Button variant="outline" onClick={onClose} disabled={isSaving}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={!name || !entity || hasIncompleteConditions || isSaving}
            isLoading={isSaving}
          >
            {resourceToEdit ? 'Save Changes' : 'Save'}
          </Button>
        </div>
      }
    >
      <div className="flex flex-col h-[calc(100vh-150px)]">
        <div className="flex-1 overflow-y-auto">
          <div className="p-6 space-y-6">
            <div className="space-y-4">
              <div>
                <Label htmlFor="name">
                  Name <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="name"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="Resource Name"
                />
              </div>
              <div>
                <Label htmlFor="description">
                  Description <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="description"
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  placeholder="Type description..."
                />
              </div>
              <div>
                <Label htmlFor="entity">
                  Entity <span className="text-red-500">*</span>
                </Label>
                <Select
                  value={entity}
                  onValueChange={value => {
                    setEntity(value);
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select" />
                  </SelectTrigger>
                  <SelectContent>
                    {entitiesData?.data?.entities?.map(entity => (
                      <SelectItem key={entity.id} value={entity.id}>
                        {entity.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className={`space-y-4 ${!entity ? 'opacity-50 pointer-events-none' : ''}`}>
              {!entity && (
                <div className="text-sm text-muted-foreground mb-4">
                  Please select an entity to configure conditions
                </div>
              )}
              {conditionGroups.map((group, groupIndex) => (
                <div key={groupIndex} className="space-y-4">
                  {groupIndex > 0 && (
                    <div className="flex items-center gap-2">
                      <Select
                        value={groupMergeOperator}
                        onValueChange={(value: 'and' | 'or') => setGroupMergeOperator(value)}
                      >
                        <SelectTrigger className="w-24">
                          <SelectValue placeholder="and" />
                        </SelectTrigger>
                        <SelectContent>
                          {MERGE_OPERATORS.map(option => (
                            <SelectItem key={option.value} value={option.value}>
                              {option.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                  <div className="border rounded-md p-4 space-y-4">
                    {group.conditions.map((condition, conditionIndex) => (
                      <div key={conditionIndex}>
                        <div className="flex gap-2 items-start">
                          {conditionIndex > 0 && (
                            <div className="flex-none w-24">
                              <Select
                                value={group.groupLogic}
                                onValueChange={(value: 'and' | 'or') =>
                                  handleGroupLogicChange(groupIndex, value)
                                }
                              >
                                <SelectTrigger>
                                  <SelectValue placeholder="and" />
                                </SelectTrigger>
                                <SelectContent>
                                  {MERGE_OPERATORS.map(option => (
                                    <SelectItem key={option.value} value={option.value}>
                                      {option.label}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                          )}
                          <div className="flex-1">
                            {entity && isAttributesLoading ? (
                              <Skeleton className="h-10 w-full" />
                            ) : (
                              <Select
                                value={condition.field}
                                onValueChange={value => {
                                  handleConditionChange(groupIndex, conditionIndex, 'field', value);
                                }}
                                disabled={!entity}
                              >
                                <SelectTrigger>
                                  <SelectValue
                                    placeholder={entity ? 'Select field' : 'Select entity first'}
                                  />
                                </SelectTrigger>
                                <SelectContent>
                                  {attributesData?.data?.attributes?.map(attribute => (
                                    <SelectItem key={attribute.id} value={attribute.id}>
                                      {attribute.attribute}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            )}
                          </div>
                          <div className="flex-1">
                            {condition.field && getConditionLoadingState(condition.field) ? (
                              <Skeleton className="h-10 w-full" />
                            ) : (
                              <Select
                                value={condition.operator}
                                onValueChange={value =>
                                  handleConditionChange(
                                    groupIndex,
                                    conditionIndex,
                                    'operator',
                                    value
                                  )
                                }
                                disabled={!entity || !condition.field}
                              >
                                <SelectTrigger>
                                  <SelectValue
                                    placeholder={
                                      !entity
                                        ? 'Select entity first'
                                        : !condition.field
                                        ? 'Select attribute first'
                                        : 'Select operator'
                                    }
                                  />
                                </SelectTrigger>
                                <SelectContent>
                                  {attributeConditionsMap
                                    .get(condition.field)
                                    ?.map(
                                      (condition: {
                                        id: string;
                                        condition: string;
                                        data_type: string;
                                        category: string;
                                        endpoint: string | null;
                                      }) => (
                                        <SelectItem key={condition.id} value={condition.condition}>
                                          {condition.condition}
                                        </SelectItem>
                                      )
                                    ) || []}
                                </SelectContent>
                              </Select>
                            )}
                          </div>
                          <div className="flex-1">
                            {(() => {
                              const conditionId = `${groupIndex}-${conditionIndex}`;
                              const metadata = getConditionMetadata(conditionId);

                              // Show loading state if we're editing and metadata is not yet available
                              if (
                                resourceToEdit &&
                                isOpen &&
                                condition.field &&
                                condition.operator &&
                                !metadata
                              ) {
                                return <Skeleton className="h-10 w-full" />;
                              }

                              // If no metadata or no operator selected, show disabled input
                              if (!metadata || !condition.operator) {
                                return (
                                  <Input
                                    value={
                                      Array.isArray(condition.value)
                                        ? condition.value.join(', ')
                                        : condition.value
                                    }
                                    onChange={e =>
                                      handleConditionChange(
                                        groupIndex,
                                        conditionIndex,
                                        'value',
                                        e.target.value
                                      )
                                    }
                                    placeholder={
                                      entity ? 'Type something...' : 'Select entity first'
                                    }
                                    disabled={!entity}
                                  />
                                );
                              }

                              // API Dropdown - use MultiSelect with data from API endpoint
                              if (
                                metadata.category === 'API_DROP_DOWN' &&
                                metadata.endpoint &&
                                metadata.endpoint.trim() !== ''
                              ) {
                                const isLoading = getLoadingState(metadata.endpoint);
                                const options = getOptionsFromApiData(metadata.endpoint);

                                if (isLoading) {
                                  return <Skeleton className="h-10 w-full" />;
                                }

                                return (
                                  <MultiSelect
                                    options={options}
                                    value={
                                      Array.isArray(condition.value)
                                        ? condition.value
                                        : condition.value
                                        ? [condition.value]
                                        : []
                                    }
                                    onValueChange={values =>
                                      handleConditionChange(
                                        groupIndex,
                                        conditionIndex,
                                        'value',
                                        values
                                      )
                                    }
                                    placeholder="Select options..."
                                    disabled={!entity}
                                    hideClearAllIcon={true}
                                  />
                                );
                              }

                              // USER_INPUT with ARRAY data type - use MultiTextInput with free text chips
                              if (
                                metadata.category === 'USER_INPUT' &&
                                metadata.data_type === 'ARRAY'
                              ) {
                                return (
                                  <MultiTextInput
                                    value={
                                      Array.isArray(condition.value)
                                        ? condition.value
                                        : condition.value
                                        ? [condition.value]
                                        : []
                                    }
                                    onValueChange={values =>
                                      handleConditionChange(
                                        groupIndex,
                                        conditionIndex,
                                        'value',
                                        values
                                      )
                                    }
                                    placeholder="Type values..."
                                    disabled={!entity}
                                    suggestions={[]}
                                    createOption={{
                                      label: 'Add new value',
                                      onCreate: async (newValue: string) => {
                                        const currentValues = Array.isArray(condition.value)
                                          ? condition.value
                                          : condition.value
                                          ? [condition.value]
                                          : [];
                                        const newValues = [...currentValues, newValue];
                                        handleConditionChange(
                                          groupIndex,
                                          conditionIndex,
                                          'value',
                                          newValues
                                        );
                                      },
                                      showOnlyForNewValues: true,
                                    }}
                                  />
                                );
                              }

                              // USER_INPUT with STRING data type - use regular Input
                              return (
                                <Input
                                  value={
                                    Array.isArray(condition.value)
                                      ? condition.value.join(', ')
                                      : condition.value
                                  }
                                  onChange={e =>
                                    handleConditionChange(
                                      groupIndex,
                                      conditionIndex,
                                      'value',
                                      e.target.value
                                    )
                                  }
                                  placeholder={entity ? 'Type something...' : 'Select entity first'}
                                  disabled={!entity}
                                />
                              );
                            })()}
                          </div>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleRemoveCondition(groupIndex, conditionIndex)}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleAddCondition(groupIndex)}
                        className="w-fit border-none"
                        disabled={!entity}
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        Add Condition
                      </Button>
                    </div>
                    {group.conditions.some(
                      c =>
                        c.field &&
                        c.operator &&
                        (Array.isArray(c.value) ? c.value.length > 0 : c.value)
                    ) && (
                      <p className="text-sm text-muted-foreground">
                        This condition includes only records where{' '}
                        {generateSingleConditionDescription(
                          group,
                          fieldOptions,
                          operatorOptions,
                          condition => {
                            const conditionId = `${groupIndex}-${group.conditions.indexOf(
                              condition
                            )}`;
                            const metadata = getConditionMetadata(conditionId);
                            return getDisplayValue(condition, metadata);
                          }
                        )}
                      </p>
                    )}
                  </div>
                </div>
              ))}

              <Button
                variant="default"
                className="w-full bg-primary hover:bg-primary/90 text-white dark:text-black"
                onClick={handleAddConditionGroup}
                disabled={!entity}
              >
                <Plus className="h-4 w-4 mr-2" />
                Add condition group
              </Button>

              {conditionGroups.length > 1 &&
                conditionGroups.some(group =>
                  group.conditions.some(
                    c =>
                      c.field &&
                      c.operator &&
                      (Array.isArray(c.value) ? c.value.length > 0 : c.value)
                  )
                ) && (
                  <p className="text-sm text-muted-foreground mt-4">
                    {generateCombinedDescription(
                      conditionGroups,
                      fieldOptions,
                      operatorOptions,
                      groupMergeOperator,
                      condition => {
                        // Find the group and condition index for this condition
                        for (
                          let groupIndex = 0;
                          groupIndex < conditionGroups.length;
                          groupIndex++
                        ) {
                          const group = conditionGroups[groupIndex];
                          const conditionIndex = group.conditions.indexOf(condition);
                          if (conditionIndex !== -1) {
                            const conditionId = `${groupIndex}-${conditionIndex}`;
                            const metadata = getConditionMetadata(conditionId);
                            return getDisplayValue(condition, metadata);
                          }
                        }
                        return Array.isArray(condition.value)
                          ? condition.value.join(', ')
                          : condition.value;
                      }
                    )}
                  </p>
                )}
            </div>
          </div>
        </div>
      </div>
    </SidePanel>
  );
}
