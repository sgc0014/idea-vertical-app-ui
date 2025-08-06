import { BaseNode } from '@/components/base-node';
import { TableBody, TableCell, TableRow } from '@/components/ui/table';
import { Database } from 'lucide-react';
import { ReactNode } from 'react';
import { ModelToolbar } from './knowledge-base/knowledge-base-canvas/node-toolbar/node-toolbar';
import { Tooltip } from './ui/tooltip';
import { NodeData } from '@/contexts/knowledge-base-context';

/* DATABASE SCHEMA NODE HEADER ------------------------------------------------ */
/**
 * A container for the database schema node header.
 */
export type DatabaseSchemaNodeHeaderProps = {
  children?: ReactNode;
  data?: NodeData;
};

export const DatabaseSchemaNodeHeader = ({ children, data }: DatabaseSchemaNodeHeaderProps) => {
  return (
    <div className="flex p-2 !h-10 flex-row items-center rounded-t-md justify-between bg-primary">
      <div className="flex flex-row items-center gap-1 truncate">
        <Database className="text-gray-50" size={'16px'} />
        <Tooltip
          className="bg-background text-gray-700 dark:text-white shadow-[0px_2px_10px_0px_rgba(47,43,76,0.2)] flex items-center"
          message={data?.semanticData?.db_table_semantic?.id || 'Database Table'}
          arrowClassName="fill-none"
        >
          <h2 className="font-medium p-2 text-center text-sm truncate text-gray-50">{children}</h2>
        </Tooltip>
      </div>
      <div>{data && <ModelToolbar data={data} />}</div>
    </div>
  );
};

/* DATABASE SCHEMA NODE BODY -------------------------------------------------- */
/**
 * A container for the database schema node body that wraps the table.
 */
export type DatabaseSchemaNodeBodyProps = {
  children?: ReactNode;
};

export const DatabaseSchemaNodeBody = ({ children }: DatabaseSchemaNodeBodyProps) => {
  return (
    <div className="rounded-b-sm bg-background p-2">
      <p className="px-2 text-sm pt-1 font-medium text-gray-700">Columns</p>
      <table className="w-full border-spacing-10 bg-background overflow-clip">
        <TableBody>{children}</TableBody>
      </table>
    </div>
  );
};

/* DATABASE SCHEMA TABLE ROW -------------------------------------------------- */
/**
 * A wrapper for individual table rows in the database schema node.
 */

export type DatabaseSchemaTableRowProps = {
  children: ReactNode;
  className?: string;
};

export const DatabaseSchemaTableRow = ({ children, className }: DatabaseSchemaTableRowProps) => {
  return <TableRow className={`relative text-xs ${className || ''}`}>{children}</TableRow>;
};

/* DATABASE SCHEMA TABLE CELL ------------------------------------------------- */
/**
 * A simplified table cell for the database schema node.
 * Renders static content without additional dynamic props.
 */
export type DatabaseSchemaTableCellProps = {
  className?: string;
  children?: ReactNode;
};

export const DatabaseSchemaTableCell = ({ className, children }: DatabaseSchemaTableCellProps) => {
  return <TableCell className={className}>{children}</TableCell>;
};

/* DATABASE SCHEMA NODE ------------------------------------------------------- */
/**
 * The main DatabaseSchemaNode component that wraps the header and body.
 * It maps over the provided schema data to render rows and cells.
 */
export type DatabaseSchemaNodeProps = {
  className?: string;
  selected?: boolean;
  children?: ReactNode;
};

export const DatabaseSchemaNode = ({ className, selected, children }: DatabaseSchemaNodeProps) => {
  return (
    <BaseNode className={className} selected={selected}>
      {children}
    </BaseNode>
  );
};
