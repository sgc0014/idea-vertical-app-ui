import { Button } from '@/components/ui/button';
import { Dialog, DialogClose, DialogContent, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { useKnowledgeBase } from '@/contexts/knowledge-base-context';
import {
  BulkUpdateRelation,
  BulkUpdateSemantics,
  BulkUpdateType,
  useBulkDeleteRelationships,
} from '@/hooks/data-fetching/useKnowledgebase';
import debounce from 'lodash/debounce';
import { Database, Trash2, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import EditColumn from '../../edit-column';
import { RelationshipRow } from '../../page/Relationships';
import { toast } from '@/hooks/use-toast';
import DeleteDialog from '@/components/ui/deleteDialog';
import RelationshipTableHeader from '../../page/RelationshipTableHeader';
import { cn } from '@/lib/utils';
import { Tooltip } from '@/components/ui/tooltip';

// Types for better type safety
interface Column {
  name: string;
  [key: string]: any;
}

interface SampleDataSectionProps {
  selectedSemanticData: any;
  selectedSchemaNode: any;
  sampleData: Record<string, any[]>;
  isSampleDataLoading: boolean;
  knowledgebaseData: any;
  handleGetSampleData: (params: any) => void;
}

// Helper function to check if sample data exists
const hasSampleData = (
  selectedSemanticData: any,
  selectedSchemaNode: any,
  sampleData: Record<string, any[]>
): boolean => {
  const semanticId = selectedSchemaNode?.semanticData?.id;
  const hasSemanticSampleData = selectedSemanticData?.sample_data?.length > 0;
  const hasSampleDataForNode = sampleData[semanticId]?.length > 0;

  return hasSemanticSampleData || hasSampleDataForNode;
};

// Helper function to get the actual sample data to display
const getDisplaySampleData = (
  selectedSemanticData: any,
  selectedSchemaNode: any,
  sampleData: Record<string, any[]>
): any[] => {
  const semanticId = selectedSchemaNode?.semanticData?.id;

  // Priority: sampleData from API, then semanticData.sample_data
  if (sampleData[semanticId]?.length > 0) {
    return sampleData[semanticId];
  }

  if (selectedSemanticData?.sample_data?.length > 0) {
    return selectedSemanticData.sample_data;
  }

  return [];
};

// Sample Data Section Component
const SampleDataSection: React.FC<SampleDataSectionProps> = ({
  selectedSemanticData,
  selectedSchemaNode,
  sampleData,
  isSampleDataLoading,
  knowledgebaseData,
  handleGetSampleData,
}) => {
  const hasData = hasSampleData(selectedSemanticData, selectedSchemaNode, sampleData);
  const displayData = getDisplaySampleData(selectedSemanticData, selectedSchemaNode, sampleData);
  const columns: Column[] = selectedSemanticData?.db_table_semantic?.columns || [];

  const handlePreviewClick = () => {
    if (!selectedSchemaNode?.semanticData?.id || !selectedSemanticData?.db_table_name) {
      return;
    }

    handleGetSampleData({
      db_table_semantic_id: selectedSchemaNode.semanticData.id,
      db_engine_credential_id: knowledgebaseData.db_engine_credential_id as string,
      db_name: selectedSchemaNode.semanticData.db_name,
      db_table_name: selectedSemanticData.db_table_name as string,
      db_schema: selectedSemanticData.db_schema || null,
      limit: 5,
    });
  };

  if (hasData && displayData.length > 0) {
    return (
      <div className="relative mt-2">
        <div className="border border-gray-200 rounded-md overflow-hidden">
          {/* Table Header */}
          <div className="bg-background-first border-b">
            <div className="flex gap-6 px-4 items-center p-4 text-gray-900">
              {columns.map((column: Column) => (
                <p
                  className="flex-1 font-medium text-gray-700 truncate"
                  key={column.name}
                  title={column.name}
                >
                  {column.name}
                </p>
              ))}
            </div>
          </div>

          {/* Table Body */}
          <div className="max-h-[134px] overflow-y-auto">
            {displayData.map((data: Record<string, any>, rowIndex: number) => (
              <div
                key={`row-${rowIndex}`}
                className="flex gap-6 px-4 items-center p-4 text-gray-900 border-b border-gray-100 last:border-b-0"
              >
                {columns.map((column: Column) => {
                  const cellValue = data[column?.name];

                  // Handle different data types
                  let displayValue = '';
                  if (cellValue !== null && cellValue !== undefined) {
                    if (typeof cellValue === 'string') {
                      displayValue = cellValue;
                    } else if (typeof cellValue === 'number' || typeof cellValue === 'boolean') {
                      displayValue = String(cellValue);
                    } else if (Array.isArray(cellValue)) {
                      displayValue = cellValue.length > 0 ? JSON.stringify(cellValue) : '[]';
                    } else if (typeof cellValue === 'object') {
                      displayValue =
                        Object.keys(cellValue).length > 0 ? JSON.stringify(cellValue) : '{}';
                    } else {
                      displayValue = String(cellValue);
                    }
                  }

                  return (
                    <div key={`${rowIndex}-${column?.name}`} className="flex-1 truncate">
                      <Tooltip message={displayValue}>
                        <p className="inline-flex max-w-full text-sm text-gray-700 truncate">
                          {displayValue}
                        </p>
                      </Tooltip>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative mt-2">
      <Button
        className="text-sm font-normal text-text h-9 hover:bg-background-hover bg-[#EEEFF2] dark:bg-background-first"
        variant="default"
        disabled={
          isSampleDataLoading ||
          !selectedSchemaNode?.semanticData?.id ||
          !selectedSemanticData?.db_table_name
        }
        isLoading={isSampleDataLoading}
        onClick={handlePreviewClick}
      >
        Preview 5 Rows
      </Button>
    </div>
  );
};

function EditSchemaDrawer() {
  const {
    openSchemaDrawer,
    setOpenSchemaDrawer,
    relationshipsAndSemanticsData,
    selectedSchemaNode,
    setSelectedSchemaNode,
    selectedSemanticData,
    setSelectedSemanticData,
    setOpenColumnDrawer,
    handleBulkUpdateSemanticsOrRelations,
    isBulkUpdatingSemanticsOrRelations,
    knowledgebaseData,
    handleGetSampleData,
    isSampleDataLoading,
    sampleData,
  } = useKnowledgeBase();
  const [semanticChanges, setSemanticChanges] = useState<BulkUpdateSemantics | null>(null);
  const [relationshipChanges, setRelationshipChanges] = useState<
    Record<string, BulkUpdateRelation>
  >({});
  // Create refs for debounced functions
  const semanticChangesDebounced = useRef(
    debounce((updater: (prev: BulkUpdateSemantics | null) => BulkUpdateSemantics | null) => {
      setSemanticChanges(updater);
    }, 500)
  ).current;

  const relationshipChangesDebounced = useRef(
    debounce(
      (
        updater: (prev: Record<string, BulkUpdateRelation>) => Record<string, BulkUpdateRelation>
      ) => {
        setRelationshipChanges(updater);
      },
      500
    )
  ).current;

  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const [selectedRelationshipsData, setSelectedRelationshipsData] = useState<string[]>([]);
  const [selectAll, setSelectAll] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [dialogNode, setDialogNode] = useState<HTMLDivElement | null>(null);

  const { mutateAsync: bulkDeleteRelationships, isPending: isDeletingRelationships } =
    useBulkDeleteRelationships();

  useEffect(() => {
    const selectedSemantic = relationshipsAndSemanticsData?.db_table_semantic_data?.find(
      semantic => semantic.id === selectedSchemaNode?.semanticData.id
    );

    const isNewTable = selectedSemanticData?.id !== selectedSemantic?.id;

    if (isNewTable) {
      setSemanticChanges(null);
      setRelationshipChanges({});
    }

    setSelectedSemanticData(selectedSemantic);

    if (isInitialLoad) {
      setIsInitialLoad(false);
    }
  }, [
    relationshipsAndSemanticsData,
    selectedSchemaNode,
    setSelectedSemanticData,
    selectedSemanticData?.id,
    isInitialLoad,
  ]);

  useEffect(() => {
    if (openSchemaDrawer) {
      setIsInitialLoad(true);
      const selectedSemantic = relationshipsAndSemanticsData?.db_table_semantic_data?.find(
        semantic => semantic.id === selectedSchemaNode?.semanticData.id
      );
      setSelectedSemanticData(selectedSemantic);
    }
  }, [
    openSchemaDrawer,
    relationshipsAndSemanticsData,
    selectedSchemaNode,
    setSelectedSemanticData,
  ]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      semanticChangesDebounced.cancel();
      relationshipChangesDebounced.cancel();
    };
  }, [semanticChangesDebounced, relationshipChangesDebounced]);

  const closeColumnDrawer = () => {
    setOpenSchemaDrawer(false);
  };

  const handleSemanticChange = (changes: BulkUpdateSemantics) => {
    semanticChangesDebounced(() => changes);
  };

  const handleRelationshipChange = (relationship: any) => {
    relationshipChangesDebounced(prev => ({
      ...prev,
      [relationship.id]: relationship,
    }));
  };

  // Update semanticChanges state immediately when selectedSemanticData changes
  useEffect(() => {
    if (selectedSemanticData) {
      const initialSemanticChanges: BulkUpdateSemantics = {
        id: selectedSemanticData.id,
        db_table_semantic: {
          id: selectedSemanticData.db_table_semantic.id,
          name: selectedSemanticData.db_table_semantic.name,
          columns: selectedSemanticData.db_table_semantic.columns,
          schema: selectedSemanticData.db_table_semantic.schema,
          properties: {
            description: selectedSemanticData.db_table_semantic.properties.description || '',
            alias: selectedSemanticData.db_table_semantic.properties.alias || '',
            schema: selectedSemanticData.db_table_semantic.properties.schema || '',
            database: selectedSemanticData.db_table_semantic.properties.database || '',
            displayName: selectedSemanticData.db_table_semantic.properties.displayName || '',
          },
          database: selectedSemanticData.db_table_semantic.database,
          primaryKey: selectedSemanticData.db_table_semantic.primaryKey,
        },
        display_mode: selectedSemanticData.display_mode || '',
      };
      setSemanticChanges(initialSemanticChanges);
    }
  }, [selectedSemanticData]);

  const handleSave = async () => {
    const changedRelationshipData =
      Object.values(relationshipChanges).length > 0
        ? Object.values(relationshipChanges)
        : undefined;
    const changedSemanticData = semanticChanges ? Array.of(semanticChanges) : undefined;

    if (!changedSemanticData && !changedRelationshipData) {
      closeColumnDrawer();
      return;
    }

    try {
      await handleBulkUpdateSemanticsOrRelations({
        data: {
          db_table_semantics: changedSemanticData,
          db_table_relations: changedRelationshipData,
        },
        entity_type: BulkUpdateType.SEMANTICS_AND_RELATIONSHIPS,
        cb: () => {
          setRelationshipChanges({});
        },
      });

      if (selectedSemanticData && semanticChanges) {
        const updatedSemanticData = {
          ...selectedSemanticData,
          db_table_semantic: {
            ...selectedSemanticData.db_table_semantic,
            columns: semanticChanges.db_table_semantic.columns,
            properties: {
              ...selectedSemanticData.db_table_semantic.properties,
              description: semanticChanges.db_table_semantic.properties.description,
              displayName: semanticChanges.db_table_semantic.properties.displayName,
              alias: semanticChanges.db_table_semantic.properties.alias,
            },
          },
        };
        setSelectedSemanticData(updatedSemanticData);
      }
    } catch (error) {
      console.error('Failed to save changes:', error);
    }

    closeColumnDrawer();
  };

  // Get the latest columns from semanticChanges if available
  const getLatestColumns = () => {
    if (semanticChanges?.db_table_semantic?.columns) {
      return semanticChanges.db_table_semantic.columns;
    }

    return selectedSemanticData?.db_table_semantic?.columns || [];
  };

  // Find relationships for the selected schema node
  const selectedRelationships = selectedSchemaNode?.relationships;

  const handleSelectRelationship = useCallback(
    (relationshipId: string, checked: boolean) => {
      setSelectedRelationshipsData(prevSelected => {
        let newSelected: string[];

        if (checked) {
          newSelected = [...prevSelected, relationshipId];
        } else {
          newSelected = prevSelected.filter(id => id !== relationshipId);
        }

        if (
          selectedRelationships &&
          selectedRelationships.length > 0 &&
          newSelected.length === selectedRelationships?.length
        ) {
          setSelectAll(true);
        } else {
          setSelectAll(false);
        }

        return newSelected;
      });
    },
    [selectedRelationships, setSelectAll]
  );

  const handleSelectAll = useCallback(
    (checked: boolean) => {
      setSelectAll(checked);
      if (checked) {
        const allIds = selectedRelationships?.map(relationship => relationship.id) || [];
        setSelectedRelationshipsData(allIds);
      } else {
        setSelectedRelationshipsData([]);
      }
    },
    [selectedRelationships]
  );

  const handleBulkDeleteRelationships = useCallback(async () => {
    try {
      if (selectedRelationshipsData.length === 0 || !knowledgebaseData.db_structure_id) {
        toast({
          title: 'No Relationships Selected',
          description: 'Please select relationships to delete.',
          variant: 'destructive',
        });
        return;
      }
      await bulkDeleteRelationships({
        db_structure_id: knowledgebaseData.db_structure_id,
        relationshipIDs: selectedRelationshipsData,
      });
      setSelectedRelationshipsData([]);
      setDeleteDialogOpen(false);
      setSelectAll(false);
      setSelectedSchemaNode(prev => {
        if (!prev) return prev;
        return {
          ...prev,
          relationships: prev.relationships.filter(
            relationship => !selectedRelationshipsData.includes(relationship.id)
          ),
        };
      });
      toast({
        title: 'Relationships Deleted',
        description: `${selectedRelationshipsData.length} relationships have been deleted.`,
        variant: 'default',
      });
    } catch {
      toast({
        title: 'Error',
        description: 'Failed to delete relationships.',
        variant: 'destructive',
      });
    }
  }, [
    bulkDeleteRelationships,
    knowledgebaseData.db_structure_id,
    selectedRelationshipsData,
    setSelectedSchemaNode,
  ]);

  if (!selectedSchemaNode) {
    return null;
  }

  const enableEditColumn = () => {
    setOpenColumnDrawer(true);
  };

  const handleDialogOpenChange = (open: boolean) => {
    setOpenSchemaDrawer(open);
  };
  return (
    <Dialog open={openSchemaDrawer} onOpenChange={handleDialogOpenChange}>
      <DialogContent ref={setDialogNode} size="lg" className="pb-0" hasClose={false}>
        <DeleteDialog
          tableContentName={selectedRelationshipsData.length > 1 ? 'Relationships' : 'Relationship'}
          customMessage={`This will permanently delete ${selectedRelationshipsData.length} Relationships and cannot be recovered.`}
          isDeleteDialogOpen={deleteDialogOpen}
          setIsDeleteDialogOpen={setDeleteDialogOpen}
          isDeleting={isDeletingRelationships}
          handleDelete={handleBulkDeleteRelationships}
        />
        <div>
          <div className="flex justify-between mb-3">
            <div className="flex items-center gap-2 mb-2">
              <Database className="h-5 w-5 text-gray-900" />
              <p className="dark:text-white">{selectedSchemaNode?.label}</p>
            </div>
            <DialogClose asChild>
              <Button variant="icon_ghost" size="icon_small">
                <X />
              </Button>
            </DialogClose>
          </div>
          <div>
            {selectedSemanticData && (
              <div className="mb-1">
                <EditColumn
                  key={`semantic-${selectedSemanticData.id}`}
                  title={selectedSemanticData.db_table_semantic.id}
                  description={
                    semanticChanges?.db_table_semantic.properties.description ||
                    selectedSemanticData.db_table_semantic.properties.description ||
                    ''
                  }
                  alias={
                    semanticChanges?.db_table_semantic.properties.alias ||
                    selectedSemanticData.db_table_semantic.properties.alias ||
                    ''
                  }
                  displayMode={
                    selectedSemanticData?.display_mode || semanticChanges?.display_mode || ''
                  }
                  columns={getLatestColumns()}
                  semanticId={selectedSemanticData.id}
                  dbName={selectedSemanticData.db_name}
                  dbSchema={selectedSemanticData.db_schema}
                  dbTableName={selectedSemanticData.db_table_name}
                  onChange={handleSemanticChange}
                  enableEditColumn={enableEditColumn}
                />
              </div>
            )}

            <div className="mt-1" />
            {selectedRelationships && !!selectedRelationships.length && (
              <div className="pt-3">
                <div className="flex items-end justify-between">
                  <Label className="text-sm">Relationship ({selectedRelationships.length})</Label>
                  <div>
                    {
                      <Button
                        variant="ghost"
                        size="icon"
                        className={cn(
                          'opacity-0 h-8 w-8 hover:bg-background-hover border border-border bg-automation-action-bg',
                          selectedRelationshipsData.length > 0 && 'opacity-100'
                        )}
                        onClick={() => {
                          setDeleteDialogOpen(true);
                        }}
                        title="Delete Node"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    }
                  </div>
                </div>
                <div className="border border-gray-200 h-full w-full overflow-y-auto relative mt-2">
                  <RelationshipTableHeader
                    selectAll={selectAll}
                    handleSelectAll={handleSelectAll}
                    semanticId={selectedSchemaNode?.semanticData.id}
                  />
                  <div className="max-h-[134px] overflow-y-auto">
                    {dialogNode &&
                      selectedRelationships?.map(relationship => (
                        <RelationshipRow
                          key={relationship.id}
                          relationship={relationship}
                          isSelected={selectedRelationshipsData.includes(relationship.id)}
                          onChange={handleRelationshipChange}
                          onSelectRelationship={handleSelectRelationship}
                          popoverContainer={dialogNode}
                        />
                      ))}
                  </div>
                </div>
              </div>
            )}
            <div className="mt-1" />
            <div className="pt-3">
              <Label className="text-sm">Sample Data</Label>
              <SampleDataSection
                selectedSemanticData={selectedSemanticData}
                selectedSchemaNode={selectedSchemaNode}
                sampleData={sampleData}
                isSampleDataLoading={isSampleDataLoading}
                knowledgebaseData={knowledgebaseData}
                handleGetSampleData={handleGetSampleData}
              />
            </div>
          </div>
        </div>
        <DialogFooter className="justify-end">
          <div className="flex justify-end gap-2">
            <DialogClose asChild>
              <Button variant="ghost">Cancel</Button>
            </DialogClose>
            <Button onClick={handleSave} isLoading={isBulkUpdatingSemanticsOrRelations}>
              Save
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default EditSchemaDrawer;
