import { useState, useEffect, useRef } from 'react';
import { useAutomation } from '@/contexts/automation-context';
import { CurlyBracketTextarea } from '../curly-bracket-textarea/curly-bracket-textarea';
import { ConnectorList } from '../connectorList';
import SplitPane from 'react-split-pane';
import { cn } from '@/lib/utils';

interface Connector {
  id: string;
  name: string;
  value: string;
  prompt: string;
  isValid: boolean;
}

interface PromptBuilderProps {
  property: any;
  onChange: (values: any[], isValid: boolean) => void;
  initialConnectors?: any[];
  hideLabel?: boolean;
  isExandedDialog?: boolean;
  className?: string;
}

export function PromptBuilder({
  property,
  onChange,
  initialConnectors,
  hideLabel = false,
  className = '',
  isExandedDialog = false,
}: PromptBuilderProps) {
  const { selectedNode, setOpenExapandedDialog } = useAutomation();

  // If initialConnectors exists, extract prompt text from the first connector
  const initialPrompt =
    initialConnectors && initialConnectors.length > 0 ? initialConnectors[0].prompt || '' : '';

  const [promptText, setPromptText] = useState(initialPrompt);

  // Initialize connectors with initialConnectors if provided
  const [connectors, setConnectors] = useState<Connector[]>(() => {
    if (initialConnectors && initialConnectors.length > 0) {
      return initialConnectors.map(connector => ({
        ...connector,
        isValid: true, // Assume connectors from saved config are valid
      }));
    }
    return [];
  });

  // Keep a ref to the latest prompt text
  const promptTextRef = useRef(promptText);
  const initialSetupDone = useRef(false);

  useEffect(() => {
    promptTextRef.current = promptText;
  }, [promptText]);

  const handlePromptChange = (newText: string) => {
    // Update the prompt text state
    setPromptText(newText);
    // Update ref for immediate access
    promptTextRef.current = newText;
  };

  const handleExtractedItemsChange = (items: any[]) => {
    const currentPromptText = promptTextRef.current;

    const newConnectors = items.map(item => {
      // Check if connector with same name already exists
      const existingConnector = connectors.find(c => c.name === item.name);
      return {
        id: existingConnector?.id || item.id,
        name: item.name,
        value: existingConnector?.value || item.value,
        prompt: currentPromptText, // Use the current promptText from ref
        isValid: true,
      };
    });

    setConnectors(newConnectors);

    onChange(newConnectors, validateConnectors(newConnectors));
  };

  const validateConnectors = (currentConnectors: Connector[]) => {
    return currentConnectors.length >= 1 && currentConnectors.every(connector => connector.isValid);
  };

  // Reset when node changes (but respect initialConnectors)
  useEffect(() => {
    // If we've already processed initialConnectors, don't override
    if (initialConnectors && initialConnectors.length > 0 && !initialSetupDone.current) {
      initialSetupDone.current = true;
      return;
    }

    // Only reset when node changes and we don't have initial connectors
    if (!initialConnectors || initialConnectors.length === 0) {
      setPromptText('');
      setConnectors([]);
      promptTextRef.current = '';
    }
  }, [selectedNode?.component_id?.value, initialConnectors]);

  //resizeable maxWidth based on connectors length
  const setMaxWidthBasedOnConnectorsLength =
    connectors.length <= 3
      ? 300
      : connectors.length <= 4
      ? 290
      : connectors.length <= 6
      ? 240
      : connectors.length >= 6
      ? 220
      : 330;
  console.log('isExandedDialog', isExandedDialog);
  return (
    <div className={className}>
      {isExandedDialog ? (
        <>
          {/* @ts-expect-error: SplitPane type definitions do not match usage, but this usage is correct for our version. */}
          <SplitPane
            resizerClassName={cn(localStorage.getItem('theme') === 'light' ? '' : 'darkMode')}
            split="horizontal"
            minSize={100}
            maxSize={setMaxWidthBasedOnConnectorsLength}
            paneStyle={{ display: 'flex', flexDirection: 'column', minHeight: 0 }}
            pane1Style={{ display: 'flex', flexDirection: 'column', minHeight: 0 }}
            pane2Style={{ display: 'flex', flexDirection: 'column', minHeight: 0 }}
            style={{ position: 'relative', height: '100%' }}
          >
            <CurlyBracketTextarea
              isFullHeight={isExandedDialog}
              value={promptText}
              onChange={handlePromptChange}
              onExtractedItemsChange={handleExtractedItemsChange}
              label={hideLabel ? null : property?.label || 'Prompt'}
              tooltip={property?.tooltip}
              required={property?.is_required}
              placeholder={
                property?.placeholder ||
                `Write your prompt and use curly brackets to create connectors. 
For example: Find all orders in {delivery}`
              }
              nodeId={selectedNode?.component_id?.value}
              itemType="connector"
              checkIfCurlyBracketsExists={!!connectors.length}
              handleExpandDialog={() => setOpenExapandedDialog(property)}
            />

            {connectors.length > 0 ? (
              <ConnectorList
                className={isExandedDialog ? 'max-h-[220px] overflow-auto ' : ''}
                label="Connector"
                paths={connectors}
              />
            ) : (
              <div />
            )}
          </SplitPane>
        </>
      ) : (
        <>
          <CurlyBracketTextarea
            value={promptText}
            onChange={handlePromptChange}
            onExtractedItemsChange={handleExtractedItemsChange}
            label={hideLabel ? null : property?.label || 'Prompt'}
            tooltip={property?.tooltip}
            required={property?.is_required}
            placeholder={
              property?.placeholder ||
              `Write your prompt and use curly brackets to create connectors. 
For example: Find all orders in {delivery}`
            }
            nodeId={selectedNode?.component_id?.value}
            itemType="connector"
            checkIfCurlyBracketsExists={!!connectors.length}
            handleExpandDialog={() => setOpenExapandedDialog(property)}
          />

          {connectors.length > 0 ? (
            <ConnectorList className="" label="Connector" paths={connectors} />
          ) : (
            <div />
          )}
        </>
      )}
    </div>
  );
}
