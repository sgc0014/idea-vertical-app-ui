import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  BulkUpdateSemantics,
  ColumnNamePreferenceType,
  SemanticsColumn,
} from '@/hooks/data-fetching/useKnowledgebase';
import debounce from 'lodash/debounce';
import { Eye, EyeOff, Info, Trash2 } from 'lucide-react';
import { memo, useCallback, useMemo, useState } from 'react';
import { ColumnIcon } from '../ColumnTypeIcon';
import { SelectAllWrapper } from '../editRelationship/select-all-wrapper';
import { columnNamePreferenceEnum } from '@/contexts/knowledge-base-context';
import { Tooltip } from '@/components/ui/tooltip';

interface EditColumnProps {
  title: string;
  description: string;
  alias: string;
  columns?: SemanticsColumn[];
  semanticId: string;
  dbName: string;
  dbSchema: string;
  dbTableName: string;
  onChange: (changes: BulkUpdateSemantics) => void;
  enableEditColumn?: () => void;
  displayMode: ColumnNamePreferenceType;
}

export const TableRow = memo(
  ({
    data,
    isSelected,
    onSelect,
    children,
  }: {
    data: SemanticsColumn;
    isSelected: boolean;
    onSelect: (id: string, checked: boolean) => void;
    children?: React.ReactNode;
  }) => {
    return (
      <div
        key={data.name}
        className="relative border-b px-4 py-1 text-sm border-gray-200 items-center "
      >
        <div className="absolute flex items-center left-2 top-1/2 -translate-y-1/2">
          <Checkbox
            checked={isSelected}
            onCheckedChange={checked => onSelect(data.name, !!checked)}
            className="mx-2 !p-0 !my-0 text-sm"
          />
        </div>
        <div className="pl-8">{children}</div>
      </div>
    );
  }
);

TableRow.displayName = 'TableRow';

