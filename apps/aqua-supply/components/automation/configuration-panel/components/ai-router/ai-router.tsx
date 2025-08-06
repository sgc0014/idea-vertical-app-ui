import { useState, useEffect, useCallback, useRef } from 'react';
import { useAutomation } from '@/contexts/automation-context';
import { CurlyBracketTextarea } from '../curly-bracket-textarea/curly-bracket-textarea';
import { ConnectorList } from '../connectorList';

interface Path {
  id: string;
  name: string;
  input_edge_id: string;
  conditions: any;
  isValid: boolean;
}

interface AIRouterProps {
  property: any;
  onChange: (values: any[], isValid: boolean) => void;
  initialPaths?: any[];
}

export function AIRouter({ property, onChange, initialPaths }: AIRouterProps) {
  const { selectedNode, setOpenExapandedDialog } = useAutomation();

  // If initialPaths exists, extract condition text from the first path
  const initialCondition =
    initialPaths && initialPaths.length > 0
      ? initialPaths[0].conditions?.input_edge_condition || ''
      : '';

  const [conditionText, setConditionText] = useState(initialCondition);
  // Initialize paths with initialPaths if provided
  const [paths, setPaths] = useState<Path[]>(() => {
    if (initialPaths && initialPaths.length > 0) {
      return initialPaths.map(path => ({
        ...path,
        isValid: true, // Assume paths from saved config are valid
      }));
    }
    return [];
  });

  // Refs for tracking latest state values
  const pathsRef = useRef(paths);
  const conditionTextRef = useRef(conditionText);
  const initialSetupDone = useRef(false);

  // Update refs when state changes
  useEffect(() => {
    pathsRef.current = paths;
  }, [paths]);

  useEffect(() => {
    conditionTextRef.current = conditionText;
  }, [conditionText]);

  const validatePaths = useCallback((currentPaths: Path[]) => {
    return currentPaths.length >= 1 && currentPaths.every(path => path.isValid);
  }, []);

  const handleConditionChange = (newText: string) => {
    // Update condition text state
    setConditionText(newText);
    // Update ref for immediate access
    conditionTextRef.current = newText;
  };

  const handleExtractedItemsChange = useCallback(
    (items: any[]) => {
      const currentConditionText = conditionTextRef.current;
      const currentPaths = pathsRef.current;

      const newPaths = items.map(item => {
        const existingPath = currentPaths.find(p => p.name === item.name);
        return {
          id: existingPath?.id || `edge-${Date.now()}-${item.id}`,
          name: item.name,
          input_edge_id: existingPath?.input_edge_id || `edge-${Date.now()}-${item.id}`,
          conditions: {
            input_edge_condition: currentConditionText,
            input_edge_value: item.value,
          },
          isValid: true,
        };
      });

      setPaths(newPaths);

      onChange(newPaths, validatePaths(newPaths));
    },
    [onChange, validatePaths]
  );

  // Reset when node changes (but respect initialPaths)
  useEffect(() => {
    // If we've already processed initialPaths, don't override
    if (initialPaths && initialPaths.length > 0 && !initialSetupDone.current) {
      initialSetupDone.current = true;
      return;
    }

    // Only reset when node changes and we don't have initial paths
    if (!initialPaths || initialPaths.length === 0) {
      setConditionText('');
      setPaths([]);
      conditionTextRef.current = '';
      pathsRef.current = [];
    }
  }, [selectedNode?.component_id?.value, initialPaths]);

  return (
    <div>
      <CurlyBracketTextarea
        value={conditionText}
        onChange={handleConditionChange}
        onExtractedItemsChange={handleExtractedItemsChange}
        label={property?.label || 'Condition'}
        tooltip={property?.tooltip}
        required={property?.is_required}
        placeholder={
          property?.placeholder ||
          `Write your prompt and use curly brackets to create connectors. 
For example: Find all orders in {delivery}`
        }
        nodeId={selectedNode?.component_id?.value}
        itemType="path"
        checkIfCurlyBracketsExists={!!paths.length}
        handleExpandDialog={() => setOpenExapandedDialog(property)}
      />
      {paths.length > 0 && <ConnectorList label="Path" paths={paths} />}
    </div>
  );
}
