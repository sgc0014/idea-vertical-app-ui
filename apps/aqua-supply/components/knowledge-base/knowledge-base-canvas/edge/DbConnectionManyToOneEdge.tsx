// DbConnectionManyToOneEdge.js
import { useKnowledgeBase } from '@/contexts/knowledge-base-context';
import { Edge, getSmoothStepPath, Position } from '@xyflow/react';
import { useEffect, useRef, useState } from 'react';
import { EdgePopover } from './edgePopover';

interface DbConnectionManyToOneEdgeProps extends Edge {
  style?: React.CSSProperties;
  markerEnd?: string;
  sourceX: number;
  sourceY: number;
  targetX: number;
  targetY: number;
  sourcePosition: Position;
  targetPosition: Position;
}

function DbConnectionManyToOneEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  style = {},
  markerEnd,
}: DbConnectionManyToOneEdgeProps) {
  const [edgePath] = getSmoothStepPath({
    sourceX,
    sourceY,
    sourcePosition, // Assuming the source is on the right
    targetPosition, // Assuming the target is on the left
    targetX,
    targetY,
    borderRadius: 5,
  });
  const { selectedEdgeId, setSelectedEdgeId } = useKnowledgeBase();
  const [isHovered, setIsHovered] = useState(false);
  const [showPopover, setShowPopover] = useState(false);

  const [popoverPos, setPopoverPos] = useState({ x: 0, y: 0 });
  const popoverRef = useRef<any>(null);
  const isLeft = targetPosition !== 'left';
  // Midpoint for popover placement
  const midX = (sourceX + targetX) / 2;
  const midY = (sourceY + targetY) / 2;

  // Position of fork: a little before the target
  const forkOffset = 20;
  const forkSpread = 6;

  const forkY = targetY;
  const forkX = targetX - (isLeft ? forkOffset : -forkOffset);
  const forkSpreadX = isLeft ? -forkSpread : forkSpread;
  // Add fork path for source position
  const plusSize = 6; // half-length of each line

  const plusPath = `
   M ${forkX - plusSize} ${forkY}
   L ${forkX + plusSize} ${forkY}
 
   M ${forkX} ${forkY - plusSize}
   L ${forkX} ${forkY + plusSize}
 `;

  // Add fork path for source position
  const sourceForkX = sourceX + (isLeft ? forkOffset : -forkOffset);

  const sourceForkPath = `
     M ${sourceForkX} ${sourceY}
     L ${sourceForkX - forkSpreadX} ${sourceY - forkSpread}
   
     M ${sourceForkX} ${sourceY}
     L ${sourceForkX - forkSpreadX} ${sourceY + forkSpread}
   `;

  // Close on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (popoverRef.current && !popoverRef.current?.contains(event.target)) {
        setShowPopover(false);
      }
    }

    if (showPopover) {
      document.addEventListener('drag', handleClickOutside);
      document.addEventListener('mousedown', handleClickOutside);
    } else {
      document.removeEventListener('drag', handleClickOutside);

      document.removeEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('drag', handleClickOutside);

      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showPopover]);

  const handleClick = (event: React.MouseEvent) => {
    event.stopPropagation();
    setSelectedEdgeId(id);
    setPopoverPos({ x: midX, y: midY });
  };
  return (
    <>
      <path
        d={edgePath}
        fill="none"
        stroke="transparent"
        strokeWidth={15} // wider hitbox
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onClick={handleClick}
        style={{ cursor: 'pointer' }}
      />
      <path
        id={id}
        style={{
          ...style,
          strokeWidth: 2,
          stroke: `${
            isHovered || selectedEdgeId === id ? 'hsl(var(--primary))' : 'hsl(var(--gray-400))'
          }`,
          cursor: 'pointer',
        }}
        className="react-flow__edge-path"
        d={edgePath}
        markerEnd={markerEnd}
      />
      <path
        style={{ transform: 'translate(-52px, 0px)' }}
        d={plusPath}
        stroke={isHovered || selectedEdgeId === id ? 'hsl(var(--primary))' : 'hsl(var(--gray-400))'}
        strokeWidth={2}
        fill="none"
        strokeLinecap="round"
      />
      <path
        style={{ transform: 'translate(52px, 0px)' }}
        d={sourceForkPath}
        stroke={isHovered || selectedEdgeId === id ? 'hsl(var(--primary))' : 'hsl(var(--gray-400))'}
        strokeWidth={2}
        fill="none"
        strokeLinecap="round"
      />
      <EdgePopover relationshipId={id} isVisible={selectedEdgeId === id} popoverPos={popoverPos} />
    </>
  );
}

export default DbConnectionManyToOneEdge;
