import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select/select';
import { Formik, Form, FormikProps } from 'formik';
import * as Yup from 'yup';
import PencilSvg from '../../../../../public/images/pencilSvg';
import React, { useState, useEffect, useRef } from 'react';
import { useTheme } from 'next-themes';
import { useAutomation } from '@/contexts/automation-context';
import { X, Check, ChevronLeft } from 'lucide-react';
import Image from 'next/image';

interface PathFormProps {
  path: any;
  properties: any[];
  onSave: (values: any) => void;
  onClose: () => void;
}

function FormContent({
  formikProps,
  path,
  onSave,
  onClose,
  properties,
  renderHeader,
}: {
  formikProps: FormikProps<any>;
  path: any;
  onSave: (values: any) => void;
  onClose: () => void;
  properties: any[];
  renderHeader: (formikProps: FormikProps<any>) => React.ReactNode;
}) {
  const prevValuesRef = useRef<any>(null);
  const isFirstRun = useRef(true);

  useEffect(() => {
    if (isFirstRun.current) {
      isFirstRun.current = false;
      prevValuesRef.current = JSON.stringify(formikProps.values);
      return;
    }

    const currentValuesString = JSON.stringify(formikProps.values);
    if (prevValuesRef.current === currentValuesString) {
      return;
    }

    prevValuesRef.current = currentValuesString;
  }, [
    formikProps.values,
    formikProps.isValid,
    formikProps.errors,
    formikProps.touched.input_edge_name,
  ]);

  const handleClose = (e: React.MouseEvent) => {
    e.preventDefault();
    onClose();
  };

  return (
    <Form className="space-y-4" onSubmit={e => e.preventDefault()}>
      <div className="flex items-center justify-between">
        {renderHeader(formikProps)}
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={handleClose}
          className="hover:bg-background-hover"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>

      {properties.map(prop => {
        if (prop.id === 'input_edge_name') return null;

        return (
          <div key={prop.id} className="space-y-2">
            <Label className="text-text">
              {prop.label}
              {prop.is_required && <span className="text-destructive">*</span>}
            </Label>
            {prop.type === 'dropdown' ? (
              <Select
                value={formikProps.values[prop.id]}
                onValueChange={value => {
                  // Update formik state
                  formikProps.setFieldValue(prop.id, value);

                  // Create updated path object with the new value
                  const updatedValues = {
                    ...path,
                    name: formikProps.values.input_edge_name,
                    conditions: {
                      ...Object.keys(formikProps.values).reduce((acc, key) => {
                        if (key !== 'input_edge_name') {
                          acc[key] = formikProps.values[key];
                        }
                        return acc;
                      }, {} as Record<string, any>),
                      [prop.id]: value, // Use the new value directly
                    },
                  };

                  // Save the updated values immediately
                  onSave(updatedValues);
                }}
              >
                <SelectTrigger>
                  <SelectValue
                    placeholder={`Select ${prop.label}`}
                    className={!formikProps.values[prop.id] ? 'text-gray-400' : ''}
                  />
                </SelectTrigger>
                <SelectContent className="bg-background-second">
                  {prop.options?.map((option: any) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <Input
                name={prop.id}
                value={formikProps.values[prop.id]}
                onChange={e => {
                  const newValue = e.target.value;
                  // Update formik state
                  formikProps.handleChange(e);

                  // Create updated path object with the new value
                  const updatedValues = {
                    ...path,
                    name: formikProps.values.input_edge_name,
                    conditions: {
                      ...Object.keys(formikProps.values).reduce((acc, key) => {
                        if (key !== 'input_edge_name' && key !== prop.id) {
                          acc[key] = formikProps.values[key];
                        }
                        return acc;
                      }, {} as Record<string, any>),
                      [prop.id]: newValue, // Use the new value directly
                    },
                  };

                  // Save the updated values immediately
                  onSave(updatedValues);
                }}
                placeholder={prop.placeholder}
              />
            )}
            {formikProps.touched[prop.id] && formikProps.errors[prop.id] && (
              <p className="text-sm text-destructive">{String(formikProps.errors[prop.id])}</p>
            )}
          </div>
        );
      })}
    </Form>
  );
}

export function PathForm({ path, properties, onSave, onClose }: PathFormProps) {
  const [isEditing, setIsEditing] = useState(false);
  const { theme } = useTheme();
  const { selectedNode } = useAutomation();

  const generateValidationSchema = () => {
    const schema: { [key: string]: any } = {
      input_edge_name: Yup.string().required('Name is required'),
    };
    properties.forEach((prop: any) => {
      if (prop.id !== 'input_edge_name') {
        let fieldSchema = Yup.string();
        if (prop.is_required) {
          fieldSchema = fieldSchema.required(`${prop.label} is required`);
        }
        schema[prop.id] = fieldSchema;
      }
    });
    return Yup.object().shape(schema);
  };

  const generateInitialValues = () => {
    const values: { [key: string]: any } = {
      input_edge_name: path.name,
    };
    properties.forEach((prop: any) => {
      if (prop.id !== 'input_edge_name') {
        values[prop.id] = path.conditions[prop.id] || '';
      }
    });
    return values;
  };

  const validateName = (name: string) => {
    const nameProperty = properties.find(prop => prop.id === 'input_edge_name');
    if (nameProperty?.regex_validation) {
      const regex = new RegExp(nameProperty.regex_validation);
      return regex.test(name);
    }
    return true;
  };

  const renderHeader = (formikProps: FormikProps<any>) => {
    const isNameValid = validateName(formikProps.values.input_edge_name);
    const nameError = formikProps.touched.input_edge_name && formikProps.errors.input_edge_name;

    return (
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="hover:bg-background-hover p-2 rounded-md"
            onClick={onClose}
          >
            <ChevronLeft className="w-4 h-4" />
          </Button>
          {selectedNode?.icon && (
            <Image
              src={
                theme === 'dark'
                  ? selectedNode.icon.dark || '/placeholder.svg'
                  : selectedNode.icon.light || '/placeholder.svg'
              }
              alt="Node icon"
              className="w-5 h-5"
              width={20}
              height={20}
            />
          )}

          {isEditing ? (
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-2">
                <Input
                  name="input_edge_name"
                  value={formikProps.values.input_edge_name}
                  onChange={e => {
                    // Only update formik state without immediately saving
                    formikProps.handleChange(e);
                  }}
                  onBlur={formikProps.handleBlur}
                  className={`h-7 w-[200px] text-text ${!isNameValid ? 'border-destructive' : ''}`}
                  autoFocus
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="hover:bg-background-hover p-2 rounded-md"
                  onClick={() => {
                    // Only save when the check button is clicked
                    const newName = formikProps.values.input_edge_name;
                    if (newName && isNameValid) {
                      const updatedValues = {
                        ...path,
                        name: newName,
                        conditions: Object.keys(formikProps.values).reduce((acc, key) => {
                          if (key !== 'input_edge_name') {
                            acc[key] = formikProps.values[key];
                          }
                          return acc;
                        }, {} as Record<string, any>),
                      };
                      onSave(updatedValues);
                      setIsEditing(false);
                    }
                  }}
                  disabled={!isNameValid}
                >
                  <Check className={`w-4 h-4 ${!isNameValid ? 'text-gray-400' : ''}`} />
                </Button>
              </div>
              {nameError && <p className="text-sm text-destructive">{String(nameError)}</p>}
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <span className="text-lg text-text font-semibold">
                {formikProps.values.input_edge_name}
              </span>
              <button
                type="button"
                className="hover:bg-background-hover p-2 rounded-md"
                onClick={() => setIsEditing(true)}
              >
                <PencilSvg className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="p-4">
      <Formik
        key={path.id}
        initialValues={generateInitialValues()}
        validationSchema={generateValidationSchema()}
        onSubmit={(values, { setSubmitting }) => {
          const updatedValues = {
            ...path,
            name: values.input_edge_name,
            conditions: Object.keys(values).reduce((acc, key) => {
              if (key !== 'input_edge_name') {
                acc[key] = values[key];
              }
              return acc;
            }, {} as Record<string, any>),
          };
          onSave(updatedValues);
          setSubmitting(false);
        }}
        validateOnChange
        validateOnBlur
      >
        {formikProps => (
          <FormContent
            formikProps={formikProps}
            path={path}
            onSave={onSave}
            onClose={onClose}
            properties={properties}
            renderHeader={renderHeader}
          />
        )}
      </Formik>
    </div>
  );
}
