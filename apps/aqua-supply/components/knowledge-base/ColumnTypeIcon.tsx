import StringSvg from '../../public/images/knowledgebase/stringSvg';
import IntSvg from '../../public/images/knowledgebase/intSvg';
import CalendarSvg from '../../public/images/knowledgebase/calendarSvg';
import { DatabaseColumnType } from '@/contexts/knowledge-base-context';

export const getColumnType = (type: string): DatabaseColumnType => {
  if (
    type.toLowerCase().includes(DatabaseColumnType.VARCHAR) ||
    type.toLowerCase().includes(DatabaseColumnType.ENUM)
  )
    return DatabaseColumnType.VARCHAR;
  if (
    type.toLowerCase().includes(DatabaseColumnType.INT) ||
    type.toLowerCase().includes(DatabaseColumnType.DECIMAL)
  )
    return DatabaseColumnType.INT;
  if (
    type.toLowerCase().includes(DatabaseColumnType.TIMESTAMP) ||
    type.toLowerCase().includes(DatabaseColumnType.DATETIME)
  )
    return DatabaseColumnType.TIMESTAMP;
  if (type.toLowerCase().includes(DatabaseColumnType.UUID)) return DatabaseColumnType.UUID;
  return DatabaseColumnType.OTHER;
};

interface ColumnIconProps {
  type: string;
}

export const ColumnIcon = ({ type }: ColumnIconProps) => {
  const columnType = getColumnType(type);
  switch (columnType) {
    case DatabaseColumnType.VARCHAR:
      return (
        <div className="inline-flex gap-2 pl-1 pr-1">
          <StringSvg
            width={16}
            height={16}
            color="currentColor"
            className="inline-block text-text"
          />
        </div>
      );
    case DatabaseColumnType.INT:
      return (
        <div className="inline-flex gap-2 pl-1 pr-1">
          <IntSvg width={16} height={16} color="currentColor" className="inline-block text-text" />
        </div>
      );
    case DatabaseColumnType.TIMESTAMP:
      return (
        <div className="inline-flex gap-2 pl-1 pr-1">
          <CalendarSvg
            width={16}
            height={16}
            color="currentColor"
            className="inline-block text-text"
          />
        </div>
      );
    default:
      return (
        <div className="inline-flex gap-2 pl-1 pr-1">
          <IntSvg width={16} height={16} color="currentColor" className="inline-block text-text" />
        </div>
      );
  }
};
