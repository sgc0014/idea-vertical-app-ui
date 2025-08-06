import { Checkbox } from '@/components/ui/checkbox';
import SelectableList from './SelectableList';

interface TablesSelectorProps {
  loading: boolean;
  max?: number;
  tableState: ReturnType<any>; // fallback to any for ReturnType, as the hook is not imported here
}

const TablesSelector = ({ loading, max = 0, tableState }: TablesSelectorProps) => {
  return (
    <SelectableList
      loading={loading}
      max={max}
      items={tableState.allFullyQualifiedTableNames as string[]}
      selectedItems={tableState.selectedTableIdentifiers as string[]}
      onSelectionChange={(selectedFQTNs: string[]) => {
        // Map selected FQTNs to the internal tableState logic
        // Deselect all first, then select each
        (tableState.selectedTableIdentifiers as string[]).forEach((fqtn: string) => {
          if (!selectedFQTNs.includes(fqtn)) {
            tableState.handleTableSelect(fqtn);
          }
        });
        selectedFQTNs.forEach((fqtn: string) => {
          if (!(tableState.selectedTableIdentifiers as string[]).includes(fqtn)) {
            tableState.handleTableSelect(fqtn);
          }
        });
      }}
      getItemLabel={(fqtn: string) => fqtn}
      getItemKey={(fqtn: string) => fqtn}
      searchTerm={tableState.searchTerm}
      setSearchTerm={tableState.setSearchTerm}
      placeholder="Search for tables (e.g., core.public.users)"
      selectAllLabel="Select"
      maxLabel="Max"
      noItemsFoundLabel="No tables found"
      noItemsAvailableLabel="No tables available."
      badge={true}
      renderItem={(fqtn: string, checked: boolean, onChange: () => void) => (
        <label className="flex items-center space-x-3 cursor-pointer">
          <Checkbox
            checked={checked}
            onCheckedChange={onChange}
            className="h-4 w-4"
            aria-label={`Select table ${fqtn}`}
          />
          <span className="text-sm text-gray-900">{fqtn}</span>
        </label>
      )}
    />
  );
};

export default TablesSelector;
