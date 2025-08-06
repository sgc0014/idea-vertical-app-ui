import { Button } from '@/components/ui/button';
import { Dialog, DialogClose, DialogContent, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  SelectWithLabel,
} from '@/components/ui/select/select';
import SelectSearch from '@/components/ui/select/select-search';
import { Tooltip } from '@/components/ui/tooltip';
import { relationshipTypeOptions, useKnowledgeBase } from '@/contexts/knowledge-base-context';
import { cn } from '@/lib/utils';
import { Info, Loader2, X } from 'lucide-react';
import { Formik, Form, Field } from 'formik';
import * as Yup from 'yup';
import { useState, useEffect, useCallback } from 'react';
import {
  GetTableDetailsPayload,
  useGetTableDetails,
  useAddNewRelation,
  useUpdateNewRelation,
} from '@/hooks/data-fetching/useKnowledgebase';
import RelationSvg from '../../../../public/images/knowledgebase/relationSvg';

interface FormValues {
  fromModel: string;
  fromField: string;
  toModel: string;
  toField: string;
  relationshipType: string;
  description: string;
}

const validationSchema = Yup.object().shape({
  fromModel: Yup.string().required('From model is required'),
  fromField: Yup.string().required('From field is required'),
  toModel: Yup.string().required('To model is required'),
  toField: Yup.string().required('To field is required'),
  relationshipType: Yup.string().required('Relationship type is required'),
  description: Yup.string(),
});

