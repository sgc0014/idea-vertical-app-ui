import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select/select';
import { Textarea } from '@/components/ui/textarea';
import { Tooltip } from '@/components/ui/tooltip';
import { relationshipTypeOptions, useKnowledgeBase } from '@/contexts/knowledge-base-context';
import {
  GetTableDetailsPayload,
  TableRelationshipData,
  useGetTableDetails,
} from '@/hooks/data-fetching/useKnowledgebase';
import { cn } from '@/lib/utils';
import { Field, Form, Formik, useFormikContext } from 'formik';
import debounce from 'lodash/debounce';
import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as Yup from 'yup';
import { MultiSelect } from '@/components/ui/multi-select';

interface FormValues {
  sourceModel: string;
  targetModel: string;
  sourceColumn: string;
  targetColumn: string;
  joinType: string;
  description: string;
}

const validationSchema = Yup.object().shape({
  sourceModel: Yup.string().required('Source model is required'),
  targetModel: Yup.string().required('Target model is required'),
  sourceColumn: Yup.string().required('Source column is required'),
  targetColumn: Yup.string().required('Target column is required'),
  joinType: Yup.string().required('Join type is required'),
  description: Yup.string(),
});

interface EditRelationshipProps {
  relationship: TableRelationshipData;
  className?: string;
  onChange: (relationship: {
    id: string;
    db_table_relationship: {
      name: string;
      models: string[];
      joinType: string;
      condition: string;
      source_id: string;
      source_column: string;
      target_column: string;
      destination_id: string;
      description: string;
    };
    db_table_name: string;
    db_name: string;
    db_schema: string;
  }) => void;
  popoverContainer?: HTMLElement | null;
}
// Form observer component to watch for value changes
const FormObserver = memo(
  ({ debouncedOnChange }: { debouncedOnChange: (values: FormValues) => void }) => {
    const { values } = useFormikContext<FormValues>();
    const prevValuesRef = useRef(values);

    useEffect(() => {
      if (JSON.stringify(prevValuesRef.current) !== JSON.stringify(values)) {
        debouncedOnChange(values);
        prevValuesRef.current = values;
      }
    }, [values, debouncedOnChange]);

    return null;
  }
);
FormObserver.displayName = 'FormObserver';

const TruncatedValueWithTooltip = memo(({ text }: { text: string }) => {
  const spanRef = useRef<HTMLSpanElement>(null);
  const [isTruncated, setIsTruncated] = useState(false);

  useEffect(() => {
    const el = spanRef.current;
    if (el) {
      setIsTruncated(el.scrollWidth > el.clientWidth);
    }
  }, [text]);

  return (
    <Tooltip message={text} render={isTruncated}>
      <span
        ref={spanRef}
        className="truncate inline-block align-middle whitespace-nowrap overflow-hidden"
        style={{ verticalAlign: 'middle', maxWidth: '100%' }}
      >
        {text}
      </span>
    </Tooltip>
  );
});
TruncatedValueWithTooltip.displayName = 'TruncatedValueWithTooltip';

const columnCache = new Map<string, string[]>();

