import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import LoadingBar from '@/components/ui/loading-bar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { XIcon, Search } from 'lucide-react';
import React from 'react';

export interface SelectableListProps<T> {
  loading: boolean;
  max?: number;
  items: T[];
  selectedItems: T[];
  onSelectionChange: (selected: T[]) => void;
  getItemLabel: (item: T) => string;
  getItemKey: (item: T) => string;
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  placeholder?: string;
  selectAllLabel?: string;
  maxLabel?: string;
  noItemsFoundLabel?: string;
  noItemsAvailableLabel?: string;
  badge?: boolean;
  renderItem?: (item: T, checked: boolean, onChange: () => void) => React.ReactNode;
}

function arrayIncludes<T>(arr: T[], item: T, getKey: (item: T) => string) {
  return arr.some(i => getKey(i) === getKey(item));
}

export function SelectableList<T>({
  loading,
  max = 0,
  items,
  selectedItems,
  onSelectionChange,
  getItemLabel,
  getItemKey,
  searchTerm,
  setSearchTerm,
  placeholder = 'Search...',
  selectAllLabel = 'Select',
  maxLabel = 'Max',
  noItemsFoundLabel = 'No items found',
  noItemsAvailableLabel = 'No items available.',
  badge = true,
  renderItem,
}: SelectableListProps<T>) {
  // Filtered items by search
  const filteredItems = React.useMemo(
    () =>
      searchTerm.trim()
        ? items.filter(item => getItemLabel(item).toLowerCase().includes(searchTerm.toLowerCase()))
        : items,
    [items, searchTerm, getItemLabel]
  );

  // Select all logic
  const allVisibleSelected =
    filteredItems.length > 0 &&
    filteredItems.every(item => arrayIncludes(selectedItems, item, getItemKey));
  const someVisibleSelected =
    filteredItems.length > 0 &&
    filteredItems.some(item => arrayIncludes(selectedItems, item, getItemKey));
  const headerCheckboxState: boolean | 'indeterminate' = allVisibleSelected
    ? true
    : someVisibleSelected
    ? 'indeterminate'
    : false;

  const handleSelectAllChange = (checked: boolean | 'indeterminate') => {
    if (checked === true) {
      const newSelected = [
        ...selectedItems,
        ...filteredItems.filter(item => !arrayIncludes(selectedItems, item, getItemKey)),
      ];
      onSelectionChange(newSelected);
    } else {
      const filteredKeys = new Set(filteredItems.map(getItemKey));
      const newSelected = selectedItems.filter(item => !filteredKeys.has(getItemKey(item)));
      onSelectionChange(newSelected);
    }
  };

  const handleItemSelect = (item: T) => {
    if (arrayIncludes(selectedItems, item, getItemKey)) {
      onSelectionChange(selectedItems.filter(i => getItemKey(i) !== getItemKey(item)));
    } else {
      onSelectionChange([...selectedItems, item]);
    }
  };

  return (
    <div className="mt-2">
      {loading ? (
        <>
          <LoadingBar loading={true} endProgress={95} />
          <div className="flex justify-end mt-2">
            <p className="font-normal text-sm text-gray-500 leading-5 justify-end">Loading...</p>
          </div>
        </>
      ) : (
        <div className="w-full border border-gray-200 rounded-lg shadow-md">
          <div className="flex items-center px-4 py-3 border-b h-9 bg-gray-50 border-gray-200 rounded-t-lg">
            <div className="flex items-center space-x-3 justify-between w-full">
              <div className="flex items-center space-x-3">
                <div className="relative flex items-center justify-center">
                  <Checkbox
                    checked={headerCheckboxState}
                    onCheckedChange={handleSelectAllChange}
                    aria-label={`Select all`}
                    disabled={filteredItems.length === 0 && items.length > 0}
                  />
                </div>
                <span className="text-sm text-gray-900">
                  {selectAllLabel} ({selectedItems.length}/{items.length})
                </span>
              </div>
              {max > 0 && (
                <span className="text-sm text-gray-500">
                  {maxLabel}: {max}
                </span>
              )}
            </div>
          </div>

          <div className="px-4 py-3 border-b border-gray-100 ">
            <div className="relative ">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-text h-4 w-4" />
              <Input
                type="text"
                placeholder={placeholder}
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="w-full rounded-3xl pl-10 pr-3 h-8 py-2 border border-gray-200 text-sm placeholer-[#9CA3AF] bg-background-second"
              />
            </div>
          </div>

          {/* Show selected items as badges */}
          {badge && selectedItems.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 px-4 py-2 ">
              {selectedItems.map(item => (
                <Badge
                  key={getItemKey(item)}
                  className=" text-gray-900 font-normal bg-sidebar-border cursor-pointer hover:bg-sidebar-border rounded-md py-1 pr-1 pl-3 flex items-center gap-1"
                >
                  <span className="truncate max-w-xs">{getItemLabel(item)}</span>
                  <XIcon
                    className="ml-1 h-4 w-4 cursor-pointer hover:text-dark"
                    onClick={event => {
                      event.stopPropagation();
                      handleItemSelect(item);
                    }}
                  />
                </Badge>
              ))}
            </div>
          )}

          <ScrollArea className="h-64 ">
            {filteredItems.map((item, index) => (
              <div key={getItemKey(item) + index} className="px-4 py-2 hover:bg-gray-50">
                {renderItem ? (
                  renderItem(item, arrayIncludes(selectedItems, item, getItemKey), () =>
                    handleItemSelect(item)
                  )
                ) : (
                  <label className="flex items-center space-x-3 cursor-pointer">
                    <Checkbox
                      checked={arrayIncludes(selectedItems, item, getItemKey)}
                      onCheckedChange={() => handleItemSelect(item)}
                      className="h-4 w-4"
                      aria-label={`Select item ${getItemLabel(item)}`}
                    />
                    <span className="text-sm text-gray-900">{getItemLabel(item)}</span>
                  </label>
                )}
              </div>
            ))}

            {filteredItems.length === 0 && searchTerm && (
              <div className="px-4 py-6 text-center">
                <p className="text-sm text-gray-500">{noItemsFoundLabel}</p>
              </div>
            )}
            {items.length === 0 && (
              <div className="px-4 py-6 text-center">
                <p className="text-sm text-gray-500">{noItemsAvailableLabel}</p>
              </div>
            )}
          </ScrollArea>
        </div>
      )}
    </div>
  );
}

export default SelectableList;
