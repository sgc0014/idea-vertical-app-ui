import Image from 'next/image';
import { cn } from '@/lib/utils';
import { NodeWrapper } from './node-wrapper';
import { NodeNameEditor } from './node-name-editor';
import { NodeDescription } from './node-description';
import { InputPorts } from './input-ports';
import { Dispatch, SetStateAction } from 'react';

interface ActionNodeContentProps {
  id: string;
  data: any;
  theme: string;
  compiledConfig: any;
  isRenaming: boolean;
  handleNameSave: (newName: string) => void;
  handleNameCancel: () => void;
  setHasDescription: Dispatch<SetStateAction<boolean>>;
  nodeHeight: number;
  inputPorts: any[];
}

export function ActionNodeContent({
  id,
  data,
  theme,
  compiledConfig,
  isRenaming,
  handleNameSave,
  handleNameCancel,
  setHasDescription,
  nodeHeight,
  inputPorts,
}: ActionNodeContentProps) {
  return (
    <div
      className={cn(
        'flex  w-full h-full rounded-[6px] bg-automation-action-bg',
        'flex-col ',
        'py-1'
      )}
    >
      <NodeWrapper nodeId={id} isHandler={data.isHandler}>
        <div className="flex  items-center  gap-2 w-full overflow-hidden">
          {data.icon && (
            <Image
              src={
                theme === 'dark'
                  ? data.icon.dark || '/placeholder.svg'
                  : data.icon.light || '/placeholder.svg'
              }
              className="w-4 h-4 flex-shrink-0"
              alt="Node icon"
              width={16}
              height={16}
            />
          )}
          {isRenaming ? (
            <NodeNameEditor
              nodeId={id}
              initialName={
                compiledConfig?.component_name || data?.component_name?.default_value || ''
              }
              nodeData={data}
              onSave={handleNameSave}
              onCancel={handleNameCancel}
            />
          ) : (
            <span className="text-sm font-medium text-text truncate">
              {compiledConfig?.component_name || data?.component_name?.default_value}
            </span>
          )}
        </div>
      </NodeWrapper>
      <NodeDescription
        descriptionId={data?.description_id || 'description' || 'output_edges'}
        compiledConfig={compiledConfig}
        setHasDescription={setHasDescription}
        nodeHeight={nodeHeight}
      />
      <div className="border-b " />

      <InputPorts id={id} inputPorts={inputPorts} />
    </div>
  );
}