const EditColumn = ({
  title,
  description,
  alias,
  columns = [],
  semanticId,
  dbName,
  dbSchema,
  onChange,
  enableEditColumn,
  dbTableName,
  displayMode,
}: EditColumnProps) => {
  const [localState, setLocalState] = useState({
    description: description || '',
    alias: alias || '',
    columns: [...columns],
    displayMode: displayMode || columnNamePreferenceEnum.COLUMN_NAME,
  });

  // Debounced handler for emitting changes
  const debouncedEmitChanges = useCallback(
    (newState: typeof localState) => {
      const changes: BulkUpdateSemantics = {
        id: semanticId,
        db_table_semantic: {
          id: title,
          name: dbTableName,
          columns: newState.columns,
          schema: dbSchema,
          properties: {
            description: newState.description || '',
            alias: newState.alias || '',
            schema: dbSchema,
            database: dbName,
            displayName: newState.alias || '',
          },
          database: dbName,
          primaryKey: columns.find(col => col.name === title)?.name || '',
        },
        display_mode: newState.displayMode || columnNamePreferenceEnum.COLUMN_NAME,
      };
      onChange(changes);
    },
    [semanticId, dbName, dbSchema, title, dbTableName, onChange, columns]
  );

  const debouncedOnChange = useMemo(
    () => debounce(debouncedEmitChanges, 500),
    [debouncedEmitChanges]
  );

  // Update handlers with immediate local state updates
  const handleDescriptionChange = (value: string) => {
    const safeValue = value || '';
    setLocalState(prev => {
      const newState = { ...prev, description: safeValue };
      debouncedOnChange(newState);
      return newState;
    });
  };

  const handleAliasChange = (value: string) => {
    const safeValue = value || '';
    setLocalState(prev => {
      const newState = { ...prev, alias: safeValue };
      debouncedOnChange(newState);
      return newState;
    });
  };
  const handleDisplayModeChange = useCallback(
    (value: string) => {
      setLocalState(prev => {
        const newState = { ...prev, displayMode: value as ColumnNamePreferenceType };
        debouncedOnChange(newState);
        return newState;
      });
    },
    [debouncedOnChange]
  );

  const handleColumnUpdate = (
    columnName: string,
    field: 'alias' | 'description',
    value: string
  ) => {
    const safeValue = value || '';
    setLocalState(prev => {
      const updatedColumns = prev.columns.map(col =>
        col.name === columnName
          ? {
              ...col,
              properties: {
                ...col.properties,
                [field]: safeValue,
                displayName: field === 'alias' ? safeValue : col.properties.displayName || '',
              },
            }
          : col
      );
      const newState = { ...prev, columns: updatedColumns };
      debouncedOnChange(newState);
      return newState;
    });
  };

  const handleColumnsDelete = (columnNames: string[]) => {
    setLocalState(prev => {
      const updatedColumns = prev.columns.filter(col => !columnNames.includes(col.name));
      const newState = { ...prev, columns: updatedColumns };
      debouncedOnChange(newState);
      return newState;
    });
  };

  const [selectedData, setSelectedData] = useState<string[]>([]);
  const [selectAll, setSelectAll] = useState(false);

  const handleSelectColumn = useCallback(
    (id: string, checked: boolean) => {
      setSelectedData(prevSelected => {
        let newSelected: string[];

        if (checked) {
          newSelected = [...prevSelected, id];
        } else {
          newSelected = prevSelected.filter(columnId => columnId !== id);
        }

        const totalColumns = localState.columns.length;

        if (totalColumns > 0 && newSelected.length === totalColumns) {
          setSelectAll(true);
        } else {
          setSelectAll(false);
        }

        return newSelected;
      });
    },
    [localState.columns, setSelectAll]
  );

  const handleSelectAll = useCallback(
    (checked: boolean) => {
      setSelectAll(checked);
      if (checked) {
        const allIds = localState?.columns?.map(data => data.name) || [];
        setSelectedData(allIds);
      } else {
        setSelectedData([]);
      }
    },
    [localState]
  );

  // Set gridTemplate so: checkbox = 48px, type = 18%, rest (name, alias, description) equally divided
  const gridTemplate = '48px 1fr 1fr 18% 1fr';
  const gridGap = '1.5rem';

  const CheckIfEnable = ({
    value,
    valid,
    tooltipMsg,
    onClick,
  }: {
    value: ColumnNamePreferenceType;
    valid: boolean;
    tooltipMsg: string;
    onClick: (val: ColumnNamePreferenceType) => void;
  }) => {
    return valid ? (
      <Tooltip message={tooltipMsg}>
        <Button variant={'icon_ghost'} size="sm" className="h-4 w-4" onClick={() => onClick(value)}>
          <Eye className=" text-gray-900" />
        </Button>
      </Tooltip>
    ) : (
      <Tooltip message={tooltipMsg}>
        <Button variant={'icon_ghost'} size="sm" className="h-4 w-4" onClick={() => onClick(value)}>
          <EyeOff className=" text-gray-900" />
        </Button>
      </Tooltip>
    );
  };

  const TableHeader = useMemo(
    () => (
      <div className="bg-background-first border-b text-sm min-w-[1030px]">
        <div
          className="hidden sticky top-0 z-10 md:grid items-center p-4 text-gray-900"
          style={{
            gridTemplateColumns: gridTemplate,
            gap: gridGap,
          }}
        >
          <div className="flex items-center justify-center">
            <SelectAllWrapper
              id="select-all-header"
              checked={selectAll}
              onCheckedChange={handleSelectAll}
              checkboxClassName=""
            ></SelectAllWrapper>
          </div>
          <p className="font-medium flex items-center gap-2">
            Name
            <CheckIfEnable
              value={columnNamePreferenceEnum.COLUMN_NAME}
              valid={localState.displayMode === columnNamePreferenceEnum.COLUMN_NAME}
              tooltipMsg={'Show column name'}
              onClick={value =>
                handleDisplayModeChange(
                  localState.displayMode === columnNamePreferenceEnum.COLUMN_NAME
                    ? columnNamePreferenceEnum.ALIAS_NAME
                    : value
                )
              }
            />
          </p>
          <p className="font-medium flex items-center gap-2">
            Alias
            <CheckIfEnable
              value={columnNamePreferenceEnum.ALIAS_NAME}
              valid={localState.displayMode === columnNamePreferenceEnum.ALIAS_NAME}
              tooltipMsg={'Show column alias'}
              onClick={value =>
                handleDisplayModeChange(
                  localState.displayMode === columnNamePreferenceEnum.ALIAS_NAME
                    ? columnNamePreferenceEnum.COLUMN_NAME
                    : value
                )
              }
            />
          </p>
          <p className="font-medium">Type</p>
          <p className="font-medium">Description</p>
        </div>
      </div>
    ),
    [handleSelectAll, selectAll, localState.displayMode, handleDisplayModeChange]
  );

  return (
    <div className="space-y-2">
      <div className="grid grid-flow-col col-span-2 gap-4">
        <div className="grid grid-flow-row gap-2">
          <Label className="text-sm">Name</Label>
          <div className="flex justify-between text-text">{title}</div>
        </div>
        <div className="grid grid-flow-row gap-2">
          <Label className="text-sm text-gray-900 flex items-center gap-1">Alias</Label>
          <Input
            placeholder="Enter alias"
            className="w-full bg-background-second"
            value={localState.alias}
            onChange={e => handleAliasChange(e.target.value)}
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label className="text-sm text-gray-900 flex items-center gap-1">
          Description <Info className="size-3 text-gray-500" />
        </Label>
        <Input
          placeholder="Enter description"
          className="w-full bg-background-second"
          value={localState.description}
          onChange={e => handleDescriptionChange(e.target.value)}
        />
      </div>

      {localState.columns.length > 0 && (
        <div className="pt-2">
          <div className="flex items-center justify-between">
            <Label className="text-sm text-gray-900">Columns({localState.columns.length})</Label>
            <div className="flex items-center gap-2">
              {selectedData.length > 0 && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 hover:bg-background-hover border border-border bg-automation-action-bg"
                  onClick={() => handleColumnsDelete(selectedData)}
                  title="Delete Node"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              )}
              {enableEditColumn && (
                <Button
                  variant="icon_ghost"
                  onClick={enableEditColumn}
                  className="text-sm  underline px-1 h-6"
                >
                  <Label className="text-sm  underline">Edit Columns</Label>
                </Button>
              )}
            </div>
          </div>

          <div className="overflow-x-auto mt-2">
            <div className="border border-gray-200 min-w-[1030px]">
              {TableHeader}
              <div>
                {localState.columns.map((column, index) => (
                  <div
                    key={column.name + index}
                    className="grid items-center content-center bg-background-second p-4 border-b border-gray-200"
                    style={{
                      gridTemplateColumns: gridTemplate,
                      gap: gridGap,
                    }}
                  >
                    <div className="flex items-center justify-center">
                      <Checkbox
                        checked={selectedData.includes(column.name)}
                        onCheckedChange={checked => handleSelectColumn(column.name, !!checked)}
                        className="mx-2 !p-0 !my-0 text-sm"
                      />
                    </div>
                    <div>
                      <p className="block md:hidden">Name</p>
                      <span className="text-gray-900 flex content-center">{column.name}</span>
                    </div>
                    <div>
                      <p className="block md:hidden">Alias</p>
                      <Input
                        placeholder="Enter alias"
                        className="h-9 w-11/12 bg-background-second"
                        value={column.properties.alias || ''}
                        onChange={e => handleColumnUpdate(column.name, 'alias', e.target.value)}
                      />
                    </div>
                    <div>
                      <p className="block md:hidden">Type</p>
                      <span className="text-gray-900 inline-flex gap-2 items-center content-center">
                        <ColumnIcon type={column.type} />
                        {column.type}
                      </span>
                    </div>
                    <div>
                      <p className="block md:hidden">Description</p>
                      <div className="flex items-center gap-2">
                        <Textarea
                          placeholder="Enter description"
                          className="w-full"
                          value={column.properties.description || ''}
                          onChange={e =>
                            handleColumnUpdate(column.name, 'description', e.target.value)
                          }
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EditColumn;
