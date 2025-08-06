import { X } from 'lucide-react';
import { useState, useEffect } from 'react';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogTitle,
} from '../ui/alert-dialog';
import { useAutomation } from '@/contexts/automation-context';
import { useAutomationConfiguration } from '@/hooks/use-automation-configuration';
import { Button } from '@/components/ui/button';
import Image from 'next/image';
import { useTheme } from 'next-themes';
import InputWithLabel from '@/components/ui/input-with-label';
import { PromptBuilder } from '@/components/automation/configuration-panel/components/prompt-builder/prompt-builder';

export default function ExpandedDialog() {
  const { theme } = useTheme();
  const {
    selectedNode,
    openExapandedDialog: textAreaProp,
    setOpenExapandedDialog,
    workflowConfig,
  } = useAutomation();
  const { updateNodeConfiguration, reverseCompileConfiguration } = useAutomationConfiguration();

  // Compute initial value for textarea or bracket component
  const getInitialValue = () => {
    if (!selectedNode || !workflowConfig || !textAreaProp) return textAreaProp?.default_value || '';
    const nodeId = selectedNode?.component_id?.value;
    const nodeConfig = workflowConfig.config?.[nodeId] || workflowConfig.triggers?.[nodeId];
    if (!nodeConfig) return textAreaProp.default_value || '';
    const compiled = reverseCompileConfiguration(selectedNode, nodeConfig);
    if (textAreaProp.type === 'extendable_component_by_bracket') {
      return compiled?.[textAreaProp.id] || [];
    }
    return compiled?.[textAreaProp.id] ?? (textAreaProp.default_value || '');
  };

  const [textValue, setTextValue] = useState(getInitialValue());
  const [isFormValid, setIsFormValid] = useState(!textAreaProp?.is_required || !!getInitialValue());

  // Sync value with changes in node/config/prop
  useEffect(() => {
    const newValue = getInitialValue();
    setTextValue(newValue);
    setIsFormValid(
      !textAreaProp?.is_required || (Array.isArray(newValue) ? newValue.length > 0 : !!newValue)
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedNode?.component_id?.value, textAreaProp, workflowConfig]);

  const handleClose = () => setOpenExapandedDialog(null);

  const handleSave = () => {
    if (!textAreaProp) return handleClose();
    const nodeId = selectedNode?.component_id?.value;
    if (!workflowConfig || !nodeId) return handleClose();
    const nodeConfig = workflowConfig.config?.[nodeId] || workflowConfig.triggers?.[nodeId];
    const currentValues = nodeConfig ? reverseCompileConfiguration(selectedNode, nodeConfig) : {};
    const mergedValues = {
      ...currentValues,
      [textAreaProp.id]: textValue,
    };
    updateNodeConfiguration(nodeId, {
      nodeData: selectedNode,
      values: mergedValues,
    });
    handleClose();
  };

  return (
    <AlertDialog open={!!textAreaProp}>
      <AlertDialogContent
        overlayClassName="bg-black/20"
        className="p-0 bg-background-second w-[90vw] max-w-[1200px] aspect-[2/1] max-h-[600px]"
      >
        <div className="flex flex-col h-full w-full">
          {/* Header */}
          <div className="flex items-center justify-between p-2">
            <AlertDialogTitle className="text-lg text-gray-900 flex items-center gap-2 font-semibold">
              {selectedNode?.icon && (
                <Image
                  src={
                    theme === 'dark'
                      ? selectedNode.icon.dark || '/placeholder.svg'
                      : selectedNode.icon.light || '/placeholder.svg'
                  }
                  alt="Node icon"
                  width={20}
                  height={20}
                  className="w-5 h-5"
                />
              )}
              {textAreaProp?.label ||
                selectedNode?.component_name?.default_value ||
                'Configuration'}
            </AlertDialogTitle>
            <button className="text-gray-900" onClick={handleClose} aria-label="Close">
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Body */}
          <div className="px-4 pb-4 pt-1 flex-1 overflow-auto">
            {textAreaProp ? (
              textAreaProp.type === 'extendable_component_by_bracket' ? (
                <PromptBuilder
                  property={{ ...textAreaProp, label: null }}
                  hideLabel={true}
                  className="h-full"
                  onChange={(values: any[]) => {
                    setTextValue(values);
                    setIsFormValid(
                      !textAreaProp?.is_required ||
                        (Array.isArray(values) ? values.length > 0 : !!values)
                    );
                  }}
                  initialConnectors={Array.isArray(textValue) ? textValue : []}
                  isExandedDialog={true}
                />
              ) : (
                <InputWithLabel
                  className="h-full"
                  label={''}
                  type="textarea"
                  placeholder={textAreaProp.default_value}
                  value={textValue}
                  onChange={val => {
                    setTextValue(val);
                    setIsFormValid(!textAreaProp?.is_required || !!val.trim());
                  }}
                />
              )
            ) : (
              <div className="text-gray-500">No text area field available for this node.</div>
            )}
          </div>

          {/* Footer */}
          <AlertDialogFooter className="px-6 py-4">
            <Button
              variant="ghost"
              onClick={handleClose}
              className="hover:bg-background-hover text-gray-500"
            >
              Cancel
            </Button>
            <Button disabled={!isFormValid} onClick={handleSave} className="ml-2">
              Save
            </Button>
          </AlertDialogFooter>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
