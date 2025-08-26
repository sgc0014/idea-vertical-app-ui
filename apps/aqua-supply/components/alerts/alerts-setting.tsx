'use client';

/**
 * Alert Settings Component
 * 
 * This component handles alert type toggles and recipient management for different stages.
 * 
 * API Integration:
 * - Recipients are stored in the alert context with the following structure:
 *   - grading_yield_anomalies_recipients: { add: string[], remove: string[] }
 *   - grading_quality_issues_recipients: { add: string[], remove: string[] }
 *   - cooking_process_delays_recipients: { add: string[], remove: string[] }
 *   - cooking_quality_issues_recipients: { add: string[], remove: string[] }
 *   - packing_yield_anomalies_recipients: { add: string[], remove: string[] }
 *   - packing_quality_issues_recipients: { add: string[], remove: string[] }
 *   - soaking_yield_anomalies_recipients: { add: string[], remove: string[] }
 *   - soaking_process_delays_recipients: { add: string[], remove: string[] }
 *   - soaking_quality_issues_recipients: { add: string[], remove: string[] }
 * 
 * - Phone number validation is implemented with basic regex validation
 * - Recipients are synced with the alert context and saved via the API
 */

import { useState, useEffect } from 'react';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { AlertTriangle, Zap, Clock, X, Plus, MessageCircle, Settings } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAlert } from '@/contexts/alert-context';

interface AlertSettingsProps {
  className?: string;
}

// Define the structure based on the manifest
interface AlertType {
  id: string;
  type: 'toggle' | 'phone_list';
  label: string;
  description?: string;
  default?: boolean;
  icon?: string;
  input?: {
    type: string;
    placeholder: string;
  };
  actions?: Array<{
    type: string;
    label: string;
    icon?: string;
  }>;
}

interface Stage {
  stage: string;
  alerts: AlertType[];
}

interface Section {
  type: string;
  title: string;
  icon?: string;
  items?: AlertType[];
  stages?: Stage[];
}

interface AlertSettingsData {
  title: string;
  icon: string;
  sections: Section[];
}

