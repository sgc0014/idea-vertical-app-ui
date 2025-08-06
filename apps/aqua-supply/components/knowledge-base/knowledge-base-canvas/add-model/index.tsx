import ColumnSelector from '@/components/knowledge-base/data-selection/ColumnSelector';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogClose,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select/select';
import { columnNamePreferenceEnum, useKnowledgeBase } from '@/contexts/knowledge-base-context';
import {
  GetTableDetailsPayload,
  useGetTableDetails,
  useAddNewModel,
  DBTablesList,
} from '@/hooks/data-fetching/useKnowledgebase';
import { cn } from '@/lib/utils';
import { Database, Info, X } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { Formik, Form } from 'formik';
import * as Yup from 'yup';
import { toast } from '@/hooks/use-toast';
import { SelectableList } from '@/components/knowledge-base/page/SelectableList';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Stepper, Step, StepBody, StepFooter } from '@/components/ui/stepper';
import { Input } from '@/components/ui/input';

interface Column {
  title: string;
  type: string;
}

interface TableModelConfig {
  tableIdentifier: string;
  table: DBTablesList;
  tableName: string;
  selectedColumns: Column[];
  primaryKey: string;
  display_mode: string;
  alias: string;
  description: string;
  fetchedColumns: Column[];
}

interface FormValues {
  tables: TableModelConfig[];
}

const validationSchema = Yup.object().shape({
  // selectedTableIdentifier: Yup.string().required('Please select a table'),
  primaryKey: Yup.string(),
  selectedColumns: Yup.array().min(1, 'Please select at least one column'),
});

