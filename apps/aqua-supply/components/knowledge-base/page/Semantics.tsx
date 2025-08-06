import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import CopyDiv from '@/components/ui/copy-div';
import { Label } from '@/components/ui/label';
import { Step, StepBody, StepFooter, Stepper } from '@/components/ui/stepper';
import { BusinessContext, useKnowledgeBase } from '@/contexts/knowledge-base-context';
import {
  BulkUpdateSemantics,
  BulkUpdateType,
  TableSemanticData,
} from '@/hooks/data-fetching/useKnowledgebase';
import { toast } from '@/hooks/use-toast';
import debounce from 'lodash/debounce';
import { Info, TrendingUp } from 'lucide-react';
import { useRouter } from 'next/router';
import { useEffect, useRef, useState } from 'react';
import EditCategory from '../edit-column';
import SemanticInput from '../inputs/semantic-input';
import CloseButton from './CloseButton';
import TablesSelector from './TableSelector';
import StringSvg from '../../../../public/images/knowledgebase/stringSvg';
import IntSvg from '../../../../public/images/knowledgebase/intSvg';
import CalendarSvg from '../../../../public/images/knowledgebase/calendarSvg';

const typeImages: Record<string, React.FC<any>> = {
  UUID: StringSvg,
  INTEGER: IntSvg,
  TIMESTAMP: CalendarSvg,
  BOOLEAN: StringSvg,
  JSON: StringSvg,
  JSONB: StringSvg,
  TEXT: StringSvg,
  VARCHAR: StringSvg,
};

export const DBTypeImage = ({ type }: { type: string }) => {
  // for varchar(1-255)
  const columnType = type.split('(')[0];
  const IconComponent = typeImages[columnType.toUpperCase()];
  if (IconComponent) {
    return <IconComponent width={16} height={16} color="currentColor" className="text-text" />;
  }
  return <span className="w-4 h-4 inline-block" />;
};

