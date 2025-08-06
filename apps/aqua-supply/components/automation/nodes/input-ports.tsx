import { Handle, Position } from '@xyflow/react';
import { Tooltip } from '@/components/ui/tooltip';
import { ChevronRight } from 'lucide-react';
import React from 'react';
import { useAutomation } from '@/contexts/automation-context';
import { cn } from '@/lib/utils';

interface InputPort {
  id: string;
  label?: string;
  support_data_types?: string[];
}

interface InputPortsProps {
  id: string;
  inputPorts: InputPort[];
  singlePortCenter?: boolean; // If true, single port is centered (for iterate-node)
  absolutePosition?: boolean; // If true, use absolute positioning (for iterate-node)
}

export const InputPorts: React.FC<InputPortsProps> = ({ id, inputPorts }) => {
  const { highlightedHandle, nodes } = useAutomation();

  // Helper to get the source node and its output type from highlightedHandle
  const getSourceOutputType = () => {
    if (!highlightedHandle) return null;
    // Find the source node (the one being dragged)
    const sourceNode = nodes.find(n => n.id === highlightedHandle.nodeId);
    if (!sourceNode || !sourceNode.data || !Array.isArray(sourceNode.data.outputs)) return null;
    const output = sourceNode.data.outputs[0];
    if (!output) return null;
    return output.data_type;
  };

  const sourceOutputType = getSourceOutputType();

  // Helper to check if a port supports the source output type
  const canConnect = (port: InputPort) => {
    if (!sourceOutputType) return false;
    const supported = port.support_data_types || [];
    if (Array.isArray(sourceOutputType)) {
      return sourceOutputType.some((type: string) => supported.includes(type));
    }
    return supported.includes(sourceOutputType);
  };

  if (!inputPorts || inputPorts.length === 0) {
    // If no input ports defined, render the default handle
    return (
      <Tooltip message="Input" side="left" className="z-[9999999]">
        <Handle
          type="target"
          position={Position.Left}
          className="!w-3 !h-3 !rounded-sm !bg-background !border-gray-300 !flex !items-center !justify-center !z-[5]"
        >
          <ChevronRight className="text-gray-500 !z-[5] w-3 h-3" />
        </Handle>
      </Tooltip>
    );
  }

  // Multiple ports
  return (
    <>
      {inputPorts.map(port => {
        const dataTypes = port.support_data_types || ['none'];
        const typeTooltip = (
          <div className="p-2">
            <p className="text-sm flex items-center flex-wrap gap-1">
              Input type:
              {dataTypes.map((type: string, idx: number) => (
                <span
                  key={idx}
                  className="bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-300 py-0.5 px-2 rounded text-xs"
                >
                  {type}
                </span>
              ))}
            </p>
            <p className="text-xs mt-2">Drag and connect compatible output</p>
          </div>
        );
        // Only highlight if this port is the highlighted handle AND it can connect
        const isHighlighted =
          highlightedHandle?.handleId === `${id}-input-${port.id}` && canConnect(port);
        return (
          <Tooltip key={`${id}-input-${port.id}`} message={typeTooltip} side="left">
            <div className={'flex px-3 items-center z-[40] py-1 relative'}>
              <div
                className={
                  'flex items-center text-xs text-text whitespace-nowrap h-auto rounded-[2px] py-[2px]'
                }
                style={{ right: '12px' }}
              >
                {port.label}
              </div>
              <Handle
                type="target"
                id={`${id}-input-${port.id}`}
                position={Position.Left}
                className={cn(
                  '!w-3 !h-3 !rounded-sm !bg-background !border-primary !flex !items-center !justify-center !z-[5]',
                  isHighlighted ? '!border-primary' : '!border-gray-300'
                )}
                isConnectable={true}
                style={{ transform: `translate(-63%,-50%)` }}
              >
                <ChevronRight
                  className={cn(
                    'text-gray-500 !z-[5] w-3 h-3',
                    isHighlighted ? 'text-primary' : 'text-gray-500'
                  )}
                />
              </Handle>
            </div>
          </Tooltip>
        );
      })}
    </>
  );
};
