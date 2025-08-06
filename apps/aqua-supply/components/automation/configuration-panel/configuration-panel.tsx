import { SidePanel } from '@/components/ui/side-panel';
import { ConfigurationForm } from './configuration-form';
import { NodeExecutionStatus, useAutomation } from '@/contexts/automation-context';
import { useTheme } from 'next-themes';
import { useState, useEffect, useRef } from 'react';
import PencilSvg from '../../../public/images/pencilSvg';
import { useAutomationConfiguration } from '@/hooks/use-automation-configuration';
import { Check } from 'lucide-react';
import Image from 'next/image';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PreviewLogsTabs } from './components/PreviewLogsTabs';
import { useComponentActivityDetails } from '@/hooks/data-fetching/useAutomationLogs';
import { useParams } from 'next/navigation';
import DOMPurify from 'dompurify';
import { Tooltip } from '@/components/ui/tooltip';
interface ConfigurationPanelProps {
  isOpen: boolean;
  onClose: () => void;
  showBackdrop?: boolean;
}

export function ConfigurationPanel({
  isOpen,
  onClose,
  showBackdrop = true,
}: ConfigurationPanelProps) {
  const params = useParams();
  const workflowId = params?.automation as string;
  const {
    selectedNode,
    executionId,
    isExecutionRunning,
    nodeExecutionState,
    nodeComponentActivityState,
    setNodeComponentActivityState,
    handleTriggerExecution: originalHandleTriggerExecution,
  } = useAutomation();
  const { theme } = useTheme();
  const [formValues, setFormValues] = useState<Record<string, any>>({});
  const [isFormValid, setIsFormValid] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [selectedTab, setSelectedTab] = useState<'configuration' | 'test' | string>(
    'configuration'
  );
  const [selectedTestTab, setSelectedTestTab] = useState('preview');
  const nameInputRef = useRef<HTMLInputElement>(null);

  const { updateNodeConfiguration } = useAutomationConfiguration();

  const nodeId = selectedNode?.component_id?.value || '';
  const nodeStatusData = nodeExecutionState[nodeId] ?? false;
  const nodeComponentData = nodeComponentActivityState[nodeId] ?? false;
  const enableApi =
    !nodeComponentData &&
    executionId &&
    nodeId &&
    !!nodeStatusData &&
    nodeStatusData?.status === NodeExecutionStatus.PROCESSED;
  const { data: nodeComponentDetails, isLoading } = useComponentActivityDetails(
    executionId || '',
    nodeId,
    enableApi
  );

  useEffect(() => {
    if (
      nodeComponentDetails &&
      nodeComponentDetails.result &&
      nodeComponentDetails.result.status === NodeExecutionStatus.PROCESSED
    ) {
      setNodeComponentActivityState(prevState => ({
        ...prevState,
        [nodeComponentDetails.result.component_id]: {
          ...nodeComponentDetails.result,
        },
      }));
    }
  }, [nodeComponentDetails, setNodeComponentActivityState]);

  const currentNodeNameRef = useRef<string>('');

  useEffect(() => {
    if (selectedNode) {
      const nodeName = selectedNode?.component_name?.default_value;

      if (nodeName && nodeName !== currentNodeNameRef.current) {
        currentNodeNameRef.current = nodeName;

        setFormValues(prevValues => ({
          ...prevValues,
          name: nodeName,
        }));
      }
    }
  }, [selectedNode, selectedNode?.component_name?.default_value]);

  useEffect(() => {
    if (isEditing && nameInputRef.current) {
      nameInputRef.current.focus();
    }
  }, [isEditing]);

  useEffect(() => {
    setFormValues({});
    setIsFormValid(false);
    setIsEditing(false);

    if (selectedNode?.component_name?.default_value) {
      currentNodeNameRef.current = selectedNode.component_name.default_value;
    } else {
      currentNodeNameRef.current = '';
    }
  }, [selectedNode?.component_id?.value, selectedNode?.component_name?.default_value]);

  const handleFormChange = (values: any, isValid: boolean) => {
    setFormValues({ ...formValues, ...values });
    setIsFormValid(isValid);

    if (values.name !== undefined && values.name !== currentNodeNameRef.current) {
      currentNodeNameRef.current = values.name;
    }
  };

  const handleClose = () => {
    // Save the current form values to the node configuration
    updateNodeConfiguration(selectedNode?.component_id?.value, {
      nodeData: selectedNode,
      values: formValues,
    });
    setIsEditing(false);
    onClose();
  };

  const handleTestClick = () => {
    if (!isExecutionRunning) {
      originalHandleTriggerExecution(workflowId, nodeId);
    }
  };
  const dynamicOutputHtmlResponse =
    nodeComponentData.component_checkpoints?.output_value &&
    DOMPurify.sanitize(nodeComponentData.component_checkpoints.output_value);
  return (
    <SidePanel
      isOpen={isOpen}
      onClose={handleClose}
      position="right"
      width="537px"
      // height="85vh"
      hideCloseButton={false}
      showBackdrop={showBackdrop}
      roundedBorders={false}
      className="bg-white dark:bg-background-first sm:mt-14 h-80 md:h-96 lg:h-1/2"
      headerContent={
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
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
              {isEditing ? (
                <div className="flex items-center gap-2">
                  <input
                    ref={nameInputRef}
                    type="text"
                    value={formValues.name || selectedNode?.component_name?.default_value}
                    onChange={e =>
                      handleFormChange({ ...formValues, name: e.target.value }, isFormValid)
                    }
                    className="text-sm text-text font-semibold px-2 py-1 bg-transparent rounded-md border border-border focus:outline-none focus:ring-1 focus:ring-primary"
                    onKeyDown={e => {
                      if (e.key === 'Enter') {
                        setIsEditing(false);
                      }
                    }}
                  />
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => {
                        if (formValues.name?.trim()) {
                          setIsEditing(false);
                        }
                      }}
                      className="hover:bg-background-hover p-1.5 rounded-md"
                    >
                      <Check className="w-4 h-4 text-primary" />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <h2 className="text-md text-text font-semibold">
                    {formValues.name ||
                      selectedNode?.component_name?.default_value ||
                      'Configuration'}
                  </h2>
                  <button
                    className="hover:bg-background-hover p-2 rounded-md"
                    onClick={() => setIsEditing(true)}
                  >
                    <PencilSvg className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>
          {selectedNode?.component_description && (
            <p className="text-sm text-gray-500">{selectedNode?.component_description}</p>
          )}
        </div>
      }
    >
      <div className="flex flex-col h-full">
        <div className="flex-1 overflow-auto">
          <div className="px-4 pb-4 pt-1">
            <Tabs
              value={selectedTab}
              onValueChange={tab => {
                if (tab === 'test') {
                  // Only update configuration if valid and changed
                  if (isFormValid) {
                    updateNodeConfiguration(selectedNode?.component_id?.value, {
                      nodeData: selectedNode,
                      values: formValues,
                    });
                  }
                }
                setSelectedTab(tab);
              }}
              className="w-full"
            >
              <TabsList className="h-[36px] w-full border-b p-0  gap-8 rounded-none justify-start bg-transparent">
                <TabsTrigger
                  value="configuration"
                  className="h-full  text-gray-500 p-0 m-0 text-sm rounded-none border-b border-b-transparent data-[state=active]:border-b-primary data-[state=active]:text-primary   "
                >
                  Configuration
                </TabsTrigger>
                {/* Test Tab with Tooltip if disabled */}
                {!isFormValid ? (
                  <Tooltip
                    message={
                      <p>
                        Please complete the configuration to <br /> continue.
                      </p>
                    }
                    side="bottom"
                  >
                    <div>
                      <TabsTrigger
                        value="test"
                        className="h-full  text-gray-500 p-0 m-0 text-sm rounded-none border-b border-b-transparent data-[state=active]:border-b-primary data-[state=active]:text-primary   "
                        disabled
                        style={{ pointerEvents: 'auto' }}
                      >
                        Test
                      </TabsTrigger>
                    </div>
                  </Tooltip>
                ) : (
                  <TabsTrigger
                    value="test"
                    className="h-full  text-gray-500 p-0 m-0 text-sm rounded-none border-b border-b-transparent data-[state=active]:border-b-primary data-[state=active]:text-primary   "
                  >
                    Test
                  </TabsTrigger>
                )}
              </TabsList>
            </Tabs>
            <div className="pt-3">
              {selectedTab === 'configuration' ? (
                <ConfigurationForm nodeData={selectedNode} onChange={handleFormChange} />
              ) : (
                <div>
                  <PreviewLogsTabs
                    selectedTestTab={selectedTestTab}
                    setSelectedTestTab={setSelectedTestTab}
                    isLoading={isLoading}
                    isExecutionRunning={isExecutionRunning}
                    nodeComponentData={nodeComponentData}
                    dynamicOutputHtmlResponse={dynamicOutputHtmlResponse}
                    handleTestClick={handleTestClick}
                    nodeId={nodeId || ''}
                    executionId={executionId || ''}
                  />
                </div>
              )}
            </div>
          </div>
        </div>

        {/* <div className="border-t border-border p-4 flex justify-end gap-3 bg-background-first mb-6">
          <Button
            variant="ghost"
            onClick={onClose}
            className="hover:bg-background-hover"
          >
            Cancel
          </Button>
          <Button disabled={!isFormValid} onClick={handleClose}>
            Save
          </Button>
        </div> */}
      </div>
    </SidePanel>
  );
}