export const SemanticsPage = () => {
  const router = useRouter();
  const {
    tableState,
    isSelecedDBTablesLoading,
    handleFetchSelectedDBTables,
    isRefetchingSelectedDBTables,
    handleSaveSelectedSemantics,
    isSemanticAnalysisStatusUpdating,
    relationshipsAndSemanticsData,
    refetchSemanticAndRelation,
    dbStructureId,
    knowledgebaseData,
    handleBulkUpdateSemanticsOrRelations,
  } = useKnowledgeBase();

  const [activeStep, setActiveStep] = useState(0);
  const [showGenerateSematics, setShowGenerateSematics] = useState(false);
  const initialFetchDone = useRef(false);
  const [semanticChanges, setSemanticChanges] = useState<Array<BulkUpdateSemantics>>([]);
  const [isSavingSemantics, setIsSavingSemantics] = useState(false);

  // Create refs for debounced functions
  const semanticChangesDebounced = useRef(
    debounce((updater: (prev: Array<BulkUpdateSemantics>) => Array<BulkUpdateSemantics>) => {
      setSemanticChanges(updater);
    }, 500)
  ).current;

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      semanticChangesDebounced.cancel();
    };
  }, [semanticChangesDebounced]);

  // helper function to extract semantic IDs from table semantic data
  const getSemanticsId = (semantics: TableSemanticData[]) => {
    return semantics.length ? semantics.map(semantic => semantic.id) : [];
  };

  const handleSemanticChange = (changes: BulkUpdateSemantics) => {
    semanticChangesDebounced(prev => {
      const existingIndex = prev.findIndex(change => change.id === changes.id);
      if (existingIndex >= 0) {
        const newChanges = [...prev];
        newChanges[existingIndex] = changes;
        return newChanges;
      }
      return [...prev, changes];
    });
  };
  const handleSaveUpdatedSemantics = () => {
    if (semanticChanges.length === 0) {
      router.back();
      return;
    }
    if (!knowledgebaseData?.db_engine_credential_id || !knowledgebaseData?.id) {
      toast({
        title: 'Error',
        description: 'Knowledge base or database engine credential not found.',
        variant: 'destructive',
      });
      return;
    }
    setIsSavingSemantics(true);
    handleBulkUpdateSemanticsOrRelations({
      data: semanticChanges,
      entity_type: BulkUpdateType.SEMANTICS,
      cb: () => {
        setSemanticChanges([]);
      },
    }).finally(() => {
      router.back();

      setIsSavingSemantics(false);
    });
  };

  useEffect(() => {
    if (dbStructureId) {
      if (!initialFetchDone.current) {
        // refetchSemanticAndRelation().then(() => {
        initialFetchDone.current = true;
        // });
      }
      handleFetchSelectedDBTables();
    }
  }, [dbStructureId, handleFetchSelectedDBTables, refetchSemanticAndRelation]);

  // Get the latest columns for a semantic from semanticChanges if available
  const getLatestColumns = (semanticId: string) => {
    const currentChanges = semanticChanges.find(change => change.id === semanticId);
    if (currentChanges) {
      return currentChanges.db_table_semantic.columns;
    }
    return (
      relationshipsAndSemanticsData?.db_table_semantic_data?.find(s => s.id === semanticId)
        ?.db_table_semantic.columns || []
    );
  };

  if (!dbStructureId) {
    return (
      <div className="flex-1 mt-8 p-6 max-w-[1036px] mx-auto relative">
        <div className="flex flex-col items-center justify-center h-64">
          <h4 className="font-semibold text-xl leading-7 mb-4">No Database Structure Found</h4>
          <p className="text-gray-700 text-sm">Please set up database structure first.</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <CloseButton onClose={() => router.back()} />

      <div className="flex-1 mt-8 p-6 max-w-[1036px] mx-auto relative">
        <div>
          <h4 className="text-text font-semibold text-xl leading-7">Add Semantics</h4>
          <div className="text-gray-700 text-sm mt-2 leading-5">
            <p className="mb-[6px]">
              Clear semantics improve data interpretation and lead to more accurate queries.
            </p>
            <p>Need help? Check our documentation for detailed instructions.</p>
          </div>
        </div>
        <Stepper
          showHeader={false}
          defaultStep={activeStep}
          onStepChange={setActiveStep}
          totalSteps={2}
        >
          <Step className="flex flex-col h-full">
            <StepBody className="-mt-3 flex-grow">
              <Label className="text-sm">
                Tables<span className="text-error">*</span>
              </Label>
              <TablesSelector
                tableState={tableState}
                max={50}
                loading={isSelecedDBTablesLoading || isRefetchingSelectedDBTables}
              />
            </StepBody>

            <StepFooter>
              <Button
                disabled={
                  tableState.selectedTables.length === 0 || isSemanticAnalysisStatusUpdating
                }
                isLoading={isSemanticAnalysisStatusUpdating}
                onClick={() => {
                  setShowGenerateSematics(false);
                  handleSaveSelectedSemantics(() => {
                    setActiveStep(activeStep + 1);
                  });
                }}
              >
                Next
              </Button>
            </StepFooter>
          </Step>
          <Step className="flex flex-col">
            <StepBody className="-mt-3 flex-grow ">
              <Label className="text-sm">
                Business Context<span className="text-error">*</span>
                <Info className="inline text-gray-500 ml-1 size-4" />
              </Label>
              <div className="mt-1.5 space-y-3">
                <SemanticInput setShowGenerateSematics={setShowGenerateSematics} />
              </div>
              <div className="mt-3">
                <div className="border border-gray-200 rounded-md px-4">
                  <Accordion
                    type="single"
                    collapsible
                    value={!showGenerateSematics ? 'item-1' : undefined}
                  >
                    <AccordionItem value="item-1" className="border-none">
                      <AccordionTrigger className="hover:no-underline text-sm text-gray-900 data-[state=open]:!pb-4 !h-[46px]">
                        Business Context Examples
                      </AccordionTrigger>
                      <AccordionContent className="-mt-4">
                        {BusinessContext.map((business, index) => (
                          <CopyDiv
                            key={index}
                            title={business?.title}
                            content={business?.context}
                            icon={<TrendingUp className="size-4 text-gray-500" />}
                          />
                        ))}
                      </AccordionContent>
                    </AccordionItem>
                  </Accordion>
                </div>
              </div>

              {showGenerateSematics &&
                relationshipsAndSemanticsData?.db_table_semantic_data &&
                relationshipsAndSemanticsData.db_table_semantic_data.length > 0 && (
                  <div className="mt-5">
                    <Label className="text-sm">Generated Semantics</Label>
                    <div className="mt-3 gap-2 space-y-8">
                      <Accordion
                        type="multiple"
                        defaultValue={getSemanticsId(
                          relationshipsAndSemanticsData?.db_table_semantic_data || []
                        )}
                      >
                        {relationshipsAndSemanticsData?.db_table_semantic_data
                          ?.filter(el => el?.is_semantic_analyzed)
                          .map((semantic, index) => (
                            <AccordionItem
                              key={semantic.id}
                              value={semantic.id}
                              className="border-none bg-gray-50 px-3 rounded-md mb-4"
                            >
                              <AccordionTrigger className="hover:no-underline text-sm text-gray-900 data-[state=open]:!pb-4 !h-[46px] data-[state=open]:border-b">
                                <div className="flex justify-between items-center w-full mr-4">
                                  <span>{semantic.db_table_semantic.id}</span>
                                  <span className="text-gray-500">
                                    columns({getLatestColumns(semantic.id).length})
                                  </span>
                                </div>
                              </AccordionTrigger>
                              <AccordionContent className="pt-2 space-y-2">
                                <EditCategory
                                  key={index}
                                  title={semantic.db_table_semantic.id}
                                  description={semantic.db_table_semantic.properties.description}
                                  alias={semantic.db_table_semantic.properties.alias}
                                  columns={getLatestColumns(semantic.id)}
                                  semanticId={semantic.id}
                                  dbName={semantic.db_name}
                                  dbSchema={semantic.db_schema}
                                  dbTableName={semantic.db_table_name}
                                  onChange={handleSemanticChange}
                                  displayMode={semantic.display_mode}
                                />
                              </AccordionContent>
                            </AccordionItem>
                          ))}
                      </Accordion>
                    </div>
                  </div>
                )}
            </StepBody>

            <StepFooter>
              <Button
                variant="ghost"
                className="border-none"
                onClick={() => setActiveStep(activeStep - 1)}
              >
                Back
              </Button>
              <Button
                disabled={
                  (!showGenerateSematics &&
                    !(
                      relationshipsAndSemanticsData?.db_table_semantic_data &&
                      relationshipsAndSemanticsData.db_table_semantic_data.length > 0
                    )) ||
                  isSavingSemantics
                }
                isLoading={isSavingSemantics}
                onClick={handleSaveUpdatedSemantics}
              >
                Save
              </Button>
            </StepFooter>
          </Step>
        </Stepper>
      </div>
    </>
  );
};
