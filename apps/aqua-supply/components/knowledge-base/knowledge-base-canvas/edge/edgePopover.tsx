import { Button } from '@/components/ui/button';
import { relationshipTypeOptions, useKnowledgeBase } from '@/contexts/knowledge-base-context';
import { TableRelationshipData } from '@/hooks/data-fetching/useKnowledgebase';
import { ArrowUp } from 'lucide-react';
import RelationSvg from '../../../../public/images/knowledgebase/relationSvg';
import { useRef, useLayoutEffect, useState, useEffect, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useViewport } from '@xyflow/react';

interface EdgeToolbarProps {
  isVisible: boolean;
  popoverPos: { x: number; y: number };
  relationshipId: string;
}

export function EdgePopover({ isVisible, popoverPos, relationshipId }: EdgeToolbarProps) {
  const {
    relationshipsAndSemanticsData,
    setOpenRelationshipDrawer,
    setSelectedSchemaNode,
    handleFetchSelectedDBTables,
    dbStructureId,
    setRelationToBeEdited,
    nodes,
  } = useKnowledgeBase();
  const { x: viewportX, y: viewportY, zoom } = useViewport();
  const [container, setContainer] = useState<HTMLElement | null>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<{ left: number; top: number }>({ left: 0, top: 0 });

  // Memoize selectedRelation and selectedTable for performance
  const selectedRelation = useMemo(
    () =>
      relationshipsAndSemanticsData?.db_table_relationship_data.find(
        relation => relation.id === relationshipId
      ),
    [relationshipsAndSemanticsData, relationshipId]
  );

  const selectedTable = useMemo(
    () => nodes?.find(node => node.id === selectedRelation?.db_table_relationship?.source_id),
    [nodes, selectedRelation]
  );

  // Find the ReactFlow wrapper to mount the portal inside it
  useEffect(() => {
    const el = document.querySelector('.react-flow') as HTMLElement;
    setContainer(el);
  }, []);

  // Calculate popover position
  useLayoutEffect(() => {
    if (!isVisible || !container) return;

    // Convert ReactFlow coordinates to screen coordinates
    // The popoverPos is already in ReactFlow coordinates, so we need to:
    // 1. Apply the viewport transformation (translation + zoom)
    // 2. Add the container's position relative to the viewport
    const screenX = popoverPos.x * zoom + viewportX;
    const screenY = popoverPos.y * zoom + viewportY;

    const rect = container.getBoundingClientRect();

    setPosition({
      left: screenX + rect.left - 150, // center horizontally (width: 300)
      top: screenY + rect.top - 200, // position above (height: 400)
    });
  }, [isVisible, popoverPos, container, viewportX, viewportY, zoom]);

  const handleRelationshipClick = useCallback(
    (relationToBeEdited?: TableRelationshipData) => {
      setSelectedSchemaNode(selectedTable?.data);
      if (dbStructureId) {
        handleFetchSelectedDBTables();
      }
      setOpenRelationshipDrawer(true);
      setRelationToBeEdited(relationToBeEdited ?? null);
    },
    [
      setSelectedSchemaNode,
      selectedTable,
      dbStructureId,
      handleFetchSelectedDBTables,
      setOpenRelationshipDrawer,
      setRelationToBeEdited,
    ]
  );

  // Memoize style for popover
  const popoverStyle = useMemo(
    () => ({
      position: 'absolute' as const,
      left: position.left,
      top: position.top,
      width: 300,
      height: 400,
      zIndex: 9999,
      pointerEvents: 'auto' as const,
    }),
    [position]
  );

  if (!isVisible || !container) return null;

  // The popover is rendered as a portal above the ReactFlow canvas
  return createPortal(
    <div ref={popoverRef} style={popoverStyle} className="bg-transparent p-3">
      <div className="shadow-soft-1 border bg-background rounded-xl px-3 pb-3 pt-1 font-sans w-full relative">
        {/* Header Section */}
        <div className="flex w-full border-b justify-between items-center h-8 pb-1 mb-3">
          <div className="flex items-center gap-2 justify-between  h-full">
            <RelationSvg
              width={16}
              height={16}
              color="currentColor"
              className="block text-text relative"
            />
            <p className="text-sm text-gray-900 ml-5 font-medium">Relationship</p>
          </div>
          <Button
            variant="ghost"
            className="p-0 size-6 flex-shrink-0 items-center"
            onClick={() => handleRelationshipClick(selectedRelation)}
          >
            <ArrowUp
              style={{ position: 'relative' }}
              className="text-gray-900 relative rotate-45"
              size={20}
              strokeWidth={2}
            />
          </Button>
        </div>

        {/* From/To Section */}
        <div className="grid grid-cols-2 gap-x-4 mb-4">
          <div>
            <p className="text-sm text-gray-900 font-medium mb-1">From</p>
            <p className="text-xs text-gray-700 break-words">{`${selectedRelation?.db_table_relationship?.source_id}.${selectedRelation?.db_table_relationship?.source_column}`}</p>
          </div>
          <div>
            <p className="text-sm text-gray-900 font-medium mb-1">To</p>
            <p className="text-xs text-gray-700 break-words">{`${selectedRelation?.db_table_relationship?.destination_id}.${selectedRelation?.db_table_relationship?.target_column}`}</p>
          </div>
        </div>

        {/* Type Section */}
        <div className="mb-4">
          <p className="text-sm text-gray-900 font-medium mb-1">Type</p>
          <p className="text-xs text-gray-700 break-words">
            {relationshipTypeOptions.find(
              type => type.value === selectedRelation?.db_table_relationship?.joinType
            )?.label || ''}
          </p>
        </div>

        {/* Description Section */}
        <div>
          <p className="text-sm text-gray-900 font-medium mb-1">Description</p>
          <p className="text-xs text-gray-700 leading-relaxed break-words whitespace-pre-wrap">
            {selectedRelation?.db_table_relationship?.description || ''}
          </p>
        </div>
      </div>
    </div>,
    container
  );
}
