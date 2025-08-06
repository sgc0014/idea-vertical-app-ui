import { SelectAllWrapper } from '../editRelationship/select-all-wrapper';
import { FC } from 'react';

interface RelationshipTableHeaderProps {
  selectAll: boolean;
  handleSelectAll: (checked: boolean) => void;
  semanticId?: string;
}

const RelationshipTableHeader: FC<RelationshipTableHeaderProps> = ({
  selectAll,
  handleSelectAll,
  semanticId,
}) => (
  <div
    key={'relationship-table-header-' + semanticId}
    className="bg-background-first border-b text-sm"
  >
    <div className="  grid sticky top-0 z-10 grid-cols-[48px_1fr_1fr_18%_1fr] gap-6 px-4 items-center p-4 text-gray-900">
      <SelectAllWrapper
        id="select-all-header"
        checked={selectAll}
        onCheckedChange={handleSelectAll}
        checkboxClassName=""
      ></SelectAllWrapper>
      <p className="font-medium">From</p>
      <p className="font-medium">To</p>
      <p className="font-medium">Type</p>
      <p className="font-medium">Description</p>
    </div>
  </div>
);

export default RelationshipTableHeader;
