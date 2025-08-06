import { Button } from '@/components/ui/button';
import LoadingBar from '@/components/ui/loading-bar';
import { TextareaWithGenerate } from '@/components/ui/textarea-with-generate';
import { useKnowledgeBase } from '@/contexts/knowledge-base-context';
import {
  MageTriggerSectionType,
  PollingProcessType,
  StructuredKBPollingResponse,
  useGetSelectedDBTables,
  useStructuredKBPolling,
} from '@/hooks/data-fetching/useKnowledgebase';
import { cn } from '@/lib/utils';
import { Dispatch, memo, SetStateAction, useEffect, useRef, useState } from 'react';

const SemanticInput = ({
  setShowGenerateSematics,
}: {
  setShowGenerateSematics: Dispatch<SetStateAction<boolean>>;
}) => {
  const hasRefetched = useRef(false);
  const [semantics, setSemantics] = useState('');
  const [isPollingEnabled, setIsPollingEnabled] = useState(false);
  const [pollingStart, setPollingStart] = useState(false);
  const [pollingDone, setPollingDone] = useState(false);

  const {
    knowledgebaseData,
    isDbStructuresUpdating,
    handleUpdateDBStructures,
    handleExecuteMageTrigger,
    isMageTriggerExecuting,
    refetchSemanticAndRelation,
    setRelationshipsAndSemanticsData,
  } = useKnowledgeBase();

  const [pollingData, setPollingData] = useState<Partial<StructuredKBPollingResponse> | undefined>(
    undefined
  );

  const dbStructureId = knowledgebaseData.db_structure_id;
  const { data } = useGetSelectedDBTables(dbStructureId ?? '');
  const contextText = data?.data.results?.business_context ?? '';

  const { data: pollingResponse } = useStructuredKBPolling({
    db_structure_id: dbStructureId || undefined,
    process_type: PollingProcessType.SEMANTIC_ANALYSIS,
    enabled: isPollingEnabled && !!dbStructureId,
  });

  // Prevent unnecessary effect reruns by tracking if polling was already processed
  const wasProcessed = useRef(false);

  useEffect(() => {
    if (contextText && !semantics) {
      setSemantics(contextText);
    }
  }, [contextText, semantics]);

  useEffect(() => {
    const processingData = pollingResponse?.data?.results;
    if (!processingData || !isPollingEnabled) return;

    if (processingData.status === 'PROCESSED' && !wasProcessed.current) {
      wasProcessed.current = true;
      setIsPollingEnabled(false);
      setPollingStart(false);
      setPollingDone(true);

      // Only refetch when polling is complete and we haven't refetched yet
      if (!hasRefetched.current) {
        refetchSemanticAndRelation().then(data => {
          setRelationshipsAndSemanticsData(data?.data?.data?.results);
          setShowGenerateSematics(true);
          hasRefetched.current = true;
        });
      }
      return;
    }

    if (processingData.status === 'FAILED') {
      setIsPollingEnabled(false);
      setPollingStart(false);
      return;
    }

    setPollingData({
      total_analysis_count: processingData.total_analysis_count ?? 0,
      analyzed_count: processingData.analyzed_count ?? 0,
      remaining: processingData.remaining ?? 0,
      status: processingData.status,
    });
  }, [
    pollingResponse,
    isPollingEnabled,
    refetchSemanticAndRelation,
    setShowGenerateSematics,
    setRelationshipsAndSemanticsData,
  ]);

  const resetState = () => {
    setPollingDone(false);
    setPollingData(undefined);
    setIsPollingEnabled(false);
    setPollingStart(false);
    hasRefetched.current = false;
    wasProcessed.current = false;
  };

  const handleClick = async () => {
    if (pollingDone) {
      // reset state for regeneration
      resetState();
      setShowGenerateSematics(false);
      setPollingData(undefined);
      return;
    }

    try {
      await handleUpdateDBStructures({
        business_context: semantics.trim(),
        db_structure_id: dbStructureId!,
        cb: async () => {
          await handleExecuteMageTrigger(MageTriggerSectionType.SEMANTIC_ANALYSIS);
          setPollingStart(true);
          setIsPollingEnabled(true);
        },
      });
    } catch (error) {
      console.error('Error in generating semantics:', error);
    }
  };

  return (
    <>
      <TextareaWithGenerate
        placeholder="This dataset helps to..."
        className="min-h-[100px]"
        value={semantics}
        onChange={e => setSemantics(e.target.value)}
      />
      <div
        className={cn(
          'flex items-center gap-3',
          isDbStructuresUpdating && 'items-end justify-end',
          !pollingStart && 'items-end justify-end',
          pollingData?.status === 'PROCESSED' && 'items-end justify-end'
        )}
      >
        {pollingStart && pollingData?.status !== 'PROCESSED' && (
          <div className="w-full mr-8 space-y-2">
            <LoadingBar
              loading={true}
              endProgress={
                pollingData?.analyzed_count && pollingData?.total_analysis_count
                  ? Math.round(
                      (pollingData.analyzed_count / pollingData.total_analysis_count) * 100
                    )
                  : 95
              }
              className="!mt-0"
            />

            <span className="text-sm justify-end flex text-gray-600 mt-1">
              {pollingData ? (
                <span>
                  Loading semantics ({pollingData?.analyzed_count ?? 0}/
                  {pollingData?.total_analysis_count ?? 0})...
                </span>
              ) : (
                <span>Loading semantics...</span>
              )}
            </span>
          </div>
        )}
        <Button
          className="shrink-0"
          isLoading={isDbStructuresUpdating || isMageTriggerExecuting}
          disabled={
            !semantics.trim() || isDbStructuresUpdating || pollingStart || isMageTriggerExecuting
          }
          onClick={handleClick}
        >
          {pollingDone ? 'Regenerate' : 'Generate'}
        </Button>
      </div>
    </>
  );
};

export default memo(SemanticInput);