function EditRelationshipDrawer() {
  const {
    setOpenRelationshipDrawer,
    openRelationshipDrawer,
    selectedSchemaNode,
    limitedSemanticData,
    setRelationToBeEdited,
    relationToBeEdited,
  } = useKnowledgeBase();
  const { mutateAsync: addNewRelation } = useAddNewRelation();
  const { mutateAsync: updateRelation } = useUpdateNewRelation();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fromColumns, setFromColumns] = useState<Array<string>>([]);
  const [toColumns, setToColumns] = useState<Array<string>>([]);
  const [fromColumnsLoading, setFromColumnsLoading] = useState(false);
  const [toColumnsLoading, setToColumnsLoading] = useState(false);
  const [fromModelSearch, setFromModelSearch] = useState('');
  const [toModelSearch, setToModelSearch] = useState('');
  const { mutateAsync: getTableDetails } = useGetTableDetails();

  const handleColumnFetch = useCallback(
    async (modelId: string, isFromModel: boolean) => {
      if (!modelId) return;
      if (isFromModel) {
        setFromColumnsLoading(true);
      } else {
        setToColumnsLoading(true);
      }

      const selectedModel = limitedSemanticData.find(model => model.table_identifier === modelId);

      if (!selectedModel) {
        if (isFromModel) {
          setFromColumnsLoading(false);
        } else {
          setToColumnsLoading(false);
        }
        return;
      }

      const data: GetTableDetailsPayload = {
        db_engine_credential_id: selectedModel.db_engine_credential_id || '',
        table_name: selectedModel.db_table_name || '',
        db_name: selectedModel.db_name || '',
        schema_name: selectedModel.db_schema || undefined,
      };

      try {
        const result = await getTableDetails(data);
        if (result?.data?.results) {
          const columns = result.data.results.map(column => column.column_name);
          if (isFromModel) {
            setFromColumns(columns);
          } else {
            setToColumns(columns);
          }
        }
      } catch (error) {
        console.error('Error fetching columns:', error);
      } finally {
        if (isFromModel) {
          setFromColumnsLoading(false);
        } else {
          setToColumnsLoading(false);
        }
      }
    },
    [limitedSemanticData, getTableDetails]
  );

  useEffect(() => {
    if (!!relationToBeEdited === false && selectedSchemaNode?.semanticData?.db_table_semantic.id) {
      handleColumnFetch(selectedSchemaNode.semanticData.db_table_semantic.id, true);
    }
  }, [selectedSchemaNode, handleColumnFetch, relationToBeEdited]);

  const closeColumnDrawer = () => {
    setOpenRelationshipDrawer(false);
  };

  const initialValues: FormValues = {
    fromModel: relationToBeEdited
      ? relationToBeEdited.db_table_relationship.source_id
      : (selectedSchemaNode?.semanticData?.db_table_semantic.id as string) || '',
    fromField: relationToBeEdited?.db_table_relationship.source_column || '',
    toModel: relationToBeEdited?.db_table_relationship.destination_id || '',
    toField: relationToBeEdited?.db_table_relationship.target_column || '',
    relationshipType: relationToBeEdited?.db_table_relationship.joinType || '',
    description: relationToBeEdited?.db_table_relationship.description || '',
  };

  const handleSubmit = async (values: FormValues) => {
    if (isSubmitting) return;

    setIsSubmitting(true);
    const fromModel = limitedSemanticData.find(
      model => model.table_identifier === values.fromModel
    );
    const toModel = limitedSemanticData.find(model => model.table_identifier === values.toModel);

    if (!fromModel || !toModel) {
      console.error('Selected models not found');
      setIsSubmitting(false);
      return;
    }

    const relationshipData = {
      db_structure_id: selectedSchemaNode?.semanticData?.db_structure_id || '',
      db_engine_credential_id: fromModel.db_engine_credential_id || '',
      db_name: fromModel.db_name || '',
      db_schema: fromModel.db_schema || '',
      db_table_name: fromModel.db_table_name || '',
      db_table_relationship: {
        name:
          relationToBeEdited?.db_table_relationship.name ||
          `${fromModel.db_name}_${toModel.db_name}_Relation`,
        models: [fromModel.db_name, toModel.db_name],
        joinType: values.relationshipType,
        condition: `${fromModel.db_table_name}.${values.fromField} = ${toModel.db_table_name}.${values.toField}`,
        source_id: values.fromModel,
        source_column: values.fromField,
        target_column: values.toField,
        destination_id: values.toModel,
        description: values.description || '',
      },
    };

    try {
      if (relationToBeEdited) {
        await updateRelation({ ...relationshipData, id: relationToBeEdited.id });
      } else {
        await addNewRelation(relationshipData);
      }
      closeColumnDrawer();
    } catch (error) {
      console.error('Error saving relationship:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDialogOpenChange = (open: boolean) => {
    setOpenRelationshipDrawer(open);
    if (!open) {
      setRelationToBeEdited(null);
      setFromModelSearch('');
      setToModelSearch('');
    }
  };

  // Filter models based on search
  const filteredFromModels = limitedSemanticData.filter(model =>
    model.table_identifier.toLowerCase().includes(fromModelSearch.toLowerCase())
  );

  const filteredToModels = limitedSemanticData.filter(model =>
    model.table_identifier.toLowerCase().includes(toModelSearch.toLowerCase())
  );

  return (
    <Dialog open={openRelationshipDrawer} onOpenChange={handleDialogOpenChange}>
      <DialogContent size="lg" hasClose={false} className="pb-0">
        <div className="h-full relative">
          <div className=" flex justify-between mb-3">
            <div className="flex items-center gap-2">
              <RelationSvg
                width={16}
                height={16}
                color="currentColor"
                className="inline-block text-text"
              />
              <p className="text-gray-900">
                {relationToBeEdited ? 'Relationship' : 'Add New Relationship'}
              </p>
            </div>
            <DialogClose asChild>
              <Button variant="icon_ghost" size="icon_small">
                <X />
              </Button>
            </DialogClose>
          </div>
          <Formik
            initialValues={initialValues}
            validationSchema={validationSchema}
            onSubmit={handleSubmit}
            enableReinitialize={!!relationToBeEdited}
          >
            {({ values, setFieldValue }) => (
              <Form>
                {/* From */}
                <div className="space-y-4">
                  <div className="space-y-4">
                    <Label className="flex space-x-1">
                      From
                      {<span className="text-destructive">*</span>}
                      <span>
                        <Tooltip message={<p>Hello</p>}>
                          <Info className="text-gray-500 w-4 h-4 hover:cursor-pointer hover:text-primary" />
                        </Tooltip>
                      </span>
                    </Label>
                    <div className="flex gap-4 justify-between">
                      <SelectWithLabel
                        label="Model"
                        onValueChange={value => {
                          setFieldValue('fromModel', value);
                          handleColumnFetch(value, true);
                          setFromModelSearch('');
                        }}
                        value={values.fromModel}
                        disabled={!!relationToBeEdited}
                      >
                        <SelectTrigger className="min-h-[40px] flex items-center overflow-hidden min-w-0">
                          <SelectValue placeholder={selectedSchemaNode?.label || ''} />
                        </SelectTrigger>
                        <SelectContent>
                          {!relationToBeEdited && (
                            <div className="p-2">
                              <SelectSearch
                                value={fromModelSearch}
                                onChange={setFromModelSearch}
                                placeholder="Search models..."
                              />
                            </div>
                          )}
                          {!!relationToBeEdited ? (
                            <SelectItem value={values.fromModel} disabled>
                              {values.fromModel}
                            </SelectItem>
                          ) : (
                            filteredFromModels.map(model => (
                              <SelectItem key={model?.id} value={model.table_identifier}>
                                {model.table_identifier}
                              </SelectItem>
                            ))
                          )}
                        </SelectContent>
                      </SelectWithLabel>
                      <SelectWithLabel
                        label="Column"
                        onValueChange={value => setFieldValue('fromField', value)}
                        value={values.fromField}
                        disabled={fromColumnsLoading || !!relationToBeEdited}
                      >
                        <SelectTrigger className="min-h-[40px] flex items-center overflow-hidden min-w-0">
                          <SelectValue placeholder="Field" />
                          {fromColumnsLoading && (
                            <Loader2 className="h-4 w-4 ml-2 animate-spin text-gray-500" />
                          )}{' '}
                        </SelectTrigger>
                        <SelectContent>
                          {!!relationToBeEdited ? (
                            <SelectItem value={values.fromField} disabled>
                              {values.fromField}
                            </SelectItem>
                          ) : (
                            fromColumns.map(column => (
                              <SelectItem key={column} value={column}>
                                {column}
                              </SelectItem>
                            ))
                          )}
                        </SelectContent>
                      </SelectWithLabel>
                    </div>
                  </div>

                  {/* To */}
                  <div className="space-y-4">
                    <Label>
                      To
                      {<span className="text-destructive">*</span>}
                    </Label>
                    <div className="flex gap-4">
                      <SelectWithLabel
                        label="Model"
                        onValueChange={value => {
                          setFieldValue('toModel', value);
                          handleColumnFetch(value, false);
                          setToModelSearch('');
                        }}
                        value={values.toModel}
                        disabled={!!relationToBeEdited}
                      >
                        <SelectTrigger className="min-h-[40px] flex items-center overflow-hidden min-w-0">
                          <SelectValue placeholder="Model" />
                        </SelectTrigger>
                        <SelectContent>
                          {!relationToBeEdited && (
                            <div className="p-2">
                              <SelectSearch
                                value={toModelSearch}
                                onChange={setToModelSearch}
                                placeholder="Search models..."
                              />
                            </div>
                          )}
                          {!!relationToBeEdited ? (
                            <SelectItem value={values.toModel} disabled>
                              {values.toModel}
                            </SelectItem>
                          ) : (
                            filteredToModels.map(model => (
                              <SelectItem
                                key={model?.id}
                                value={model.table_identifier}
                                className="text-gray-700"
                              >
                                {model.table_identifier}
                              </SelectItem>
                            ))
                          )}
                        </SelectContent>
                      </SelectWithLabel>
                      <SelectWithLabel
                        label="Column"
                        onValueChange={value => setFieldValue('toField', value)}
                        value={values.toField}
                        disabled={toColumnsLoading || !!relationToBeEdited}
                      >
                        <SelectTrigger className="min-h-[40px] flex items-center overflow-hidden min-w-0">
                          <SelectValue placeholder="Field" />
                          {toColumnsLoading && (
                            <Loader2 className="h-4 w-4 ml-2 animate-spin text-gray-500" />
                          )}
                        </SelectTrigger>
                        <SelectContent>
                          {!!relationToBeEdited ? (
                            <SelectItem value={values.toField} disabled>
                              {values.toField}
                            </SelectItem>
                          ) : (
                            toColumns.map(column => (
                              <SelectItem key={column} value={column}>
                                {column}
                              </SelectItem>
                            ))
                          )}
                        </SelectContent>
                      </SelectWithLabel>
                    </div>
                  </div>

                  {/* Type */}
                  <div className="space-y-2">
                    <Label>
                      Type
                      {<span className="text-destructive">*</span>}
                    </Label>

                    <Select
                      onValueChange={value => setFieldValue('relationshipType', value)}
                      value={values.relationshipType}
                    >
                      <SelectTrigger
                        className={cn(
                          'w-full',
                          values.relationshipType ? 'text-text' : 'text-gray-400'
                        )}
                      >
                        <SelectValue placeholder="Select a relationship" />
                      </SelectTrigger>
                      <SelectContent>
                        {relationshipTypeOptions.map((type, index) => (
                          <SelectItem key={index} value={type.value}>
                            {type.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>Description</Label>
                    <Field
                      as="textarea"
                      name="description"
                      placeholder="Add context for this relationship..."
                      className="w-full border rounded-md p-2 text-sm focus:outline-none focus:ring-1 focus:ring-primary text-text"
                      rows={4}
                    />
                  </div>
                </div>
                <DialogFooter className="justify-end">
                  <div className="flex justify-end gap-2 w-full">
                    <DialogClose asChild>
                      <Button type="button" variant="ghost">
                        Cancel
                      </Button>
                    </DialogClose>
                    <Button type="submit" isLoading={isSubmitting}>
                      {relationToBeEdited ? 'Update' : 'Save'}
                    </Button>
                  </div>
                </DialogFooter>
              </Form>
            )}
          </Formik>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default EditRelationshipDrawer;
