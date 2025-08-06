import { Button } from '@/components/ui/button';
import { Dialog, DialogClose, DialogContent, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select/select';
import { useKnowledgeBase } from '@/contexts/knowledge-base-context';
import { cn } from '@/lib/utils';
import { Database, X } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { Formik, Form } from 'formik';
import * as Yup from 'yup';
import ColumnSelector from '@/components/knowledge-base/data-selection/ColumnSelector';
import { toast } from '@/hooks/use-toast';
import { BulkUpdateSemantics, BulkUpdateType } from '@/hooks/data-fetching/useKnowledgebase';

interface Column {
  title: string;
  type: string;
}

interface FormValues {
  primaryKey: string;
  selectedColumns: Column[];
}

const validationSchema = Yup.object().shape({
  primaryKey: Yup.string().required('Please select a primary key'),
  selectedColumns: Yup.array().min(1, 'Please select at least one column'),
});

function EditColumnsDrawer() {
  const {
    openColumnDrawer,
    setOpenColumnDrawer,
    selectedSemanticData,
    setSelectedSemanticData,
    selectedSchemaNode,
    isEditColumn,
    setIsEditColumn,
    handleBulkUpdateSemanticsOrRelations,
  } = useKnowledgeBase();

  const [fetchedColumns, setFetchedColumns] = useState<Column[]>([]);
  const [searchValue, setSearchValue] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const closeColumnDrawer = () => {
    setOpenColumnDrawer(false);
  };

  useEffect(() => {
    if (selectedSemanticData) {
      const columns = selectedSemanticData.db_table_semantic.columns.map(column => ({
        title: column.name,
        type: column.type,
      }));

      // if columns are already fetched, check if they match the current semantic data
      const currentColumnTitles = fetchedColumns
        .map(col => col.title)
        .sort()
        .join(',');
      const newColumnTitles = columns
        .map(col => col.title)
        .sort()
        .join(',');

      if (currentColumnTitles !== newColumnTitles) {
        setFetchedColumns(columns);
      }
    }
  }, [selectedSemanticData, fetchedColumns]);

  const initialValues: FormValues = {
    primaryKey: selectedSemanticData?.db_table_semantic.primaryKey || '',
    selectedColumns:
      selectedSemanticData?.db_table_semantic?.columns.map(column => ({
        title: column.name,
        type: column.type,
      })) ?? [],
  };

  const handleSubmit = async (values: FormValues) => {
    try {
      setIsSubmitting(true);

      if (!selectedSemanticData) {
        toast({
          title: 'No semantic data selected',
          variant: 'destructive',
        });
        setIsSubmitting(false);
        return;
      }

      const updatedColumns =
        selectedSemanticData.db_table_semantic.columns.filter(column =>
          values.selectedColumns.some(selected => selected.title === column.name)
        ) || [];

      const updatedSemanticData = {
        ...selectedSemanticData,
        db_table_semantic: {
          ...selectedSemanticData.db_table_semantic,
          columns: updatedColumns,
          primaryKey: values.primaryKey,
        },
      };

      if (isEditColumn) {
        const updatedSemantics = {
          id: updatedSemanticData.id,
          db_table_semantic: {
            database: updatedSemanticData.db_table_semantic.database,
            id: updatedSemanticData.db_table_semantic.id,
            name: updatedSemanticData.db_table_semantic.name,
            primaryKey: values.primaryKey,
            properties: updatedSemanticData.db_table_semantic.properties,
            schema: updatedSemanticData.db_table_semantic.schema,
            columns: updatedColumns,
          },
        } as BulkUpdateSemantics;

        await handleBulkUpdateSemanticsOrRelations({
          data: Array.of(updatedSemantics),
          entity_type: BulkUpdateType.SEMANTICS,
          cb: () => {
            setSelectedSemanticData(updatedSemanticData);

            toast({
              title: 'Columns updated successfully',
              variant: 'default',
            });

            setIsSubmitting(false);
            closeColumnDrawer();
          },
        });
      } else {
        setSelectedSemanticData(updatedSemanticData);
        setIsSubmitting(false);
        closeColumnDrawer();
      }
    } catch (error) {
      console.error('Error updating columns:', error);
      setIsSubmitting(false);
      toast({
        title: 'Failed to update columns',
        variant: 'destructive',
      });
    }
  };

  const handleDialogOpenChange = (open: boolean) => {
    if (!open) {
      setFetchedColumns([]);
      setSearchValue('');
      setIsSubmitting(false);
      setIsEditColumn(false);
    }
    setOpenColumnDrawer(open);
  };
  return (
    <Dialog open={openColumnDrawer} onOpenChange={handleDialogOpenChange}>
      <DialogContent size="lg" className="pb-0" hasClose={false}>
        <Formik
          initialValues={initialValues}
          validationSchema={validationSchema}
          onSubmit={handleSubmit}
          enableReinitialize={true}
        >
          {({ values, setFieldValue, errors, touched }) => {
            return (
              <Form className="flex flex-col h-full">
                <div className="flex justify-between mb-3">
                  <div className="flex items-center gap-2 mb-2">
                    <Database className="h-5 w-5 text-gray-900" />
                    <p className="dark:text-white">{selectedSchemaNode?.label}</p>
                  </div>
                  <DialogClose asChild>
                    <Button variant="icon_ghost" size="icon_small">
                      <X />
                    </Button>
                  </DialogClose>
                </div>

                <div className="space-y-6 mb-4 ">
                  <ColumnSelector
                    availableColumns={fetchedColumns.filter(
                      col => !values.selectedColumns.some(selected => selected.title === col.title)
                    )}
                    selectedColumns={values.selectedColumns}
                    onSelectColumn={columns => {
                      const newSelectedColumns = [...values.selectedColumns, ...columns];
                      setFieldValue('selectedColumns', newSelectedColumns);
                    }}
                    onDeselectColumn={columns => {
                      const columnsToRemove = new Set(columns.map(col => col.title));
                      const newSelectedColumns = values.selectedColumns.filter(
                        col => !columnsToRemove.has(col.title)
                      );
                      // clear primary key if it was removed
                      if (columnsToRemove.has(values.primaryKey)) {
                        setFieldValue('primaryKey', '');
                      }

                      setFieldValue('selectedColumns', newSelectedColumns);
                    }}
                    searchValue={searchValue}
                    onSearchChange={setSearchValue}
                  />
                  {errors.selectedColumns && touched.selectedColumns && (
                    <div className="text-red-500 text-sm mt-1">
                      {typeof errors.selectedColumns === 'string'
                        ? errors.selectedColumns
                        : 'Please select at least one column'}
                    </div>
                  )}
                </div>
                <div className="space-y-2">
                  <Label>Select primary key</Label>
                  <Select
                    value={values.primaryKey}
                    onValueChange={value => setFieldValue('primaryKey', value)}
                  >
                    <SelectTrigger className={cn('w-full', 'text-gray-400')}>
                      <SelectValue placeholder="Select primary key" />
                    </SelectTrigger>
                    <SelectContent>
                      {values.selectedColumns.map((column, index) => (
                        <SelectItem key={index} value={column.title}>
                          {column.title}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {errors.primaryKey && touched.primaryKey && (
                    <div className="text-red-500 text-sm mt-1">{errors.primaryKey}</div>
                  )}
                </div>
                <DialogFooter className="justify-end">
                  <div className="flex justify-end gap-2 w-full">
                    <DialogClose asChild>
                      <Button type="button" variant="ghost">
                        Cancel
                      </Button>
                    </DialogClose>
                    <Button type="submit" disabled={isSubmitting} isLoading={isSubmitting}>
                      Save
                    </Button>
                  </div>
                </DialogFooter>
              </Form>
            );
          }}
        </Formik>
      </DialogContent>
    </Dialog>
  );
}

export default EditColumnsDrawer;
