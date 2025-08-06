import { useState, useRef } from "react";
import { Check } from "lucide-react";
import { useReactFlow } from "@xyflow/react";
import { Button } from "@/components/ui/button";
import { useAutomationConfiguration } from "@/hooks/use-automation-configuration";

interface NodeNameEditorProps {
  nodeId: string;
  initialName: string;
  onSave: (newName: string) => void;
  onCancel: () => void;
  nodeData: any;
}

export function NodeNameEditor({
  nodeId,
  initialName,
  onSave,
  onCancel,
  nodeData,
}: NodeNameEditorProps) {
  const [name, setName] = useState(initialName);
  const inputRef = useRef<HTMLInputElement>(null);
  const { updateNodeConfiguration, updateNodeName } =
    useAutomationConfiguration();
  const { setNodes } = useReactFlow();

  const handleSave = () => {
    if (name.trim()) {
      // Update the node name in the flow
      setNodes((nodes) =>
        nodes.map((node) => {
          if (node.id === nodeId) {
            const newData = { ...node.data };
            if (newData.component_name) {
              newData.component_name = {
                ...newData.component_name,
                default_value: name,
              };
            } else {
              newData.component_name = { default_value: name };
            }
            return {
              ...node,
              data: newData,
            };
          }
          return node;
        })
      );

      // Update configuration with the new name
      updateNodeConfiguration(nodeId, {
        nodeData,
        values: { name },
      });

      updateNodeName(nodeId, name);
      onSave(name);
    } else {
      onCancel();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    e.stopPropagation();
    if (e.key === "Enter") {
      handleSave();
    } else if (e.key === "Escape") {
      onCancel();
    }
  };

  return (
    <div
      className="flex items-center gap-1 max-w-[150px] w-full"
      onClick={(e) => e.stopPropagation()}
    >
      <input
        ref={inputRef}
        type="text"
        value={name}
        onChange={(e) => setName(e.target.value)}
        onKeyDown={handleKeyDown}
        className="text-sm font-medium text-text bg-transparent  px-1 py-0.5 rounded border border-gray-300 outline-none focus:ring-1 focus:ring-primary w-full min-w-0"
        placeholder="Node name"
      />
      <Button
        variant="default"
        size="icon"
        onClick={handleSave}
        className="flex-shrink-0 flex items-center justify-center w-5 h-5 bg-transparent hover:bg-transparent rounded text-white"
      >
        <Check className="w-3 h-3 text-primary" />
      </Button>
    </div>
  );
}
