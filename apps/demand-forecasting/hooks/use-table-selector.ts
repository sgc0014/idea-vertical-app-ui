import { useCallback, useMemo, useState } from 'react';
import { DBTablesList } from './data-fetching/useKnowledgebase';

export const useTableSelector = (initialTablesData: DBTablesList[]) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTables, setSelectedTables] = useState<DBTablesList[]>([]);

  const tablesData = useMemo(() => initialTablesData, [initialTablesData]);

  const allFullyQualifiedTableNames = useMemo(() => {
    return tablesData.flatMap(dbEntry => {
      return dbEntry.tables.map(tableName => {
        return dbEntry.schema
          ? `${dbEntry.database}.${dbEntry.schema}.${tableName}`
          : `${dbEntry.database}.${tableName}`;
      });
    });
  }, [tablesData]);

  const filteredDisplayTables = useMemo(() => {
    if (!searchTerm.trim()) {
      return allFullyQualifiedTableNames;
    }
    return allFullyQualifiedTableNames.filter(fqtn =>
      fqtn.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [allFullyQualifiedTableNames, searchTerm]);

  const parseFqtn = useCallback((fqtn: string) => {
    const parts = fqtn.split('.');
    if (parts.length <= 2) {
      return { database: parts[0], tableName: parts[1] };
    }
    return { database: parts[0], schema: parts[1], tableName: parts[2] };
  }, []);

  const isTableSelected = useCallback(
    (fqtn: string, currentSelected: DBTablesList[]): boolean => {
      const { database, schema, tableName } = parseFqtn(fqtn);
      const dbEntry = currentSelected.find(
        entry => entry.database === database && entry.schema === schema
      );
      return dbEntry ? dbEntry.tables.includes(tableName) : false;
    },
    [parseFqtn]
  );

  const handleTableSelect = useCallback(
    (fqtn: string) => {
      setSelectedTables(prevSelected => {
        const { database, schema, tableName } = parseFqtn(fqtn);
        const tableIsCurrentlySelected = isTableSelected(fqtn, prevSelected);
        let newSelectedTables: DBTablesList[];

        if (tableIsCurrentlySelected) {
          newSelectedTables = prevSelected
            .map(entry => {
              if (entry.database === database && entry.schema === schema) {
                const updatedTables = entry.tables.filter(t => t !== tableName);
                if (updatedTables.length > 0) {
                  return { ...entry, tables: updatedTables };
                }
                return null;
              }
              return entry;
            })
            .filter(Boolean) as DBTablesList[];
        } else {
          let dbEntryExists = false;
          newSelectedTables = prevSelected.map(entry => {
            if (entry.database === database && entry.schema === schema) {
              dbEntryExists = true;
              return { ...entry, tables: [...entry.tables, tableName].sort() };
            }
            return entry;
          });

          if (!dbEntryExists) {
            if (schema) {
              newSelectedTables.push({ database, schema, tables: [tableName] });
            } else {
              newSelectedTables.push({ database, tables: [tableName] });
            }
          }
        }
        return newSelectedTables;
      });
    },
    [parseFqtn, isTableSelected]
  );

  const selectedTableIdentifiers = useMemo(() => {
    return selectedTables.flatMap(entry => {
      return entry.tables.map(tableName => {
        return entry.schema
          ? `${entry.database}.${entry.schema}.${tableName}`
          : `${entry.database}.${tableName}`;
      });
    });
  }, [selectedTables]);

  const handleSelectAllChange = useCallback(
    (isChecked: boolean | 'indeterminate') => {
      setSelectedTables(prevSelected => {
        let newSelected = JSON.parse(JSON.stringify(prevSelected)) as DBTablesList[];

        if (isChecked === true) {
          filteredDisplayTables.forEach(fqtn => {
            if (!isTableSelected(fqtn, newSelected)) {
              const { database, schema, tableName } = parseFqtn(fqtn);
              const dbEntry = newSelected.find(
                (e: DBTablesList) => e.database === database && e.schema === schema
              );
              if (dbEntry) {
                dbEntry.tables.push(tableName);
                dbEntry.tables.sort();
              } else {
                if (schema) {
                  newSelected.push({ database, schema, tables: [tableName] });
                } else {
                  newSelected.push({ database, tables: [tableName] });
                }
              }
            }
          });
        } else {
          const fqtnsToDeselect = new Set(filteredDisplayTables);
          newSelected = newSelected
            .map((entry: DBTablesList) => {
              const remainingTables = entry.tables.filter(tableName => {
                const currentFqtn = `${entry.database}.${entry.schema}.${tableName}`;
                return !fqtnsToDeselect.has(currentFqtn);
              });
              if (remainingTables.length > 0) {
                return { ...entry, tables: remainingTables.sort() };
              }
              return null;
            })
            .filter(Boolean) as DBTablesList[];
        }
        return newSelected;
      });
    },
    [filteredDisplayTables, isTableSelected, parseFqtn]
  );

  const allVisibleSelected = useMemo(
    () =>
      filteredDisplayTables.length > 0 &&
      filteredDisplayTables.every(fqtn => isTableSelected(fqtn, selectedTables)),
    [filteredDisplayTables, selectedTables, isTableSelected]
  );

  const someVisibleSelected = useMemo(
    () =>
      filteredDisplayTables.length > 0 &&
      filteredDisplayTables.some(fqtn => isTableSelected(fqtn, selectedTables)),
    [filteredDisplayTables, selectedTables, isTableSelected]
  );

  const headerCheckboxState = useMemo((): boolean | 'indeterminate' => {
    if (allVisibleSelected && filteredDisplayTables.length > 0) {
      return true;
    }
    if (someVisibleSelected) {
      return 'indeterminate';
    }
    return false;
  }, [allVisibleSelected, someVisibleSelected, filteredDisplayTables.length]);

  const numSelectedIndividualTables = useMemo(
    () => selectedTables.reduce((acc, entry) => acc + entry.tables.length, 0),
    [selectedTables]
  );

  const totalIndividualTables = useMemo(
    () => allFullyQualifiedTableNames.length,
    [allFullyQualifiedTableNames]
  );

  return {
    searchTerm,
    setSearchTerm,
    selectedTables,
    filteredDisplayTables,
    handleTableSelect,
    handleSelectAllChange,
    isTableSelected,
    headerCheckboxState,
    numSelectedIndividualTables,
    totalIndividualTables,
    allFullyQualifiedTableNames,
    selectedTableIdentifiers,
  };
};
