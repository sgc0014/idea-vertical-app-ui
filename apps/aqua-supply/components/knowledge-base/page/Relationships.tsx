import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import LoadingBar from '@/components/ui/loading-bar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useKnowledgeBase } from '@/contexts/knowledge-base-context';
import {
  BulkUpdateRelation,
  BulkUpdateType,
  MageTriggerSectionType,
  PollingProcessType,
  useBulkDeleteRelationships,
  useStructuredKBPolling,
} from '@/hooks/data-fetching/useKnowledgebase';
import { toast } from '@/hooks/use-toast';
import { isEmpty } from 'lodash';
import { Trash2 } from 'lucide-react';
import { useRouter } from 'next/router';
import { memo, useCallback, useEffect, useMemo, useState } from 'react';
import EditRelationship from '../editRelationship';
import CloseButton from './CloseButton';
import { cn } from '@/lib/utils';
import DeleteDialog from '@/components/ui/deleteDialog';
import RelationshipTableHeader from './RelationshipTableHeader';

interface RelationshipChange {
  id: string;
  db_table_relationship: {
    name: string;
    models: string[];
    joinType: string;
    condition: string;
    source_id: string;
    source_column: string;
    target_column: string;
    destination_id: string;
    description: string;
  };
}

export const RelationshipRow = memo(
  ({
    relationship,
    isSelected,
    onChange,
    onSelectRelationship,
    popoverContainer
  }: {
    relationship: any;
    isSelected: boolean;
    onChange: any;
    onSelectRelationship: (id: string, checked: boolean) => void;
    popoverContainer?: HTMLElement | null;
  }) => {
    return (
      <div className="relative border-b px-4 pt-1.5 pb-4 border-gray-200 h-full items-center text-sm">
        <div className="absolute w-12 flex items-center left-2 top-1/2 -translate-y-1/2">
          <Checkbox
            checked={isSelected}
            onCheckedChange={checked => onSelectRelationship(relationship.id, !!checked)}
            className="mx-2 !p-0 !my-0"
          />
        </div>
        <div className="pl-12">
          <EditRelationship popoverContainer={popoverContainer} relationship={relationship} onChange={onChange} className="w-full" />
        </div>
      </div>
    );
  }
);

RelationshipRow.displayName = 'RelationshipRow';

