import { CanvasToolbar } from '@/components/automation/automation-canvas';
import { Progress } from '@/components/ui/progress';
import { useKnowledgeBase } from '@/contexts/knowledge-base-context';
import {
  MageTriggerSectionType,
  PollingProcessType,
  StructuredKBPollingResponse,
  useStructuredKBPolling,
  useDeleteSemantic,
} from '@/hooks/data-fetching/useKnowledgebase';
import useElkLayout from '@/hooks/use-react-flow-elks-layout';
import {
  applyEdgeChanges,
  applyNodeChanges,
  Background,
  OnEdgesChange,
  OnNodesChange,
  ReactFlow,
  useReactFlow,
} from '@xyflow/react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import AIEnhancement from './ai-enhancement';
import {
  default as DbConnectionManyToManyEdge,
  default as DbConnectionManyToOneEdge,
} from './edge/DbConnectionManyToOneEdge';
import DbConnectionOneToManyEdge from './edge/DbConnectionOneToManyEdge';
import DbConnectionOneToOneEdge from './edge/DbConnectionOneToOneEdge';
import EditCategoryDrawer from './edit-schema-drawer';
import EditColumnsDrawer from './edit-column-drawer';
import EditModel from './add-model';
import EditRelationshipDrawer from './edit-relationship-drawer';
import DatabaseSchemaDemo from './table-node';
import { useToast } from '@/hooks/use-toast';
import DeleteDialog from '@/components/ui/deleteDialog';

const nodeTypes = {
  databaseSchema: DatabaseSchemaDemo,
};
const edgeTypes = {
  DbConnectionManyToManyEdge: DbConnectionManyToManyEdge,
  DbConnectionOneToManyEdge: DbConnectionOneToManyEdge,
  DbConnectionOneToOneEdge: DbConnectionOneToOneEdge,
  DbConnectionManyToOneEdge: DbConnectionManyToOneEdge,
};

