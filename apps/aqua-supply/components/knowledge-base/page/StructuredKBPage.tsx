import { Button } from '@/components/ui/button';
import InputWithLabel, { InputType } from '@/components/ui/input-with-label';
import { Label } from '@/components/ui/label';
import { Step, StepBody, StepFooter, Stepper, StepTitle } from '@/components/ui/stepper';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { useKnowledgeBase } from '@/contexts/knowledge-base-context';
import { KBLoader } from '@/pages/dashboard/knowledge-base/[knowledge_base]';
import { Check, Info } from 'lucide-react';
import Image from 'next/image';
import { useRouter } from 'next/router';
import { useEffect, useState } from 'react';
import CloseButton from './CloseButton';
import TablesSelector from './TableSelector';

export const StructuredKnowledgeBasePage = () => {
  const [activeStep, setActiveStep] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const router = useRouter();
  const {
    dataSource,
    engneList,
    handleDBEngineChange,
    onConfigChange,
    configValue,
    handleTestConnection,
    isEngineListLoading,
    isTesting,
    connectionTestSuccess,
    handleSaveDBCredentials,
    isDBEngineSaving,
    handleListDBEngineTables,
    isDBTablesSaving,
    handleSaveSelectedDBTables,
    isDBTablesLoading,
    knowledgebaseData,
    allTableState,
    refetchSelectedDBTables,
  } = useKnowledgeBase();

  const handleGoBack = () => {
    router.push('/dashboard/knowledge-base');
  };

  useEffect(() => {
    setIsLoading(true);
    if (knowledgebaseData?.db_structure_id) {
      setIsLoading(false);
      router.push(`/dashboard/knowledge-base/${knowledgebaseData?.id}/canvas`);
      return;
    }
    if (knowledgebaseData?.db_engine_credential_id && !knowledgebaseData?.db_structure_id) {
      setIsLoading(false);
      handleListDBEngineTables(knowledgebaseData?.db_engine_credential_id);
      refetchSelectedDBTables();
      setActiveStep(2);
      return;
    }
    if (knowledgebaseData?.id) {
      setIsLoading(false);
      setActiveStep(0);
      return;
    }
    setIsLoading(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (isLoading) {
    return <KBLoader />;
  }

  return (
    <>
      <>
        <CloseButton onClose={handleGoBack} />

        <div className="px-6 py-16 max-w-[1036px] mx-auto relative">
          <Stepper defaultStep={activeStep} onStepChange={setActiveStep} totalSteps={3}>
            <Step className="flex flex-col h-full">
              <StepTitle>
                <h4 className="text-text font-semibold text-xl leading-7">
                  Connect Your External Knowledge Base
                </h4>
                <div className="dark:text-gray-500 text-gray-700 text-sm mt-2 leading-5">
                  <p className="mb-[6px]">
                    Select your preferred SQL source and start exploring your data with AI-powered
                    insights.
                  </p>
                  <p>Need help? Check our documentation for detailed instructions.</p>
                </div>
              </StepTitle>

              <StepBody className="flex-grow h-[calc(100vh-455px)] w-full">
                <div className="space-y-2">
                  <label className="text-sm font-medium leading-none text-gray-900">
                    Select a Data Source <span className="text-red-500">*</span>{' '}
                    <Info className="inline size-[13px] text-gray-500" />
                  </label>
                  <ToggleGroup
                    type="single"
                    value={dataSource?.id}
                    onValueChange={val => handleDBEngineChange(val)}
                    className="grid grid-cols-1 sm:grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 w-full"
                  >
                    {isEngineListLoading
                      ? new Array(3)
                          .fill(null)
                          .map((_, index) => (
                            <ToggleGroupItem
                              value={`loading-${index}`}
                              key={index}
                              disabled
                              className="animate-pulse h-[56px] rounded-lg bg-muted"
                            />
                          ))
                      : engneList.map(engine => (
                          <ToggleGroupItem
                            key={engine.id}
                            value={engine.id}
                            aria-label={engine.db_engine_name}
                            className="flex items-center text-gray-700 justify-start h-[56px] w-full border rounded-lg text-left shadow-sm hover:bg-accent hover:text-accent-foreground dark:text-accent-foreground [&[data-state=on]]:border-primary bg-gray-50"
                          >
                            <Image
                              src={(engine.manifest['db_image_url'] as string) || '/images/db.svg'}
                              alt={engine.db_engine_name}
                              width={20}
                              height={20}
                            />
                            {engine.db_engine_name}
                            {dataSource?.id === engine.id && (
                              <Check className="ml-auto h-4 w-4 text-primary" />
                            )}
                          </ToggleGroupItem>
                        ))}
                  </ToggleGroup>
                </div>
              </StepBody>

              <StepFooter>
                <Button
                  disabled={Boolean(dataSource === undefined)}
                  onClick={() => setActiveStep(activeStep + 1)}
                >
                  Next
                </Button>
              </StepFooter>
            </Step>

            <Step>
              <StepTitle>
                <h4 className="text-text font-semibold text-xl leading-7">
                  Enter Database Credentials
                </h4>
                <div className="dark:text-gray-500 text-gray-700 text-sm mt-2 leading-5">
                  <p className="mb-[6px]">
                    Provide your database credentials to establish a connection.
                  </p>
                  <p>Need help? Check our documentation for detailed instructions.</p>
                </div>
              </StepTitle>
              <StepBody className="flex-grow">
                <div className="mt-6">
                  {dataSource && (
                    <ToggleGroup
                      type="single"
                      value={dataSource?.id}
                      // onValueChange={val => setDataSource(val)}
                      className="grid grid-cols-1 sm:grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3"
                    >
                      <ToggleGroupItem
                        key={'ds.id'}
                        value={'ds.id'}
                        className="flex items-center text-gray-900 justify-start h-[56px] w-full border rounded-lg text-left shadow-sm hover:bg-accent hover:text-accent-foreground [&[data-state=on]]:border-primary bg-gray-50"
                      >
                        <Image
                          src={(dataSource.manifest['db_image_url'] as string) || '/images/db.svg'}
                          alt={dataSource.db_engine_name}
                          width={20}
                          height={20}
                        />
                        {dataSource.db_engine_name}
                        <Check className="ml-auto h-4 w-4 text-primary" />
                      </ToggleGroupItem>
                    </ToggleGroup>
                  )}
                </div>
                <div className="space-y-2 mt-4">
                  {dataSource?.manifest?.db_connection_config?.map(config => (
                    <InputWithLabel
                      key={config.id}
                      label={config.label}
                      type={config.type as InputType}
                      placeholder={config.tooltip}
                      isRequired={config.is_required === 'true'}
                      pattern={config.regex_validation}
                      onChange={value => onConfigChange(config.id, value)}
                      value={configValue[config.id]}
                    />
                  ))}
                </div>
              </StepBody>
              <StepFooter className=" bottom-[120px] right-0 flex justify-end mx-auto">
                <Button
                  variant="outline"
                  className="border-none"
                  onClick={() => setActiveStep(activeStep - 1)}
                >
                  Back
                </Button>

                {connectionTestSuccess ? (
                  <Button
                    onClick={() => {
                      handleSaveDBCredentials((id: string) => {
                        setActiveStep(activeStep + 1);
                        handleListDBEngineTables(id);
                      });
                    }}
                    isLoading={isDBEngineSaving}
                    disabled={isDBEngineSaving}
                  >
                    Next
                  </Button>
                ) : (
                  <Button onClick={handleTestConnection} isLoading={isTesting} disabled={isTesting}>
                    Test
                  </Button>
                )}
              </StepFooter>
            </Step>
            <Step>
              <StepTitle>
                <h4 className="text-text font-semibold text-xl leading-7">Select Tables</h4>
                <div className="dark:text-gray-500 text-gray-700 text-sm mt-2 leading-5">
                  <p className="mb-[6px]">
                    Choose the tables you want to include in your knowledge base.
                  </p>
                  <p>Need help? Check our documentation for detailed instructions.</p>
                </div>
              </StepTitle>
              <StepBody className="flex-grow min-h-[calc(100vh-455px)]">
                <div className="mt-6">
                  <Label className="text-sm">
                    Tables<span className="text-error">*</span>
                  </Label>
                  <TablesSelector tableState={allTableState} loading={isDBTablesLoading} />
                </div>
              </StepBody>
              <StepFooter className="bottom-[120px] right-0 flex justify-end mx-auto">
                <Button variant="outline" onClick={() => setActiveStep(activeStep - 1)}>
                  Back
                </Button>
                <Button
                  disabled={!allTableState.selectedTables.length || isDBTablesSaving}
                  isLoading={isDBTablesSaving}
                  onClick={() => {
                    handleSaveSelectedDBTables(() => {
                      router.push(
                        `/dashboard/knowledge-base/${router.query.knowledge_base}/canvas`
                      );
                    });
                  }}
                >
                  Save
                </Button>
              </StepFooter>
            </Step>
          </Stepper>
        </div>
      </>
    </>
  );
};