function EditRelationship({
  relationship,
  onChange,
  className,
  popoverContainer,
}: EditRelationshipProps) {
  const { limitedSemanticData } = useKnowledgeBase();
  const [sourceColumnsLoading, setSourceColumnsLoading] = useState(false);
  const [destinationColumnsLoading, setDestinationColumnsLoading] = useState(false);

  const [fetchedColumns, setFetchedColumns] = useState<string[]>(() => {
    const initialColumns = new Set(
      [
        relationship?.db_table_relationship?.source_column,
        relationship?.db_table_relationship?.target_column,
      ].filter(Boolean)
    );
    return Array.from(initialColumns);
  });

  const { mutateAsync: getTableDetails } = useGetTableDetails();

  const debouncedOnChange = useMemo(
    () =>
      debounce((values: FormValues) => {
        const payload = {
          id: relationship.id,
          db_table_relationship: {
            name: relationship.db_table_name,
            models: [values.sourceModel, values.targetModel],
            joinType: values.joinType,
            condition: relationship.db_table_relationship?.condition || '',
            source_id: values.sourceModel,
            source_column: values.sourceColumn,
            target_column: values.targetColumn,
            destination_id: values.targetModel,
            description: values.description,
          },
          db_table_name: relationship.db_table_name,
          db_name: relationship.db_name,
          db_schema: relationship.db_schema,
        };
        onChange(payload);
      }, 500),
    [relationship, onChange]
  );

  useEffect(() => {
    return () => {
      debouncedOnChange.cancel();
    };
  }, [debouncedOnChange]);

  const modelOptions = useMemo(() => {
    const combinedModels = [
      ...(limitedSemanticData?.map(semantic => semantic.table_identifier) || []),
    ];
    return [...new Set(combinedModels)];
  }, [limitedSemanticData]);

  const initialValues: FormValues = {
    sourceModel: relationship?.db_table_relationship?.source_id || '',
    targetModel: relationship?.db_table_relationship?.destination_id || '',
    sourceColumn: relationship?.db_table_relationship?.source_column || '',
    targetColumn: relationship?.db_table_relationship?.target_column || '',
    joinType: relationship?.db_table_relationship?.joinType || 'ONE_TO_ONE',
    description: relationship?.db_table_relationship?.description || '',
  };
  const handleColumnClick = useCallback(
    async ({
      tableName,
      dbName,
      dbSchema,
      dbCredentials,
      isSource = false,
    }: {
      tableName: string;
      dbName: string;
      dbSchema: string;
      dbCredentials: string;
      isSource?: boolean;
    }) => {
      const cacheKey = `${relationship.id}-${dbName}.${dbSchema}.${tableName}`;
      if (columnCache.has(cacheKey)) {
        const cachedColumns = columnCache.get(cacheKey) || [];
        setFetchedColumns(prev => [...new Set([...prev, ...cachedColumns])]);
        return;
      }

      if (isSource) setSourceColumnsLoading(true);
      else setDestinationColumnsLoading(true);

      const data = {
        db_engine_credential_id: dbCredentials,
        table_name: tableName,
        db_name: dbName,
        schema_name: dbSchema,
      } as GetTableDetailsPayload;

      try {
        const result = await getTableDetails(data);
        if (result?.data?.results) {
          const newColumns = result.data.results.map(column => column.column_name);
          columnCache.set(cacheKey, newColumns);
          setFetchedColumns(prev => [...new Set([...prev, ...newColumns])]);
        }
      } catch (error) {
        console.error('Error fetching columns:', error);
      } finally {
        if (isSource) setSourceColumnsLoading(false);
        else setDestinationColumnsLoading(false);
      }
    },
    [getTableDetails, relationship.id]
  );

  return (
    <div>
      <Formik
        initialValues={initialValues}
        validationSchema={validationSchema}
        onSubmit={values => debouncedOnChange(values)}
        enableReinitialize
      >
        {({ values, setFieldValue }) => (
          <Form>
            <FormObserver debouncedOnChange={debouncedOnChange} />
            <div
              className={cn(
                'grid grid-cols-[1fr_1fr_18%_1fr] gap-6 items-start bg-background-second w-full',
                className
              )}
            >
              {/* From Section */}
              <div className="md:col-span-1 space-y-4 min-w-0">
                <p className="block md:hidden font-medium">From</p>
                <div className="w-full">
                  <MultiSelect
                    label="Model"
                    mode="single"
                    animation={0}
                    options={modelOptions.map(option => ({ label: option, value: option }))}
                    onValueChange={value => setFieldValue('sourceModel', value[0] || '')}
                    defaultValue={values.sourceModel ? [values.sourceModel] : []}
                    placeholder="Select model"
                    className="min-h-[40px]"
                    popoverContainer={popoverContainer}
                    popoverContentSide="top"
                  />
                </div>
                <div className="relative w-full">
                  <MultiSelect
                    label="Column"

                    mode="single"
                    options={fetchedColumns.map(option => ({ label: option, value: option }))}
                    onValueChange={value => setFieldValue('sourceColumn', value[0] || '')}
                    defaultValue={values.sourceColumn ? [values.sourceColumn] : []}
                    placeholder="Select column"
                    className="min-h-[40px]"
                    isLoading={sourceColumnsLoading}
                    popoverContainer={popoverContainer}
                    popoverContentSide="top"
                    onClick={async () => {
                      if (!sourceColumnsLoading) {
                        await handleColumnClick({
                          tableName: values.sourceModel,
                          dbName: relationship?.db_name,
                          dbSchema: relationship?.db_schema ?? '',
                          dbCredentials: relationship?.db_engine_credential_id,
                          isSource: true,
                        });
                      }
                    }}
                  />
                </div>
              </div>

              {/* To Section */}
              <div className="md:col-span-1 space-y-4 min-w-0">
                <p className="block md:hidden font-medium">To</p>
                <div className="w-full">
                  <MultiSelect
                  label="Model"
                    mode="single"
                    options={modelOptions.map(option => ({ label: option, value: option }))}
                    onValueChange={value => setFieldValue('targetModel', value[0] || '')}
                    defaultValue={values.targetModel ? [values.targetModel] : []}
                    placeholder="Select model"
                    className="min-h-[40px]"
                    popoverContainer={popoverContainer}
                    popoverContentSide="top"
                  />
                </div>
                <div className="relative w-full">
                  <MultiSelect
                    label="Column"
                    mode="single"
                    options={fetchedColumns.map(option => ({ label: option, value: option }))}
                    onValueChange={value => setFieldValue('targetColumn', value[0] || '')}
                    defaultValue={values.targetColumn ? [values.targetColumn] : []}
                    placeholder="Select column"
                    className="min-h-[40px]"
                    isLoading={destinationColumnsLoading}
                    popoverContainer={popoverContainer}
                    popoverContentSide="top"
                    onClick={async () => {
                      if (!destinationColumnsLoading) {
                        await handleColumnClick({
                          tableName: values.targetModel.includes('.')
                            ? values.targetModel.split('.').pop() || ''
                            : values.targetModel,
                          dbName: relationship?.db_name,
                          dbSchema: relationship?.db_schema ?? '',
                          dbCredentials: relationship?.db_engine_credential_id,
                          isSource: false,
                        });
                      }
                    }}
                  />
                </div>
              </div>

              {/* Type Section */}
              <div className="md:col-span-1 h-full block md:flex items-center min-w-0">
                <p className="block md:hidden mb-2 font-medium">Type</p>
                <Select
                  value={values.joinType}
                  onValueChange={value => setFieldValue('joinType', value)}
                >
                  <SelectTrigger className="min-h-[40px]">
                    <SelectValue className="truncate" />
                  </SelectTrigger>
                  <SelectContent>
                    {relationshipTypeOptions.map(option => (
                      <SelectItem key={option.value} value={option.value} className="truncate">
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Description Section */}
              <div className="md:col-span-1 !py-0 flex items-center my-auto justify-center min-w-0">
                <div className="w-full h-full flex items-center">
                  <Field
                    as={Textarea}
                    name="description"
                    placeholder="Description"
                    className="resize-none mb-2 md:mb-0 w-full"
                  />
                </div>
              </div>
            </div>
          </Form>
        )}
      </Formik>
    </div>
  );
}

export default memo(EditRelationship);