// Manifest data structure
const alertSettingsData: AlertSettingsData = {
  title: "Alert Settings",
  icon: "https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/supply-chain-icons/settings.svg",
  sections: [
    {
      type: "section",
      title: "Alert Types",
      items: [
        {
          id: "yield_anomalies",
          type: "toggle",
          label: "Yield Anomalies",
          description: "Weight loss threshold alerts",
          default: true,
          icon: "https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/supply-chain-icons/triangle-alert.svg"
        },
        {
          id: "process_delays",
          type: "toggle",
          label: "Process Delays",
          description: "Stage timing deviations",
          default: true,
          icon: "https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/supply-chain-icons/clock.svg"
        },
        {
          id: "quality_issues",
          type: "toggle",
          label: "Quality Issues",
          description: "Temperature & process anomalies",
          default: true,
          icon: "https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/supply-chain-icons/zap.svg"
        }
      ]
    },
    {
      type: "section",
      title: "Alert Type & Stage-Specific Recipients",
      icon: "https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/supply-chain-icons/message-circle.svg",
      stages: [
        {
          stage: "Grading Stage",
          alerts: [
            {
              id: "grading_yield_anomalies_recipients",
              type: "phone_list",
              label: "Yield Anomalies",
              icon: "https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/supply-chain-icons/triangle-alert.svg",
              input: {
                type: "number",
                placeholder: "Enter phone number"
              },
              actions: [
                {
                  type: "button",
                  label: "Add",
                  icon: "https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/supply-chain-icons/plus.svg"
                }
              ]
            },
            {
              id: "grading_quality_issues_recipients",
              type: "phone_list",
              label: "Quality Issues",
              icon: "https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/supply-chain-icons/zap.svg",
              input: {
                type: "number",
                placeholder: "Enter phone number"
              },
              actions: [
                {
                  type: "button",
                  label: "Add",
                  icon: "https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/supply-chain-icons/plus.svg"
                }
              ]
            }
          ]
        },
        {
          stage: "Soaking Stage",
          alerts: [
            {
               id: "soaking_yield_anomalies_recipients",
              type: "phone_list",
              label: "Yield Anomalies",
              icon: "https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/supply-chain-icons/triangle-alert.svg",
              input: {
                type: "number",
                placeholder: "Enter phone number"
              },
              actions: [
                {
                  type: "button",
                  label: "Add",
                  icon: "https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/supply-chain-icons/plus.svg"
                }
              ]
            },
            {
              id: "soaking_process_delays_recipients",
              type: "phone_list",
              label: "Process Delays",
              icon: "https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/supply-chain-icons/clock.svg",
              input: {
                type: "number",
                placeholder: "Enter phone number"
              },
              actions: [
                {
                  type: "button",
                  label: "Add",
                  icon: "https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/supply-chain-icons/plus.svg"
                }
              ]
            },
            {
              id: "soaking_quality_issues_recipients",
              type: "phone_list",
              label: "Quality Issues",
              icon: "https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/supply-chain-icons/zap.svg",
              input: {
                type: "number",
                placeholder: "Enter phone number"
              },
              actions: [
                {
                  type: "button",
                  label: "Add",
                  icon: "https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/supply-chain-icons/plus.svg"
                }
              ]
            }
          ]
        },
        {
          stage: "Cooking Stage",
          alerts: [
            {
              id: "cooking_process_delays_recipients",
              type: "phone_list",
              label: "Process Delays",
              icon: "https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/supply-chain-icons/clock.svg",
              input: {
                type: "number",
                placeholder: "Enter phone number"
              },
              actions: [
                {
                  type: "button",
                  label: "Add",
                  icon: "https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/supply-chain-icons/plus.svg"
                }
              ]
            },
            {
              id: "cooking_quality_issues_recipients",
              type: "phone_list",
              label: "Quality Issues",
              icon: "https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/supply-chain-icons/zap.svg",
              input: {
                type: "number",
                placeholder: "Enter phone number"
              },
              actions: [
                {
                  type: "button",
                  label: "Add",
                  icon: "https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/supply-chain-icons/plus.svg"
                }
              ]
            }
          ]
        },
        {
          stage: "Packing Stage",
          alerts: [
            {
              id: "packing_yield_anomalies_recipients",
              type: "phone_list",
              label: "Yield Anomalies",
              icon: "https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/supply-chain-icons/triangle-alert.svg",
              input: {
                type: "number",
                placeholder: "Enter phone number"
              },
              actions: [
                {
                  type: "button",
                  label: "Add",
                  icon: "https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/supply-chain-icons/plus.svg"
                }
              ]
            },
            {
              id: "packing_quality_issues_recipients",
              type: "phone_list",
              label: "Quality Issues",
              icon: "https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/supply-chain-icons/zap.svg",
              input: {
                type: "number",
                placeholder: "Enter phone number"
              },
              actions: [
                {
                  type: "button",
                  label: "Add",
                  icon: "https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/supply-chain-icons/plus.svg"
                }
              ]
            }
          ]
        }
      ]
    }
  ]
};

