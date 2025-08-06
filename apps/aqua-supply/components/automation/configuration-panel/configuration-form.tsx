import { useCallback } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select/select';
import { Formik, Form, Field } from 'formik';
import * as Yup from 'yup';
import { CronBuilder } from '../../cron-builder';
import cronstrue from 'cronstrue';
import { ConditionalRouter } from './components/conditional-router/conditional-router';
import { AIRouter } from './components/ai-router/ai-router';
import { PromptBuilder } from './components/prompt-builder/prompt-builder';
import { Plus, Minus, Scan } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useGetAgentsList } from '@/hooks/data-fetching/useAgent';
import { useGetKnowledgeBasesList } from '@/hooks/data-fetching/useKnowledgebase';
import React, { useEffect } from 'react';
import { useAutomation } from '@/contexts/automation-context';
import { useAutomationConfiguration } from '@/hooks/use-automation-configuration';
import { useProjectContext } from '@/contexts/project-context';

interface ConfigurationFormProps {
  nodeData: any;
  onChange: (values: any, isValid: boolean) => void;
}

interface ApiDropdownOption {
  label: string;
  value: string;
  s3_folder_name?: string;
}

function FormContent({
  formikProps,
  handleFormChange,
  renderContent,
  isConditionalRouterNode,
}: {
  formikProps: any;
  handleFormChange: (values: any, isValid: boolean) => void;
  renderContent: () => React.ReactNode;
  isConditionalRouterNode: boolean;
}) {
  const prevValues = React.useRef(formikProps.values);
  const prevIsValid = React.useRef(formikProps.isValid);
  const didMount = React.useRef(false);

  useEffect(() => {
    // On first render, call handleFormChange immediately to save initial values
    if (!didMount.current) {
      handleFormChange(formikProps.values, formikProps.isValid);
      didMount.current = true;
      prevValues.current = formikProps.values;
      prevIsValid.current = formikProps.isValid;
      return;
    }

    // On subsequent renders, only call handleFormChange if values/validity changed
    if (
      JSON.stringify(prevValues.current) !== JSON.stringify(formikProps.values) ||
      prevIsValid.current !== formikProps.isValid
    ) {
      handleFormChange(formikProps.values, formikProps.isValid);
      prevValues.current = formikProps.values;
      prevIsValid.current = formikProps.isValid;
    }
  }, [formikProps.values, formikProps.isValid, handleFormChange]);

  return (
    <Form
      className={`${
        isConditionalRouterNode ? 'space-y-0' : 'space-y-4'
      } overflow-y-auto max-h-[calc(100vh-200px)] pr-2`}
    >
      {renderContent()}
    </Form>
  );
}