const Relationships = ({ className }: { className?: string }) => {
  const router = useRouter();
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [isPollingEnabled, setIsPollingEnabled] = useState(false);
  const [pollingDone, setPollingDone] = useState(false);
  const [isSavingRelation, setIsSavingRelation] = useState(false);
  const [relationshipChanges, setRelationshipChanges] = useState<
    Record<string, RelationshipChange>
  >({});
  const [selectedRelationships, setSelectedRelationships] = useState<string[]>([]);
  const [selectAll, setSelectAll] = useState(false);

  const {
    handleExecuteMageTrigger,
    knowledgebaseData,
    relationshipsAndSemanticsData,
    handleFetchSelectedDBTables,
    handleBulkUpdateSemanticsOrRelations,
    refetchSemanticAndRelation,
  } = useKnowledgeBase();

  const dbStructureId = knowledgebaseData.db_structure_id;

  const { mutateAsync: bulkDeleteRelationships, isPending: isDeletingRelationships } =
    useBulkDeleteRelationships();

  useEffect(() => {
    if (dbStructureId) {
      handleFetchSelectedDBTables();
    }
  }, [handleFetchSelectedDBTables, dbStructureId]);

  useEffect(() => {
    if (!knowledgebaseData?.db_structure_id || isPollingEnabled) return;
    handleExecuteMageTrigger(MageTriggerSectionType.SEMANTIC_RELATION).then(() => {
      setIsPollingEnabled(true);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [knowledgebaseData]);

  const { data: pollingResponse } = useStructuredKBPolling({
    db_structure_id: dbStructureId || undefined,
    process_type: PollingProcessType.RELATIONSHIP_ANALYSIS,
    enabled: isPollingEnabled,
  });

  useEffect(() => {
    const processingData = pollingResponse?.data?.results;
    if (!processingData || !isPollingEnabled) return;
    if (processingData.status === 'PROCESSED') {
      setIsPollingEnabled(false);
      setPollingDone(true);
      refetchSemanticAndRelation();
      return;
    }
    if (processingData.status === 'FAILED') {
      setIsPollingEnabled(false);
      return;
    }
  }, [pollingResponse, isPollingEnabled, refetchSemanticAndRelation]);

  const filteredRelationships = useMemo(() => {
    return (
      relationshipsAndSemanticsData?.db_table_relationship_data?.filter(
        data => data?.is_ai_generated
      ) || []
    );
  }, [relationshipsAndSemanticsData?.db_table_relationship_data]);

  const handleRelationshipChange = useCallback((relationship: RelationshipChange) => {
    setRelationshipChanges(prev => ({
      ...prev,
      [relationship.id]: relationship,
    }));
  }, []);

  const handleSelectRelationship = useCallback(
    (relationshipId: string, checked: boolean) => {
      if (checked) {
        setSelectedRelationships(prev => [...prev, relationshipId]);
      } else {
        setSelectedRelationships(prev => {
          const newSelected = prev.filter(id => id !== relationshipId);
          if (
            filteredRelationships.length > 0 &&
            newSelected.length === filteredRelationships.length
          ) {
            setSelectAll(true);
          } else {
            setSelectAll(false);
          }
          return newSelected;
        });
      }
    },
    [filteredRelationships]
  );

  const handleSelectAll = useCallback(
    (checked: boolean) => {
      setSelectAll(checked);
      if (checked) {
        const allIds = filteredRelationships.map(relationship => relationship.id) || [];
        setSelectedRelationships(allIds);
      } else {
        setSelectedRelationships([]);
      }
    },
    [filteredRelationships]
  );

  const handleBulkDelete = useCallback(async () => {
    try {
      if (!selectedRelationships.length) return;
      if (selectedRelationships.length === 0 || !knowledgebaseData.db_structure_id) {
        toast({
          title: 'No Relationships Selected',
          description: 'Please select relationships to delete.',
          variant: 'destructive',
        });
        return;
      }
      await bulkDeleteRelationships({
        db_structure_id: knowledgebaseData.db_structure_id,
        relationshipIDs: selectedRelationships,
      });
      setSelectedRelationships([]);
      setDeleteDialogOpen(false);
      setSelectAll(false);
      toast({
        title: 'Relationships Deleted',
        description: `${selectedRelationships.length} relationships have been deleted.`,
        variant: 'default',
      });
    } catch {
      toast({
        title: 'Error',
        description: 'Failed to delete relationships.',
        variant: 'destructive',
      });
    }
  }, [bulkDeleteRelationships, knowledgebaseData.db_structure_id, selectedRelationships]);

  const handleSave = useCallback(() => {
    if (filteredRelationships.length === 0) {
      router.back();
      return;
    }

    if (!dbStructureId || !knowledgebaseData?.db_engine_credential_id || !knowledgebaseData?.id) {
      toast({
        title: 'Error',
        description: 'Knowledge base or database engine credential not found.',
        variant: 'destructive',
      });
      return;
    }

    const changes = Object.values(relationshipChanges).map(change => ({
      ...change,
    })) as BulkUpdateRelation[];
    if (isEmpty(changes) || changes.length === 0) {
      router.back();
      return;
    }

    setIsSavingRelation(true);
    handleBulkUpdateSemanticsOrRelations({
      data: changes,
      entity_type: BulkUpdateType.RELATIONS,
      cb: () => {
        setRelationshipChanges({});
      },
    }).finally(() => {
      setIsSavingRelation(false);
      router.back();
    });
  }, [
    filteredRelationships.length,
    dbStructureId,
    knowledgebaseData?.db_engine_credential_id,
    knowledgebaseData?.id,
    relationshipChanges,
    handleBulkUpdateSemanticsOrRelations,
    router,
  ]);

  return (
    <>
      <DeleteDialog
        tableContentName={selectedRelationships.length > 1 ? 'Relationships' : 'Relationship'}
        customMessage={`This will permanently delete ${selectedRelationships.length} Relationships and cannot be recovered.`}
        isDeleteDialogOpen={deleteDialogOpen}
        setIsDeleteDialogOpen={setDeleteDialogOpen}
        isDeleting={isDeletingRelationships}
        handleDelete={handleBulkDelete}
      />

      <CloseButton onClose={() => router.back()} />
      <div className={cn('flex-1 mt-8 px-6 relative', className)}>
        <div>
          <h4 className="font-semibold text-xl leading-7">Add Relationships</h4>
          <div className="text-gray-700 text-sm mt-2 leading-5">
            <p className="mb-[6px]">
              Clear semantics improve data interpretation and lead to more accurate queries.
            </p>
            <p>Need help? Check our documentation for detailed instructions.</p>
          </div>
        </div>

        {!pollingDone && (
          <div className="w-full mt-4 mr-8 space-y-2">
            <LoadingBar loading={true} endProgress={95} className="!mt-0" />
            <span className="text-sm justify-end flex text-gray-500 mt-1">
              <span>Finding new relationships...</span>
            </span>
          </div>
        )}

        {pollingDone && (
          <div className="mt-6">
            <div className="flex items-center justify-between pb-2 h-12">
              <Label className="text-sm">Generated Relationships</Label>
              <div>
                {selectedRelationships.length > 0 && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 hover:bg-background-hover border border-border bg-automation-action-bg"
                    onClick={() => setDeleteDialogOpen(true)}
                    title="Delete Node"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </div>

            {filteredRelationships.length === 0 ? (
              <div>
                <p className="text-gray-500 text-sm py-4">
                  No relationships found. Please run the relationship analysis to generate new
                  relationships.
                </p>
              </div>
            ) : (
              <div className="border border-gray-200 h-full w-full overflow-y-auto relative">
                <RelationshipTableHeader selectAll={selectAll} handleSelectAll={handleSelectAll} />
                <ScrollArea className="h-[calc(100vh-420px)]">
                  <div>
                    {filteredRelationships.map(relationship => (
                      <RelationshipRow
                        relationship={relationship}
                        key={`${relationship.id}-${relationship.db_table_relationship.source_id}-${relationship.db_table_relationship.destination_id}`}
                        isSelected={selectedRelationships.includes(relationship.id)}
                        onChange={handleRelationshipChange}
                        onSelectRelationship={handleSelectRelationship}
                      />
                    ))}
                  </div>
                </ScrollArea>
              </div>
            )}

            <div className="flex justify-end mt-6">
              <Button onClick={handleSave} isLoading={isSavingRelation} disabled={isSavingRelation}>
                {filteredRelationships.length > 0 ? 'Save' : 'Close'}
              </Button>
            </div>
          </div>
        )}
      </div>
    </>
  );
};

export default Relationships;
