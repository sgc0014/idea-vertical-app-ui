import {
  DatabaseSchemaNode,
  DatabaseSchemaNodeBody,
  DatabaseSchemaNodeHeader,
  DatabaseSchemaTableCell,
  DatabaseSchemaTableRow,
} from '@/components/database-schema-node';
import { LabeledHandle } from '@/components/labeled-handle';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Tooltip } from '@/components/ui/tooltip';
import {
  columnNamePreferenceEnum,
  NodeData,
  useKnowledgeBase,
} from '@/contexts/knowledge-base-context';
import {
  TableRelationshipData,
  useBulkDeleteRelationships,
} from '@/hooks/data-fetching/useKnowledgebase';
import { cn } from '@/lib/utils';
import { Position } from '@xyflow/react';
import { ChevronDown, Database, Plus, Trash2 } from 'lucide-react';
import { memo, useCallback, useMemo, useRef, useState } from 'react';
import { ColumnIcon } from '../ColumnTypeIcon';
import { RelationshipToolbar } from './relationship-toolbar/relationship-toolbar';
import { toast } from '@/hooks/use-toast';

export type DatabaseSchemaNodeData = {
  selected?: boolean;
  data: NodeData;
};

// Helper functions for relationship data
const getRelationshipTooltipMessage = (relationship: TableRelationshipData) => {
  const { destination_id, target_column } = relationship.db_table_relationship;
  return `${destination_id}.${target_column}`;
};

const getRelationshipDisplayText = (relationship: TableRelationshipData) => {
  const { destination_alias, destination_id, destination_column_alias } =
    relationship.db_table_relationship;

  const tableName = destination_alias || destination_id;
  const columnName = destination_column_alias || destination_id;

  return `${tableName}.${columnName}`;
};

// Memoize the icon component to prevent unnecessary re-renders
const ColumnLabel = memo(({ title, type }: { title: string; type: string }) => {
  return (
    <div className="inline-flex gap-2 pr-1">
      <ColumnIcon type={type} />
      <label>
        <p className="text-xs text-gray-900 font-medium">{title}</p>
      </label>
    </div>
  );
});

ColumnLabel.displayName = 'ColumnLabel';