export default function KnowledgeBaseCanvas() {
  const {
    nodes,
    edges,
    setNodes,
    refetchSemanticAndRelation,
    setEdges,
    setSelectedEdgeId,
    handleExecuteMageTrigger,
    knowledgebaseData,
    handleFetchSelectedDBTables,
  } = useKnowledgeBase();
  const { mutateAsync: deleteSemantic } = useDeleteSemantic();
  const { toast } = useToast();
  const [isPollingEnabled, setIsPollingEnabled] = useState(false);
  const [pollingDone, setPollingDone] = useState(false);
  const [showPollingBar, setShowPollingBar] = useState(false);
  const [multipleDeleteDialog, setMultipleDeleteDialog] = useState(false);
  const [multipleDeleting, setMultipleDeleting] = useState(false);
  const reactFlowInstance = useReactFlow();

  // Listen for focus on nodes event
  useEffect(() => {
    const handleFocusOnNodes = (event: CustomEvent) => {
      const { nodeIds } = event.detail;
      if (nodeIds && nodeIds.length > 0 && reactFlowInstance) {
        // Find the nodes to focus on
        const nodesToFocus = nodes.filter(node => nodeIds.includes(node.id));
        if (nodesToFocus.length > 0) {
          // Focus on the first node, or fit view to show all specified nodes
          if (nodesToFocus.length === 1) {
            reactFlowInstance.setCenter(
              nodesToFocus[0].position.x + (nodesToFocus[0].width || 0) / 2,
              nodesToFocus[0].position.y + (nodesToFocus[0].height || 0) / 2,
              { zoom: 1.2, duration: 800 }
            );
          } else {
            // For multiple nodes, fit view to show all of them
            const nodeElements = nodesToFocus.map(node => ({
              id: node.id,
              position: node.position,
              width: node.width || 200,
              height: node.height || 100,
            }));
            reactFlowInstance.fitView({
              nodes: nodeElements,
              padding: 0.2,
              includeHiddenNodes: false,
              minZoom: 0.5,
              maxZoom: 1.5,
              duration: 800,
            });
          }
        }
      }
    };

    window.addEventListener('focusOnNodes', handleFocusOnNodes as EventListener);
    return () => {
      window.removeEventListener('focusOnNodes', handleFocusOnNodes as EventListener);
    };
  }, [nodes, reactFlowInstance]);

  const dbStructureId = knowledgebaseData.db_structure_id;

  const [pollingData, setPollingData] = useState<Partial<StructuredKBPollingResponse> | undefined>(
    undefined
  );

  useElkLayout();

  useEffect(() => {
    if (dbStructureId) {
      handleFetchSelectedDBTables();
    }
  }, [handleFetchSelectedDBTables, dbStructureId]);

  // trigger ingestion when knowledgebase is loaded
  useEffect(() => {
    if (!knowledgebaseData?.id || pollingDone) return;

    if (
      knowledgebaseData?.table_semantic_status === 'PROCESSED' &&
      knowledgebaseData?.relation_semantic_status === 'PROCESSED' &&
      knowledgebaseData?.vector_indexing_status === 'PROCESSED'
    ) {
      // check if db_structure_id is present
      if (!knowledgebaseData.db_structure_id) {
        return;
      }
      setPollingDone(true);
      return;
    }

    // start polling
    const initializeSemanticAnalysis = async () => {
      setShowPollingBar(true);
      try {
        if (
          knowledgebaseData?.table_semantic_status === 'NOT_STARTED' &&
          knowledgebaseData?.relation_semantic_status === 'NOT_STARTED' &&
          knowledgebaseData?.vector_indexing_status === 'NOT_STARTED'
        ) {
          await handleExecuteMageTrigger(MageTriggerSectionType.INGESTION);
        }
        setIsPollingEnabled(true);
      } catch (error) {
        console.error('Failed to trigger semantic analysis:', error);
        setShowPollingBar(false);
      }
    };

    initializeSemanticAnalysis();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [knowledgebaseData]);

  const { data: pollingResponse } = useStructuredKBPolling({
    db_structure_id: dbStructureId!,
    process_type: PollingProcessType.INGESTION,
    enabled: isPollingEnabled && !!dbStructureId,
  });

  // handle polling
  useEffect(() => {
    const processingData = pollingResponse?.data?.results;
    if (!processingData || !isPollingEnabled) return;

    if (processingData.status === 'PROCESSED') {
      setIsPollingEnabled(false);
      setPollingDone(true);

      // invalidate the cache for the semantic and relation data
      // queryClient.invalidateQueries({ queryKey: ['db_structure_id'] });

      // debounced refetch after a short delay
      setTimeout(() => {
        refetchSemanticAndRelation().then(() => {
          // fit view after data is loaded
          setTimeout(() => {
            if (reactFlowInstance) {
              reactFlowInstance.fitView({ padding: 0.2 });
            }
          }, 2000);
        });
      }, 2000);

      setTimeout(() => {
        setShowPollingBar(false);
      }, 5000);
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
    setNodes,
    setEdges,
    reactFlowInstance,
  ]);

  const onPaneClick = useCallback(() => {
    setSelectedEdgeId(null);
  }, [setSelectedEdgeId]);

  // Memoize nodeTypes and edgeTypes to prevent unnecessary re-renders
  const memoizedNodeTypes = useMemo(() => nodeTypes, []);
  const memoizedEdgeTypes = useMemo(() => edgeTypes, []);
  const selectedNodes = nodes.filter(node => node.selected);

  // Optimized node change handler
  const onNodesChange: OnNodesChange = useCallback(
    changes => {
      // For position changes during drag, update immediately
      if (changes.some(change => change.type === 'position')) {
        // Update position changes immediately during drag
        setNodes((nds: any) => {
          const updatedNodes = applyNodeChanges(changes, nds);
          return updatedNodes;
        });
      } else {
        // For other changes (selection, etc), update immediately
        setNodes((nds: any) => applyNodeChanges(changes, nds));
      }
    },
    [setNodes]
  );

  // Optimized edge change handler
  const onEdgesChange: OnEdgesChange = useCallback(
    changes => {
      setEdges((eds: any) => applyEdgeChanges(changes, eds));
    },
    [setEdges]
  );

  // progress percentage
  const progressPercentage = useMemo(() => {
    if (!pollingData?.total_analysis_count) return 0;
    return Math.min(
      100,
      Math.round(((pollingData.analyzed_count || 0) / pollingData.total_analysis_count) * 100)
    );
  }, [pollingData]);

  useEffect(() => {
    const handleKeyDown = async (e: KeyboardEvent) => {
      if (e.key === 'Delete' || e.key === 'Backspace') {
        const target = e.target as HTMLElement;

        if (target && target.className.includes('react-flow')) {
          if (!selectedNodes.length) return;
          if (!knowledgebaseData?.db_engine_credential_id || !knowledgebaseData?.id) {
            toast({
              title: 'Error',
              description: 'No knowledge base selected',
              variant: 'destructive',
            });
            return;
          }
          setMultipleDeleteDialog(true);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [nodes, knowledgebaseData, deleteSemantic, toast, selectedNodes]);

  const handleMultipleDeleteSemantic = async () => {
    try {
      if (!knowledgebaseData?.db_engine_credential_id || !knowledgebaseData?.id) {
        return;
      }
      setMultipleDeleting(true);

      const allRelationship = selectedNodes.flatMap(node => node.data?.relationships || []);
      await deleteSemantic({
        ids: selectedNodes.map(node => node.data?.semanticData?.id).join(','),
        db_structure_id:
          knowledgebaseData.db_structure_id || selectedNodes[0].data?.semanticData?.db_structure_id,
        db_engine_credential_id:
          knowledgebaseData.db_engine_credential_id ||
          selectedNodes[0].data?.semanticData?.db_engine_credential_id,
        knowledge_base_id: knowledgebaseData.id,
        db_table_relation_ids: allRelationship.map((el: any) => el?.id).join(',') || '',
      });
      toast({
        title: 'Success',
        description: 'Models deleted successfully',
      });
      setMultipleDeleting(false);
      setMultipleDeleteDialog(false);
    } catch (error) {
      toast({
        title: 'Error while deleting',
        description: (error as Error).message,
        variant: 'destructive',
      });
      setMultipleDeleting(false);
    }
  };
  return (
    <div
      className="h-[calc(100vh-80px)] w-full relative"
      style={{ height: 'calc(100vh - 80px)', width: '100%', position: 'relative' }}
    >
      <div
        className="absolute top-5 left-0 z-[2] w-full flex justify-center pointer-events-none"
        style={{
          position: 'absolute',
          top: '20px',
          left: 0,
          zIndex: 2,
          width: '100%',
          height: '48px',
          display: 'flex',
          justifyContent: 'center',
          pointerEvents: 'none',
        }}
      >
        <div className="pointer-events-auto" style={{ pointerEvents: 'auto' }}>
          <AIEnhancement className="h-12" pollingDone={pollingDone} />
        </div>
      </div>

      {showPollingBar && (
        <div
          className="absolute inset-0 z-[10] w-full flex items-center justify-center"
          style={{
            position: 'absolute',
            inset: 0,
            zIndex: 10,
            width: '100%',
            height: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <div
            className="rounded-lg max-w-md w-full mx-4"
            style={{ borderRadius: '8px', maxWidth: '28rem', width: '100%', margin: '0 1rem' }}
          >
            <Progress value={progressPercentage} className="h-2" />
            <div
              className="flex justify-end mt-2 text-xs text-gray-500"
              style={{
                display: 'flex',
                justifyContent: 'flex-end',
                marginTop: '0.5rem',
                fontSize: '0.75rem',
                color: '#6b7280',
              }}
            >
              {pollingData ? (
                <span>
                  Loading models ({pollingData?.analyzed_count || 0}/
                  {pollingData?.total_analysis_count || 0})...
                </span>
              ) : (
                <span>Loading models...</span>
              )}
            </div>
          </div>
        </div>
      )}
      <DeleteDialog
        tableContentName="Model"
        nameToDelete={''}
        isDeleteDialogOpen={multipleDeleteDialog}
        setIsDeleteDialogOpen={setMultipleDeleteDialog}
        isDeleting={multipleDeleting}
        handleDelete={handleMultipleDeleteSemantic}
      />
      <EditCategoryDrawer />
      <EditColumnsDrawer />
      <EditModel />
      <EditRelationshipDrawer />
      <ReactFlow
        nodes={pollingDone ? nodes : undefined}
        edges={pollingDone ? edges : undefined}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        nodeTypes={memoizedNodeTypes}
        edgeTypes={memoizedEdgeTypes}
        onPaneClick={onPaneClick}
        fitView
        minZoom={0.1}
        nodesDraggable={true}
        nodesConnectable={false}
        elementsSelectable={true}
        selectNodesOnDrag={false}
        panOnDrag={true}
        zoomOnScroll={true}
        preventScrolling={true}
        defaultViewport={{ x: 0, y: 0, zoom: 1 }}
        proOptions={{ hideAttribution: true }}
        deleteKeyCode={null} // <-- disables built-in delete behavior
      >
        <Background />
        <CanvasToolbar autoLayout={false} />
      </ReactFlow>
    </div>
  );
}