function AddModel() {
  const {
    handleFetchSelectedDBTables,
    showAddModelDialog,
    setShowAddModelDialog,
    dbStructureId,
    knowledgebaseData,
    allTableState,
    handleListDBEngineTables,
    allDbTables,
    isDBTablesLoading,
    limitedSemanticData,
    setNodesToFocusAfterLayout,
  } = useKnowledgeBase();

  const { mutateAsync: getTableDetails } = useGetTableDetails();
  const { mutateAsync: addNewModel, isPending } = useAddNewModel();
  const [searchValue, setSearchValue] = useState('');
  const [activeStep, setActiveStep] = useState(0);
  const [openAccordions, setOpenAccordions] = useState<string[]>([]);
  const [loadingTables, setLoadingTables] = useState<{ [tableIdentifier: string]: boolean }>({});

  useEffect(() => {
    if (
      knowledgebaseData?.db_engine_credential_id &&
      showAddModelDialog &&
      allTableState?.filteredDisplayTables.length === 0
    ) {
      handleListDBEngineTables(knowledgebaseData?.db_engine_credential_id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [handleListDBEngineTables, knowledgebaseData?.db_engine_credential_id, showAddModelDialog]);

  useEffect(() => {
    if (dbStructureId) {
      handleFetchSelectedDBTables();
    }
  }, [handleFetchSelectedDBTables, dbStructureId, showAddModelDialog]);

  const closeColumnDrawer = () => {
    setShowAddModelDialog(false);
    setOpenAccordions([]);
    setActiveStep(0);
    setSearchValue('');
    setLoadingTables({});
  };

  const initialValues: FormValues = {
    tables: [],
  };

  const handleSubmit = async (values: FormValues) => {
    if (!values.tables.length || !dbStructureId) {
      toast({
        title: 'Please select at least one table and ensure database structure is available',
        variant: 'destructive',
      });
      return;
    }
    try {
      const allTableSemantics = values.tables.map(t => ({
        db_table_semantic: {
          id: t.tableIdentifier,
          name: t.tableName || '',
          schema: t.table?.schema || '',
          columns: t.selectedColumns.map(col => ({
            name: col.title,
            type: col.type,
            notNull: 0,
            properties: {
              alias: '',
              description: '',
              displayName: col.title,
            },
          })),
          database: t.table.database,
          properties: {
            schema: t.table?.schema || '',
            database: t.table.database,
            description: t.description,
            displayName: t.tableName,
            alias: t.alias,
          },
          primaryKey: t.primaryKey,
        },
        display_mode: t.display_mode,
      }));
      const payload = {
        db_structure_id: dbStructureId,
        db_engine_credential_id: knowledgebaseData?.db_engine_credential_id,
        knowledge_base_id: knowledgebaseData?.id,
        db_table_semantics: allTableSemantics,
      };
      await addNewModel(payload);

      // Set nodes to focus after layout is complete
      const nodeIds = values.tables.map(t => t.tableIdentifier);
      setNodesToFocusAfterLayout(nodeIds);

      closeColumnDrawer();
      toast({
        title: 'Model(s) added successfully',
        variant: 'default',
      });
    } catch {
      toast({
        title: 'Failed to add model(s)',
        variant: 'destructive',
      });
    }
  };

  //filter any already existing model
  const tableList =
    allTableState?.filteredDisplayTables &&
    allTableState?.filteredDisplayTables.filter(
      table => !limitedSemanticData.some(limitedTable => limitedTable.table_identifier === table)
    );

  const handleDialogOpenChange = (open: boolean) => {
    if (!open) {
      setSearchValue('');
      setActiveStep(0);
      setOpenAccordions([]);
      setLoadingTables({});
    }

    setShowAddModelDialog(open);
  };

  const handleAccordionClick = async (
    newOpen: string[],
    values: FormValues,
    setFieldValue: any
  ) => {
    // Find which table was just opened
    const justOpened = newOpen.find(val => !openAccordions.includes(val));
    setOpenAccordions(newOpen);

    if (justOpened) {
      const idx = values.tables.findIndex(t => t.tableIdentifier === justOpened);
      if (idx !== -1 && values.tables[idx].fetchedColumns.length === 0) {
        setLoadingTables(prev => ({ ...prev, [justOpened]: true }));
        // Fetch columns for this table
        const tableConfig = values.tables[idx];
        const data: GetTableDetailsPayload = {
          db_engine_credential_id: knowledgebaseData.db_engine_credential_id || '',
          table_name: tableConfig.tableName,
          db_name: tableConfig.table.database,
          schema_name: tableConfig.table.schema || '',
        };
        try {
          const result = await getTableDetails(data);
          if (result?.data?.results) {
            const fetchedColumns = result.data.results.map(column => ({
              title: column.column_name,
              type: column.data_type,
            }));
            setFieldValue(`tables[${idx}].fetchedColumns`, fetchedColumns);
          }
          setLoadingTables(prev => ({ ...prev, [justOpened]: false }));
        } catch {
          setLoadingTables(prev => ({ ...prev, [justOpened]: false }));
          // ignore error
        }
      }
    }
  };
  return (
    <Dialog open={showAddModelDialog} onOpenChange={handleDialogOpenChange}>
      <DialogContent size="lg" className="pb-0" hasClose={false}>
        <Formik
          initialValues={initialValues}
          validationSchema={validationSchema}
          onSubmit={handleSubmit}
        >
          {({ values, setFieldValue, isSubmitting }) => (
            <Form className="flex flex-col h-full">
              <DialogHeader className="flex mb-3 flex-row justify-between items-center">
                <div className="flex items-center gap-2">
                  <Database className="h-5 w-5 text-text" />
                  <DialogTitle className="text-gray-900">Add New Model</DialogTitle>
                </div>
                <DialogClose asChild>
                  <Button variant="icon_ghost" size="icon_small">
                    <X />
                  </Button>
                </DialogClose>
              </DialogHeader>
              <div className="flex-1  min-h-0 mb-6 overflow-y-auto">
                <Stepper defaultStep={activeStep} totalSteps={2} showHeader={false}>
                  <Step title="Select Table">
                    <StepBody>
                      <div className="">
                        <div className="space-y-2">
                          <Label>Select Table</Label>
                          <SelectableList
                            loading={isDBTablesLoading}
                            items={
                              tableList
                                ? tableList.map(table => ({ label: table, value: table }))
                                : []
                            }
                            selectedItems={values.tables.map(t => ({
                              label: t.tableIdentifier,
                              value: t.tableIdentifier,
                            }))}
                            onSelectionChange={async selected => {
                              if (selected.length === 0) {
                                setFieldValue('tables', []);
                                return;
                              }
                              // Find new and removed tables
                              const selectedIds = selected.map(item => item.value);
                              const prevIds = values.tables.map(t => t.tableIdentifier);
                              // Remove unselected
                              const newTables = values.tables.filter(t =>
                                selectedIds.includes(t.tableIdentifier)
                              );
                              // Add new selections
                              for (const id of selectedIds) {
                                if (!prevIds.includes(id)) {
                                  const tableName = id.split('.').pop() || '';
                                  const dbName = id.split('.')[0] || '';
                                  const tableData = allDbTables.find(t => t.database === dbName);
                                  if (tableData) {
                                    newTables.push({
                                      tableIdentifier: id,
                                      table: tableData,
                                      tableName,
                                      selectedColumns: [],
                                      primaryKey: '',
                                      display_mode: columnNamePreferenceEnum.COLUMN_NAME || '',
                                      fetchedColumns: [],
                                      alias: '',
                                      description: '',
                                    });
                                  }
                                }
                              }
                              setFieldValue('tables', newTables);
                            }}
                            getItemLabel={item => item.label}
                            getItemKey={item => item.value}
                            searchTerm={searchValue}
                            setSearchTerm={setSearchValue}
                            placeholder="Select a table"
                            selectAllLabel="Select Table"
                          />
                        </div>
                      </div>
                    </StepBody>
                    <StepFooter>
                      <Button
                        disabled={values.tables.length === 0 || isPending || isSubmitting}
                        onClick={() => {
                          setActiveStep(prev => prev + 1);
                          //open the first accordion
                          handleAccordionClick(
                            [values.tables[0]?.tableIdentifier],
                            values,
                            setFieldValue
                          );
                        }}
                      >
                        Next
                      </Button>
                    </StepFooter>
                  </Step>
                  <Step title="Configure Columns & Primary Key">
                    <StepBody>
                      <Accordion
                        type="multiple"
                        className=""
                        value={openAccordions}
                        onValueChange={async (newOpen: string[]) =>
                          handleAccordionClick(newOpen, values, setFieldValue)
                        }
                      >
                        {values.tables.map((tableConfig, idx) => (
                          <div
                            key={tableConfig.tableIdentifier}
                            className=" rounded-md px-4 bg-background "
                          >
                            <AccordionItem
                              className="border-none"
                              value={tableConfig.tableIdentifier}
                            >
                              <AccordionTrigger
                                className={cn(
                                  'hover:no-underline text-sm text-gray-900 border-none data-[state=open]:!pb-4 !h-[46px]'
                                )}
                              >
                                {tableConfig.tableName}
                              </AccordionTrigger>
                              <AccordionContent className="border-t">
                                <div className="mb-4 mt-6">
                                  <div className="grid grid-flow-col col-span-2 gap-4 ">
                                    <div className="grid grid-flow-row gap-2">
                                      <Label className="text-sm">Name</Label>
                                      <div className="flex justify-between text-text">
                                        {tableConfig.tableName}
                                      </div>
                                    </div>
                                    <div className="grid grid-flow-row gap-2">
                                      <Label className="text-sm text-gray-900 flex items-center gap-1">
                                        Alias
                                      </Label>
                                      <Input
                                        placeholder="Enter alias"
                                        className="w-full bg-background-second"
                                        value={tableConfig.alias}
                                        onChange={e =>
                                          setFieldValue(`tables[${idx}].alias`, e.target.value)
                                        }
                                      />
                                    </div>
                                  </div>
                                  <div className="space-y-2 mb-4">
                                    <Label className="text-sm text-gray-900 flex items-center gap-1">
                                      Description <Info className="size-3 text-gray-500" />
                                    </Label>
                                    <Input
                                      placeholder="Enter description"
                                      className="w-full bg-background-second"
                                      value={tableConfig.description}
                                      onChange={e =>
                                        setFieldValue(`tables[${idx}].description`, e.target.value)
                                      }
                                    />
                                  </div>
                                  <ColumnSelector
                                    isLoading={!!loadingTables[tableConfig.tableIdentifier]}
                                    availableColumns={tableConfig.fetchedColumns.filter(
                                      col =>
                                        !tableConfig.selectedColumns.some(
                                          selected => selected.title === col.title
                                        )
                                    )}
                                    selectedColumns={tableConfig.selectedColumns}
                                    onSelectColumn={columns => {
                                      const newSelected = [
                                        ...tableConfig.selectedColumns,
                                        ...columns,
                                      ];
                                      setFieldValue(`tables[${idx}].selectedColumns`, newSelected);
                                    }}
                                    onDeselectColumn={columns => {
                                      const columnsToRemove = new Set(
                                        columns.map(col => col.title)
                                      );
                                      const newSelected = tableConfig.selectedColumns.filter(
                                        col => !columnsToRemove.has(col.title)
                                      );
                                      setFieldValue(`tables[${idx}].selectedColumns`, newSelected);
                                    }}
                                    searchValue={searchValue}
                                    onSearchChange={setSearchValue}
                                  />
                                </div>
                                <div className="mb-0 space-y-2">
                                  <Label>Select primary key</Label>
                                  <Select
                                    onValueChange={value =>
                                      setFieldValue(`tables[${idx}].primaryKey`, value)
                                    }
                                    value={tableConfig.primaryKey}
                                  >
                                    <SelectTrigger
                                      className={cn(
                                        'w-full text-gray-400',
                                        tableConfig.primaryKey && 'text-text'
                                      )}
                                    >
                                      <SelectValue placeholder="Select primary key" />
                                    </SelectTrigger>
                                    <SelectContent>
                                      {tableConfig.selectedColumns.map((column, i) => (
                                        <SelectItem key={i} value={column.title}>
                                          {column.title}
                                        </SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                </div>
                              </AccordionContent>
                            </AccordionItem>
                          </div>
                        ))}
                      </Accordion>
                    </StepBody>
                    <StepFooter>
                      <Button
                        type="button"
                        onClick={() => setActiveStep(prev => prev - 1)}
                        variant="outline"
                      >
                        Back
                      </Button>
                      <Button
                        type="submit"
                        disabled={
                          isPending ||
                          isSubmitting ||
                          values.tables.length === 0 ||
                          values.tables.some(
                            table => !table.selectedColumns || table.selectedColumns.length === 0
                          )
                        }
                      >
                        {isPending || isSubmitting ? 'Saving...' : 'Save'}
                      </Button>
                    </StepFooter>
                  </Step>
                </Stepper>
              </div>
            </Form>
          )}
        </Formik>
      </DialogContent>
    </Dialog>
  );
}

export default AddModel;