export function ConfigurationForm({ nodeData, onChange }: ConfigurationFormProps) {
  const { currentProjectId } = useProjectContext();
  const agentQuery = useGetAgentsList({ project_id: currentProjectId || undefined });
  const knowledgeBaseQuery = useGetKnowledgeBasesList({
    project_id: currentProjectId || undefined,
  });
  const { workflowConfig } = useAutomation();
  const { reverseCompileConfiguration } = useAutomationConfiguration();
  const [compiledNodeConfig, setCompiledNodeConfig] = React.useState<any>(null);
  const [formKey, setFormKey] = React.useState<string>('');
  const { setOpenExapandedDialog } = useAutomation();

  // Get the compiled configuration for this node from the context
  useEffect(() => {
    if (workflowConfig && nodeData?.component_id?.value) {
      const nodeId = nodeData.component_id.value;
      // Check if node configuration exists in config or triggers
      const nodeConfig = workflowConfig.config?.[nodeId] || workflowConfig.triggers?.[nodeId];

      if (nodeConfig) {
        setCompiledNodeConfig(nodeConfig);
      } else {
        // Reset compiledNodeConfig when switching to a node without saved config
        setCompiledNodeConfig(null);
      }

      // Update form key whenever nodeData changes to ensure complete reset
      setFormKey(`node-${nodeId}-${Date.now()}`);
    }
  }, [workflowConfig, nodeData]);

  const handleFormChange = useCallback(
    (values: any, isValid: boolean) => {
      onChange(values, isValid);
    },
    [onChange]
  );

  const generateValidationSchema = () => {
    const schema: { [key: string]: any } = {};

    nodeData?.predefined_properties?.forEach((prop: any) => {
      // Initialize schema based on type
      switch (prop.type.toLowerCase()) {
        case 'counter':
        case 'number':
          schema[prop.id] = Yup.number().typeError('Must be a number');
          break;
        case 'boolean':
        case 'switch':
          schema[prop.id] = Yup.boolean();
          break;
        default:
          schema[prop.id] = Yup.string();
      }

      if (prop.is_required) {
        schema[prop.id] = schema[prop.id].required(`${prop.label} is required`);
      }

      // Add regex validation for string fields
      if (prop.regex_validation && prop.type.toLowerCase() === 'text') {
        schema[prop.id] = schema[prop.id].matches(
          new RegExp(prop.regex_validation),
          `Invalid ${prop.label.toLowerCase()} format`
        );
      }

      if (prop.type === 'extendable_component_by_bracket') {
        schema[prop.id] = Yup.array()
          .min(1, 'At least one path is required')
          .test('valid-paths', 'All paths must be valid', paths =>
            paths?.every((path: any) => path.isValid)
          );
      }
    });

    if (nodeData?.component_type?.toLowerCase() === 'trigger') {
      schema.schedule = Yup.string()
        .required('Schedule is required')
        .test('valid-cron', 'Invalid cron expression', value => {
          try {
            cronstrue.toString(value || '');
            return true;
          } catch {
            return false;
          }
        });
      schema.timezone = Yup.string().required('Timezone is required');
    }

    return Yup.object().shape(schema);
  };

  // Generate initial values from predefined properties
  const generateInitialValues = () => {
    // If we have a compiled configuration, use the reverseCompileConfiguration utility
    if (compiledNodeConfig) {
      return reverseCompileConfiguration(nodeData, compiledNodeConfig);
    }

    const initialValues: { [key: string]: any } = {};

    nodeData?.predefined_properties?.forEach((prop: any) => {
      initialValues[prop.id] = prop.default_value ?? '';
    });

    // Add schedule and timezone fields for trigger nodes
    if (nodeData?.component_type?.toLowerCase() === 'trigger') {
      initialValues.schedule = '';
      initialValues.timezone = 'UTC';
    }

    return initialValues;
  };

  const renderField = (property: any, field: any, form: any) => {
    const {
      id,
      label,
      type,
      options,
      default_value,
      is_required,
      tooltip,
      min_value,
      max_value,
      step_value,
      api_endpoint,
    } = property;

    const error = form.touched[id] && form.errors[id];
    const commonInputClasses =
      'bg-transparent border-input hover:bg-background-hover focus:ring-1 focus:ring-ring';

    switch (type.toLowerCase()) {
      case 'text':
      case 'number':
        return (
          <div className="space-y-2" key={id}>
            <Label>
              {label}
              {is_required && <span className="text-destructive">*</span>}
            </Label>
            <Input
              {...field}
              placeholder={default_value}
              title={tooltip}
              className={commonInputClasses}
            />
            {error && <p className="text-sm text-destructive">{error}</p>}
          </div>
        );

      case 'text_area':
        return (
          <div className="space-y-2" key={id}>
            <Label className="flex items-center">
              {label}
              {is_required && <span className="text-destructive">*</span>}
              <div className="flex-1 text-end">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 hover:bg-background-hover  border border-border bg-automation-action-bg"
                  onClick={() => setOpenExapandedDialog(property)}
                  title="Delete Node"
                >
                  <Scan className="h-4 w-4 text-gray-900" />
                </Button>
              </div>
            </Label>

            <Textarea
              {...field}
              placeholder={default_value}
              className="min-h-[80px] bg-transparent pr-10 resize-y"
            />
            {error && <p className="text-sm text-destructive">{error}</p>}
          </div>
        );

      case 'counter':
        return (
          <div className="space-y-2" key={id}>
            <Label>
              {label}
              {is_required && <span className="text-destructive">*</span>}
            </Label>
            <div className="relative">
              <Input
                {...field}
                type="text"
                readOnly
                value={
                  Number.isInteger(step_value || 1)
                    ? Math.round(field.value ?? default_value).toString()
                    : Number(field.value ?? default_value).toFixed(1)
                }
                className={`${commonInputClasses} text-center pr-8 pl-8`}
              />
              <div className="absolute inset-y-0 left-2 flex items-center">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-full px-2 hover:bg-transparent"
                  onClick={() => {
                    const currentValue = Number(field.value ?? default_value);
                    const newValue = Math.max(
                      min_value ?? -Infinity,
                      Number.isInteger(step_value || 1)
                        ? Math.round(currentValue - (step_value || 1))
                        : Number((currentValue - (step_value || 0.1)).toFixed(1))
                    );
                    form.setFieldValue(id, newValue);
                  }}
                >
                  <Minus className="h-4 w-4" />
                </Button>
              </div>
              <div className="absolute inset-y-0 right-2 flex items-center">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-full px-2 hover:bg-transparent"
                  onClick={() => {
                    const currentValue = Number(field.value ?? default_value);
                    const newValue = Math.min(
                      max_value ?? Infinity,
                      Number.isInteger(step_value || 1)
                        ? Math.round(currentValue + (step_value || 1))
                        : Number((currentValue + (step_value || 0.1)).toFixed(1))
                    );
                    form.setFieldValue(id, newValue);
                  }}
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
          </div>
        );

      case 'dropdown':
        return (
          <div className="space-y-2" key={id}>
            <Label>
              {label}
              {is_required && <span className="text-destructive">*</span>}
            </Label>
            <Select
              value={field.value}
              onValueChange={value => form.setFieldValue(id, value)}
              onOpenChange={() => form.setFieldTouched(id, true)}
            >
              <SelectTrigger
                className={field?.value ? 'bg-transparent h-9' : 'bg-transparent h-9 text-gray-400'}
              >
                <SelectValue placeholder={`Select ${label}`} />
              </SelectTrigger>
              <SelectContent>
                {options?.map((option: any) => (
                  <SelectItem
                    key={typeof option === 'string' ? option : option.value}
                    value={typeof option === 'string' ? option : option.value}
                  >
                    {typeof option === 'string' ? option : option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {error && <p className="text-sm text-destructive">{error}</p>}
          </div>
        );

      case 'boolean':
      case 'switch':
        return (
          <div className="flex items-center justify-between" key={id}>
            <Label>
              {label}
              {is_required && <span className="text-destructive">*</span>}
            </Label>
            <Switch
              checked={field.value}
              onCheckedChange={checked => form.setFieldValue(id, checked)}
            />
            {error && <p className="text-sm text-destructive">{error}</p>}
          </div>
        );

      case 'extendable_component_by_bracket':
        // Get initialConnectors from compiled config if available
        const initialConnectors =
          compiledNodeConfig &&
          (nodeData?.component_type?.toLowerCase() === 'ai prompt' ||
            nodeData?.component_type?.toLowerCase() === 'static prompt')
            ? reverseCompileConfiguration(nodeData, compiledNodeConfig)[id]
            : undefined;

        return (
          <PromptBuilder
            key={id}
            property={property}
            onChange={values => {
              form.setFieldValue(id, values);
            }}
            initialConnectors={initialConnectors}
          />
        );

      case 'api_dropdown':
        // Check for both formats: "knowledge-base" and "knowledge_base" or "knowledgebase"
        const isAgentEndpoint = api_endpoint?.includes('agents') || false;
        const isKnowledgeBaseEndpoint =
          api_endpoint?.includes('knowledge') || api_endpoint?.includes('kb') || false;

        // Use the already fetched data from the hooks at component level
        let apiData: ApiDropdownOption[] = [];

        if (isAgentEndpoint && agentQuery.data?.data?.agents) {
          apiData = agentQuery.data.data.agents.map((agent: any) => ({
            label: agent.name,
            value: agent.id,
          }));
        } else if (isKnowledgeBaseEndpoint && knowledgeBaseQuery.data?.data?.knowledge_bases) {
          // The new hook returns knowledge_bases nested inside data
          apiData = knowledgeBaseQuery.data.data.knowledge_bases.map((kb: any) => ({
            label: kb.name,
            value: kb.id,
            s3_folder_name: kb.s3_folder_name,
          }));
        }

        // Default to empty array if no data
        if (!apiData) {
          apiData = [];
        }

        const isLoading = isAgentEndpoint
          ? agentQuery.isLoading
          : isKnowledgeBaseEndpoint
          ? knowledgeBaseQuery.isLoading
          : false;

        return (
          <div className="space-y-2" key={id}>
            <Label>
              {label}
              {is_required && <span className="text-destructive">*</span>}
            </Label>
            <Select
              value={field.value}
              onValueChange={value => {
                const selectedOption = apiData.find(option => option.value === value);
                form.setFieldValue(id, value);
                if (isKnowledgeBaseEndpoint && selectedOption?.s3_folder_name) {
                  form.setFieldValue(`s3_folder_name`, selectedOption.s3_folder_name);
                }
              }}
              onOpenChange={() => form.setFieldTouched(id, true)}
              disabled={isLoading}
            >
              <SelectTrigger
                className={field?.value ? 'bg-transparent h-9' : 'bg-transparent h-9 text-gray-400'}
              >
                <SelectValue
                  placeholder={`Select ${label}`}
                  className={!field.value ? 'text-muted-foreground' : ''}
                />
              </SelectTrigger>
              <SelectContent className="bg-background-second">
                {apiData?.map((option: ApiDropdownOption) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {error && <p className="text-sm text-destructive">{error}</p>}
          </div>
        );

      default:
        return null;
    }
  };

  const handleAIRouterChange = useCallback(
    (values: any[], isValid: boolean) => {
      onChange({ paths: values }, isValid);
    },
    [onChange]
  );

  if (!nodeData?.predefined_properties) return null;

  const isTriggerNode = nodeData.component_type?.toLowerCase() === 'trigger';
  const isConditionalRouterNode = nodeData.component_type?.toLowerCase() === 'conditional router';
  const isAIRouterNode = nodeData.component_type?.toLowerCase() === 'ai-router';

  const renderContent = () => {
    if (isTriggerNode) {
      // Get initial schedule data from compiled config if available
      const initialValues = compiledNodeConfig
        ? reverseCompileConfiguration(nodeData, compiledNodeConfig)
        : {};

      return (
        <div className="space-y-2">
          <CronBuilder
            onChange={(cronConfig, isValid) => {
              onChange(
                {
                  schedule: cronConfig.schedule,
                  schedule_type: cronConfig.schedule_type,
                  minute: cronConfig.minute,
                  time: cronConfig.time,
                  day_of_week: cronConfig.day_of_week,
                  day_of_month: cronConfig.day_of_month,
                  timezone: cronConfig.timezone,
                },
                isValid
              );
            }}
            initialValues={{
              schedule: initialValues.schedule,
              schedule_type: initialValues.schedule_type,
              minute: initialValues.minute,
              time: initialValues.time,
              day_of_week: initialValues.day_of_week,
              day_of_month: initialValues.day_of_month,
              timezone: initialValues.timezone,
            }}
          />
        </div>
      );
    }

    if (isConditionalRouterNode) {
      return nodeData.predefined_properties.map((property: any) => {
        if (property.type === 'extendable_component_by_button') {
          // Get initialPaths from compiled config if available
          const initialPaths = compiledNodeConfig
            ? reverseCompileConfiguration(nodeData, compiledNodeConfig).paths
            : undefined;

          return (
            <ConditionalRouter
              key={property.id}
              property={property}
              onChange={(values, isValid) => {
                onChange({ paths: values }, isValid);
              }}
              initialPaths={initialPaths}
            />
          );
        }
        return (
          <Field key={property.id} name={property.id}>
            {({ field, form }: any) => renderField(property, field, form)}
          </Field>
        );
      });
    } else if (isAIRouterNode) {
      return nodeData.predefined_properties.map((property: any) => {
        if (property.type === 'extendable_component_by_bracket') {
          // Get initialPaths from compiled config if available
          const initialPaths = compiledNodeConfig
            ? reverseCompileConfiguration(nodeData, compiledNodeConfig).paths
            : undefined;

          return (
            <AIRouter
              key={property.id}
              property={property}
              onChange={handleAIRouterChange}
              initialPaths={initialPaths}
            />
          );
        }
        return null;
      });
    }
    return nodeData.predefined_properties.map((property: any) => (
      <Field key={property.id} name={property.id}>
        {({ field, form }: any) => renderField(property, field, form)}
      </Field>
    ));
  };

  return (
    <Formik
      key={formKey}
      initialValues={generateInitialValues()}
      validationSchema={generateValidationSchema()}
      onSubmit={() => {}}
      validateOnMount
      validateOnChange
      validateOnBlur
    >
      {formikProps => (
        <FormContent
          formikProps={formikProps}
          handleFormChange={handleFormChange}
          renderContent={renderContent}
          isConditionalRouterNode={isConditionalRouterNode}
        />
      )}
    </Formik>
  );
}