const DatabaseSchema = memo(({ data, selected }: DatabaseSchemaNodeData) => {
  const ref = useRef<HTMLDivElement>(null);
  const scrollareaRef = useRef<HTMLDivElement>(null);
  const {
    setOpenRelationshipDrawer,
    setSelectedSchemaNode,
    handleFetchSelectedDBTables,
    dbStructureId,
    setIsEditColumn,
    setRelationToBeEdited,
    setOpenSchemaDrawer,
    refetchSelectedDBTables,
    setSelectedEdgeId,
  } = useKnowledgeBase();

  const [isExpanded, setIsExpanded] = useState(false);
  // Selection mode for relationships
  const [isSelectingRelationships, setIsSelectingRelationships] = useState(false);
  const [selectedRelationships, setSelectedRelationships] = useState<string[]>([]);
  // Remove selectAll state

  // Compute allSelected and someSelected for select all/indeterminate logic
  const totalRelationships = data.relationships?.length || 0;
  const allSelected = totalRelationships > 0 && selectedRelationships.length === totalRelationships;
  const someSelected =
    selectedRelationships.length > 0 && selectedRelationships.length < totalRelationships;

  // Select/deselect all relationships
  const handleSelectAllRelationship = useCallback(() => {
    if (allSelected) {
      setSelectedRelationships([]); // Deselect all
    } else {
      setSelectedRelationships(data.relationships.map(relationship => relationship.id)); // Select all
    }
  }, [allSelected, data.relationships]);

  const handleRelationshipClick = useCallback(
    (relationToBeEdited?: TableRelationshipData) => {
      setSelectedSchemaNode(data);
      if (dbStructureId) {
        handleFetchSelectedDBTables();
      }

      if (relationToBeEdited) {
        setRelationToBeEdited(relationToBeEdited);
      } else {
        setRelationToBeEdited(null);
      }
      setOpenRelationshipDrawer(true);
    },
    [
      data,
      dbStructureId,
      handleFetchSelectedDBTables,
      setOpenRelationshipDrawer,
      setRelationToBeEdited,
      setSelectedSchemaNode,
    ]
  );

  // Memoize schema rows to prevent unnecessary re-renders
  const schemaRows = useMemo(
    () =>
      data.schema.map(entry => (
        <DatabaseSchemaTableRow
          className="border-none h-7"
          key={'schema-row-' + data.semanticData.id + entry.title}
        >
          <DatabaseSchemaTableCell className="pl-0 pr-6 p-1 font-light">
            <LabeledHandle
              id={entry.title}
              header={
                <ColumnLabel
                  title={
                    data?.semanticData.display_mode === columnNamePreferenceEnum.COLUMN_NAME
                      ? entry.title
                      : entry.alias
                      ? entry.alias
                      : entry.title
                  }
                  type={entry.type}
                />
              }
              type="target"
              position={Position.Left}
              noHandle={true}
            />
          </DatabaseSchemaTableCell>
          <DatabaseSchemaTableCell className="pl-0 pr-6 p-1 font-light ">
            <LabeledHandle
              id={entry.title}
              header={entry.icon ? entry.icon : <></>}
              type="source"
              position={Position.Right}
              noHandle={true}
            />
          </DatabaseSchemaTableCell>
        </DatabaseSchemaTableRow>
      )),
    [data.schema, data.semanticData.id, data.semanticData.display_mode]
  );

  const handleExpand = useCallback(() => {
    // Logic to handle expanding the node can be added here
    setIsExpanded(!isExpanded);
    if (scrollareaRef.current) {
      scrollareaRef.current.style.height = isExpanded ? '332px' : '100%';
    }
  }, [isExpanded]);

  // Toggle selection mode
  const handleToggleSelectMode = useCallback(() => {
    setIsSelectingRelationships(prev => {
      if (prev) setSelectedRelationships([]); // Clear selection when exiting
      return !prev;
    });
  }, []);

  // Select/deselect a relationship
  const handleSelectRelationship = useCallback((id: string) => {
    setSelectedRelationships(prev =>
      prev.includes(id) ? prev.filter(rid => rid !== id) : [...prev, id]
    );
  }, []);
  // Delete selected relationships (call bulkDeleteRelationships)
  const { mutateAsync: bulkDeleteRelationships, isPending: isDeletingRelationships } =
    useBulkDeleteRelationships();
  const handleDeleteSelected = useCallback(async () => {
    if (!selectedRelationships.length || !dbStructureId) return;
    try {
      await bulkDeleteRelationships({
        db_structure_id: dbStructureId,
        relationshipIDs: selectedRelationships,
      });
      setIsSelectingRelationships(false);
      setSelectedRelationships([]);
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
  }, [bulkDeleteRelationships, dbStructureId, selectedRelationships]);

  // Memoize relationship rows to prevent unnecessary re-renders
  const relationshipRows = useMemo(() => {
    return (
      <div className="mx-2 mb-3 !w-[234px]">
        <div className="relative w-full rounded-md border bg-brand-primary/10 px-2 py-1 text-card-foreground">
          <div className="flex flex-row justify-between items-center h-6">
            <p className="text-xs text-gray-700 font-medium">Relationships</p>
            <div className="flex flex-row gap-1 items-center">
              {isSelectingRelationships && selectedRelationships.length > 0 && (
                <Button
                  variant={'default'}
                  size={'icon_small'}
                  className=" bg-white dark:bg-background-hover text-text hover:bg-white h-6"
                  onClick={handleDeleteSelected}
                  disabled={isDeletingRelationships}
                >
                  <Trash2 className="hover:cursor-pointer w-4 h-4 text-error" />
                </Button>
              )}
              {!!data.relationships.length && (
                <Button
                  onClick={handleToggleSelectMode}
                  className="text-xs text-text h-6 bg-[#EEEFF2]"
                  variant={'secondary'}
                  size={'sm'}
                >
                  {isSelectingRelationships ? 'Done' : 'Select'}
                </Button>
              )}

              <Plus
                className="font-semibold hover:cursor-pointer dark:text-white"
                size={'20px'}
                onClick={() => handleRelationshipClick()}
              />
            </div>
          </div>
          {/*Relationships Section*/}
          <div
            className={cn(data.relationships && !!data.relationships.length && 'py-2 space-y-1')}
          >
            {isSelectingRelationships && (
              <div className="w-full !h-7">
                <div className="flex flex-row items-center gap-2 min-w-0">
                  <Checkbox
                    checked={allSelected ? true : someSelected ? 'indeterminate' : false}
                    onCheckedChange={handleSelectAllRelationship}
                    aria-label="Select all relationships"
                    disabled={
                      !data.relationships ||
                      data.relationships.length === 0 ||
                      !isSelectingRelationships
                    }
                  />
                  <p className="text-xs leading-[17px] hover:underline text-gray-500 font-medium truncate">
                    {`Select (${selectedRelationships.length}/${data.relationships.length})`}
                  </p>
                </div>
              </div>
            )}
            {data.relationships &&
              data.relationships.map(relationship => {
                const isSource =
                  data?.semanticData?.db_table_semantic?.id ===
                  relationship.db_table_relationship.source_id;
                const relId = relationship.id;
                const checked = selectedRelationships.includes(relId);
                return (
                  <div
                    onClick={() => {
                      setSelectedEdgeId(relId);
                    }}
                    key={
                      'relationship-' +
                      (isSource
                        ? relationship.db_table_relationship.source_id +
                          relationship.db_table_relationship.destination_id
                        : relationship.db_table_relationship.destination_id +
                          relationship.db_table_relationship.source_id) +
                      relationship.db_table_relationship.condition +
                      relationship.id
                    }
                    className="w-full !h-7"
                  >
                    <LabeledHandle
                      id={
                        isSource
                          ? relationship.db_table_relationship.source_id
                          : relationship.db_table_relationship.destination_id
                      }
                      header={
                        <div className="flex flex-row items-center justify-between w-full">
                          <div className="flex flex-row items-center gap-2 min-w-0">
                            {isSelectingRelationships ? (
                              <Checkbox
                                checked={checked}
                                onCheckedChange={() => handleSelectRelationship(relId)}
                                aria-label="Select relationship"
                              />
                            ) : (
                              <Database className="text-gray-900 !size-3 flex-shrink-0" />
                            )}
                            <Tooltip
                              className="bg-background text-xs dark:text-white text-gray-700 shadow-[0px_2px_10px_0px_rgba(47,43,76,0.2)] font-normal flex items-center"
                              message={getRelationshipTooltipMessage(relationship)}
                              arrowClassName="fill-none"
                            >
                              <p className="text-xs leading-[17px] hover:underline text-gray-900 font-medium truncate">
                                {getRelationshipDisplayText(relationship)}
                              </p>
                            </Tooltip>
                          </div>
                          {!isSelectingRelationships && (
                            <RelationshipToolbar
                              relationship={relationship}
                              handleRelationshipClick={() => handleRelationshipClick(relationship)}
                            />
                          )}
                        </div>
                      }
                      type={isSource ? 'source' : 'target'}
                      position={isSource ? Position.Right : Position.Left}
                    />
                  </div>
                );
              })}
          </div>
        </div>
      </div>
    );
  }, [
    data.relationships,
    data.semanticData?.db_table_semantic?.id,
    handleRelationshipClick,
    isSelectingRelationships,
    selectedRelationships,
    handleSelectRelationship,
    handleDeleteSelected,
    allSelected,
    someSelected,
    handleSelectAllRelationship,
    handleToggleSelectMode,
    isDeletingRelationships,
    setSelectedEdgeId,
  ]);

  const handleDoubleClick = useCallback(async () => {
    setSelectedSchemaNode(data);
    setOpenSchemaDrawer(true);
    setIsEditColumn(false);
    await refetchSelectedDBTables();
  }, [data, refetchSelectedDBTables, setIsEditColumn, setOpenSchemaDrawer, setSelectedSchemaNode]);

  return (
    <div
      ref={ref}
      className="p-0 min-w-[250px] w-[250px] rounded-md !outline-none shadow-soft-1 bg-background"
      onDoubleClick={handleDoubleClick}
      key={`database-schema-node-${data.semanticData.id}`}
    >
      <DatabaseSchemaNode
        className="p-0 !w-[250px] shadow-soft-1 bg-background"
        selected={selected}
      >
        <DatabaseSchemaNodeHeader data={data}>
          {data.semanticData?.db_table_semantic.properties?.alias?.replace('alias:', '') ||
            data.semanticData.db_table_semantic.id ||
            data?.label}
        </DatabaseSchemaNodeHeader>
        <div className="h-fit" ref={scrollareaRef}>
          <div
            className={cn(
              'overflow-clip w-full mb-2',
              isExpanded ? 'h-full' : 'h-[310px]',
              data.schema.length <= 10 && 'overflow-y-hidden h-full'
            )}
          >
            <DatabaseSchemaNodeBody>{schemaRows}</DatabaseSchemaNodeBody>
          </div>
          {data.schema.length > 10 && (
            <div
              className="flex justify-center pb-1 !h-4 items-center hover:cursor-pointer dark:text-white"
              onClick={handleExpand}
            >
              <ChevronDown size={'12px'} className={cn(isExpanded && 'rotate-180')} />
            </div>
          )}
        </div>
        {relationshipRows}
      </DatabaseSchemaNode>
    </div>
  );
});

DatabaseSchema.displayName = 'DatabaseSchema';

export default DatabaseSchema;