export default function AlertSettings({ className }: AlertSettingsProps) {
  const { 
    alertSettings, 
    recipients: contextRecipients,
    toggleAlertType, 
    addRecipient: addRecipientToContext, 
    removeRecipient: removeRecipientFromContext,
    updateRecipients: updateRecipientsInContext
  } = useAlert();
  
  // Dynamic state management based on manifest
  const [alertTypeStates, setAlertTypeStates] = useState<Record<string, boolean>>(() => {
    const initialStates: Record<string, boolean> = {};
    alertSettingsData.sections.forEach(section => {
      if (section.items) {
        section.items.forEach(alertType => {
          initialStates[alertType.id] = alertType.default ?? false;
        });
      }
    });
    return initialStates;
  });

  // Use recipients from context instead of local state
  const recipients = contextRecipients;

  const [inputValues, setInputValues] = useState<Record<string, string>>(() => {
    const initialInputs: Record<string, string> = {};
    alertSettingsData.sections.forEach(section => {
      if (section.stages) {
        section.stages.forEach(stage => {
          stage.alerts.forEach(alert => {
            initialInputs[alert.id] = '';
          });
        });
      }
    });
    return initialInputs;
  });

  // Validation state for phone numbers
  const [inputErrors, setInputErrors] = useState<Record<string, string>>({});

  // Sync with context when alertSettings changes
  useEffect(() => {
    // Update alert type states from context
    const newAlertTypeStates: Record<string, boolean> = {};
    alertSettings.alert_types.forEach(alertType => {
      newAlertTypeStates[alertType.alert_types] = alertType.is_active;
    });
    setAlertTypeStates(newAlertTypeStates);
  }, [alertSettings]);

  // Helper functions
  const getIconComponent = (iconUrl: string) => {
    if (iconUrl.includes('triangle-alert')) return AlertTriangle;
    if (iconUrl.includes('zap')) return Zap;
    if (iconUrl.includes('clock')) return Clock;
    if (iconUrl.includes('message-circle')) return MessageCircle;
    if (iconUrl.includes('settings')) return Settings;
    return AlertTriangle;
  };

  const getIconColor = (iconUrl: string) => {
    if (iconUrl.includes('triangle-alert')) return 'text-orange-600 bg-orange-100';
    if (iconUrl.includes('zap')) return 'text-blue-600 bg-blue-100';
    if (iconUrl.includes('clock')) return 'text-purple-600 bg-purple-100';
    return 'text-gray-600 bg-gray-100';
  };

  const handleAlertTypeToggle = (alertId: string) => {
    const newState = !alertTypeStates[alertId];
    setAlertTypeStates(prev => ({
      ...prev,
      [alertId]: newState
    }));
    toggleAlertType(alertId, newState);
  };

  // Phone number validation function
  const validatePhoneNumber = (phone: string): boolean => {
    // Basic phone number validation - can be enhanced based on requirements
    const phoneRegex = /^[\+]?[1-9][\d]{0,15}$/;
    return phoneRegex.test(phone.replace(/\s/g, ''));
  };

  const addRecipient = (alertId: string) => {
    const inputValue = inputValues[alertId];
    
    // Clear previous error
    setInputErrors(prev => ({ ...prev, [alertId]: '' }));
    
    if (!inputValue) {
      setInputErrors(prev => ({ ...prev, [alertId]: 'Phone number is required' }));
      return;
    }
    
    if (!validatePhoneNumber(inputValue)) {
      setInputErrors(prev => ({ ...prev, [alertId]: 'Please enter a valid phone number' }));
      return;
    }
    
    if (recipients[alertId]?.includes(inputValue)) {
      setInputErrors(prev => ({ ...prev, [alertId]: 'This phone number is already added' }));
      return;
    }
    setInputValues(prev => ({
      ...prev,
      [alertId]: ''
    }));
    
    // Extract stage and alert type from alertId (e.g., "grading_yield_anomalies" -> "grading", "yield_anomalies")
    const [stage, alertType] = alertId.split('_');
    addRecipientToContext(stage, alertId, inputValue);
  };

  const removeRecipient = (alertId: string, phone: string) => {
    // Extract stage and alert type from alertId
    const [stage, alertType] = alertId.split('_');
    removeRecipientFromContext(stage, alertType, phone);
  };

  const handleInputChange = (alertId: string, value: string) => {
    setInputValues(prev => ({
      ...prev,
      [alertId]: value
    }));
    
    // Clear error when user starts typing
    if (inputErrors[alertId]) {
      setInputErrors(prev => ({ ...prev, [alertId]: '' }));
    }
  };
  return (
    <div className={cn('space-y-8', className)}>
      {/* Header */}
      <div className="flex items-center space-x-3">
        <div className="p-2 rounded-lg bg-gray-100">
          <Settings className="h-6 w-6 text-gray-600" />
        </div>
        <h2 className="text-2xl font-bold text-text">{alertSettingsData.title}</h2>
      </div>

      {/* Sections */}
      {alertSettingsData.sections.map((section, sectionIndex) => (
        <div key={sectionIndex} className="space-y-6">
          {/* Section Header */}
          <div className="flex items-center space-x-3">
            {section.icon && (
              <div className="p-2 rounded-lg bg-gray-100">
                <MessageCircle className="h-5 w-5 text-gray-600" />
              </div>
            )}
            <h3 className="text-lg font-semibold text-text">{section.title}</h3>
          </div>
          
          {/* Alert Types Section */}
          {section.items && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {section.items.map((alertType) => {
                const IconComponent = getIconComponent(alertType.icon || '');
                const iconColor = getIconColor(alertType.icon || '');
                
                return (
                  <div key={alertType.id} className="flex items-center justify-between p-4 bg-background-second rounded-lg border border-border">
                    <div className="flex items-center space-x-3">
                      <div className={cn("p-2 rounded-lg", iconColor)}>
                        <IconComponent className="h-5 w-5" />
                      </div>
                      <div>
                        <h4 className="font-medium text-text">{alertType.label}</h4>
                        <p className="text-sm text-muted-foreground">{alertType.description}</p>
                      </div>
                    </div>
                    <Switch
                      checked={alertTypeStates[alertType.id]}
                      onCheckedChange={() => handleAlertTypeToggle(alertType.id)}
                    />
                  </div>
                );
              })}
            </div>
          )}

          {/* Alert Type & Stage-Specific Recipients Section */}
          {section.stages && (
            <div className="space-y-6">
              {section.stages.map((stage) => (
                <div key={stage.stage} className="bg-background-second rounded-lg border border-border p-6">
                  <h4 className="text-lg text-text mb-4 font-semibold">{stage.stage}</h4>
                  
                  <div className="space-y-6">
                    {stage.alerts.map((alert) => {
                      const IconComponent = getIconComponent(alert.icon || '');
                      const iconColor = getIconColor(alert.icon || '');
                      
                      return (
                        <div key={alert.id} className="space-y-3 bg-blue-50 rounded-lg p-4">
                          <div className="flex items-center space-x-2">
                            <div className={cn("p-1.5 rounded-md", iconColor)}>
                              <IconComponent className="h-4 w-4" />
                            </div>
                            <h5 className="text-sm font-medium text-text">{alert.label}</h5>
                          </div>
                          
                          {/* Existing recipients */}
                          <div className="flex flex-wrap gap-2">
                            {recipients[alert.id]?.map((phone, index) => (
                              <Badge
                                key={index}
                                variant="secondary"
                                className="bg-blue-100 text-blue-700 border-blue-200 hover:bg-blue-200"
                              >
                                {phone}
                                <button
                                  onClick={() => removeRecipient(alert.id, phone)}
                                  className="ml-2 hover:bg-blue-300 rounded-full p-0.5"
                                >
                                  <X className="h-3 w-3" />
                                </button>
                              </Badge>
                            ))}
                          </div>
                          
                          {/* Add new recipient */}
                          <div className="space-y-2">
                            <div className="flex space-x-2">
                              <Input
                                type="tel"
                                placeholder={alert.input?.placeholder || "Enter phone number"}
                                value={inputValues[alert.id]}
                                onChange={(e) => handleInputChange(alert.id, e.target.value)}
                                className={cn("flex-1", inputErrors[alert.id] && "border-red-500")}
                              />
                              
                              <Button
                                onClick={() => {
                                  addRecipient(alert.id)}}
                                size="sm"
                                className="bg-primary hover:bg-primary/90"
                              >
                                <Plus className="h-4 w-4 mr-1" />
                                {alert.actions?.[0]?.label || 'Add'}
                              </Button>
                            </div>
                            {inputErrors[alert.id] && (
                              <p className="text-sm text-red-500">{inputErrors[alert.id]}</p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

