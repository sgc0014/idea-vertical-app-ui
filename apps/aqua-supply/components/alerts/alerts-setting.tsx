'use client';

import { useState } from 'react';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { AlertTriangle, Zap, Clock, X, Plus } from 'lucide-react';
import { cn } from '@/lib/utils';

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
    style: string;
    icon?: string;
  }>;
}

interface Stage {
  stage: string;
  alerts: AlertType[];
}

interface AlertSettingsData {
  alertTypes: AlertType[];
  stages: Stage[];
}

// Manifest data structure
const alertSettingsData: AlertSettingsData = {
  alertTypes: [
    {
      id: 'yield_anomalies',
      type: 'toggle',
      label: 'Yield Anomalies',
      description: 'Weight loss threshold alerts',
      default: true,
      icon: 'https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/mcp-tools-icons/gmail.svg'
    },
    {
      id: 'process_delays',
      type: 'toggle',
      label: 'Process Delays',
      description: 'Stage timing deviations',
      default: true,
      icon: 'https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/mcp-tools-icons/gmail.svg'
    },
    {
      id: 'quality_issues',
      type: 'toggle',
      label: 'Quality Issues',
      description: 'Temperature & process anomalies',
      default: true,
      icon: 'https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/mcp-tools-icons/gmail.svg'
    }
  ],
  stages: [
    {
      stage: 'Grading Stage',
      alerts: [
        {
          id: 'grading_yield_anomalies',
          type: 'phone_list',
          label: 'Yield Anomalies',
          icon: 'https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/mcp-tools-icons/gmail.svg',
          input: {
            type: 'number',
            placeholder: 'Enter phone number (+1234567890)'
          },
          actions: [
            {
              type: 'button',
              label: 'Add',
              style: 'primary',
              icon: 'https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/mcp-tools-icons/gmail.svg'
            }
          ]
        },
        {
          id: 'grading_quality_issues',
          type: 'phone_list',
          label: 'Quality Issues',
          icon: 'https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/mcp-tools-icons/gmail.svg',
          input: {
            type: 'number',
            placeholder: 'Enter phone number (+1234567890)'
          },
          actions: [
            {
              type: 'button',
              label: 'Add',
              style: 'primary',
              icon: 'https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/mcp-tools-icons/gmail.svg'
            }
          ]
        }
      ]
    },
    {
      stage: 'Soaking Stage',
      alerts: [
        {
          id: 'soaking_yield_anomalies',
          type: 'phone_list',
          label: 'Yield Anomalies',
          icon: 'https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/mcp-tools-icons/gmail.svg',
          input: {
            type: 'number',
            placeholder: 'Enter phone number (+1234567890)'
          },
          actions: [
            {
              type: 'button',
              label: 'Add',
              style: 'primary',
              icon: 'https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/mcp-tools-icons/gmail.svg'
            }
          ]
        },
        {
          id: 'soaking_process_delays',
          type: 'phone_list',
          label: 'Process Delays',
          icon: 'https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/mcp-tools-icons/gmail.svg',
          input: {
            type: 'number',
            placeholder: 'Enter phone number (+1234567890)'
          },
          actions: [
            {
              type: 'button',
              label: 'Add',
              style: 'primary',
              icon: 'https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/mcp-tools-icons/gmail.svg'
            }
          ]
        },
        {
          id: 'soaking_quality_issues',
          type: 'phone_list',
          label: 'Quality Issues',
          icon: 'https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/mcp-tools-icons/gmail.svg',
          input: {
            type: 'number',
            placeholder: 'Enter phone number (+1234567890)'
          },
          actions: [
            {
              type: 'button',
              label: 'Add',
              style: 'primary',
              icon: 'https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/mcp-tools-icons/gmail.svg'
            }
          ]
        }
      ]
    },
    {
      stage: 'Cooking Stage',
      alerts: [
        {
          id: 'cooking_process_delays',
          type: 'phone_list',
          label: 'Process Delays',
          icon: 'https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/mcp-tools-icons/gmail.svg',
          input: {
            type: 'number',
            placeholder: 'Enter phone number (+1234567890)'
          },
          actions: [
            {
              type: 'button',
              label: 'Add',
              style: 'primary',
              icon: 'https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/mcp-tools-icons/gmail.svg'
            }
          ]
        },
        {
          id: 'cooking_quality_issues',
          type: 'phone_list',
          label: 'Quality Issues',
          icon: 'https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/mcp-tools-icons/gmail.svg',
          input: {
            type: 'number',
            placeholder: 'Enter phone number (+1234567890)'
          },
          actions: [
            {
              type: 'button',
              label: 'Add',
              style: 'primary',
              icon: 'https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/mcp-tools-icons/gmail.svg'
            }
          ]
        }
      ]
    },
    {
      stage: 'Packing Stage',
      alerts: [
        {
          id: 'packing_yield_anomalies',
          type: 'phone_list',
          label: 'Yield Anomalies',
          icon: 'https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/mcp-tools-icons/gmail.svg',
          input: {
            type: 'number',
            placeholder: 'Enter phone number (+1234567890)'
          },
          actions: [
            {
              type: 'button',
              label: 'Add',
              style: 'primary',
              icon: 'https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/mcp-tools-icons/gmail.svg'
            }
          ]
        },
        {
          id: 'packing_quality_issues',
          type: 'phone_list',
          label: 'Quality Issues',
          icon: 'https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/mcp-tools-icons/gmail.svg',
          input: {
            type: 'number',
            placeholder: 'Enter phone number (+1234567890)'
          },
          actions: [
            {
              type: 'button',
              label: 'Add',
              style: 'primary',
              icon: 'https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/mcp-tools-icons/gmail.svg'
            }
          ]
        }
      ]
    }
  ]
};

export default function AlertSettings({ className }: AlertSettingsProps) {
  // Dynamic state management based on manifest
  const [alertTypeStates, setAlertTypeStates] = useState<Record<string, boolean>>(() => {
    const initialStates: Record<string, boolean> = {};
    alertSettingsData.alertTypes.forEach(alertType => {
      initialStates[alertType.id] = alertType.default ?? false;
    });
    return initialStates;
  });

  const [recipients, setRecipients] = useState<Record<string, string[]>>(() => {
    const initialRecipients: Record<string, string[]> = {};
    alertSettingsData.stages.forEach(stage => {
      stage.alerts.forEach(alert => {
        initialRecipients[alert.id] = [];
      });
    });
    return initialRecipients;
  });

  const [inputValues, setInputValues] = useState<Record<string, string>>(() => {
    const initialInputs: Record<string, string> = {};
    alertSettingsData.stages.forEach(stage => {
      stage.alerts.forEach(alert => {
        initialInputs[alert.id] = '';
      });
    });
    return initialInputs;
  });

  // Helper functions
  const getIconComponent = (alertId: string) => {
    if (alertId.includes('yield_anomalies')) return AlertTriangle;
    if (alertId.includes('quality_issues')) return Zap;
    if (alertId.includes('process_delays')) return Clock;
    return AlertTriangle;
  };

  const getIconColor = (alertId: string) => {
    if (alertId.includes('yield_anomalies')) return 'text-orange-600 bg-orange-100';
    if (alertId.includes('quality_issues')) return 'text-blue-600 bg-blue-100';
    if (alertId.includes('process_delays')) return 'text-purple-600 bg-purple-100';
    return 'text-orange-600 bg-orange-100';
  };

  const handleAlertTypeToggle = (alertId: string) => {
    setAlertTypeStates(prev => ({
      ...prev,
      [alertId]: !prev[alertId]
    }));
  };

  const addRecipient = (alertId: string) => {
    const inputValue = inputValues[alertId];
    if (inputValue && !recipients[alertId]?.includes(inputValue)) {
      setRecipients(prev => ({
        ...prev,
        [alertId]: [...(prev[alertId] || []), inputValue]
      }));
      setInputValues(prev => ({
        ...prev,
        [alertId]: ''
      }));
    }
  };

  const removeRecipient = (alertId: string, phone: string) => {
    setRecipients(prev => ({
      ...prev,
      [alertId]: prev[alertId]?.filter(p => p !== phone) || []
    }));
  };

  const handleInputChange = (alertId: string, value: string) => {
    setInputValues(prev => ({
      ...prev,
      [alertId]: value
    }));
  };

  return (
    <div className={cn('space-y-8', className)}>
      {/* Alert Types Section */}
      <div className="space-y-6">
        <h3 className="text-lg font-semibold text-text">Alert Types</h3>
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {alertSettingsData.alertTypes.map((alertType) => {
            const IconComponent = getIconComponent(alertType.id);
            const iconColor = getIconColor(alertType.id);
            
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
      </div>

      {/* Alert Type & Stage-Specific Recipients Section */}
      <div className="space-y-6">
        <h3 className="text-lg font-semibold text-text">Alert Type & Stage-Specific Recipients</h3>
        
        {alertSettingsData.stages.map((stage) => (
          <div key={stage.stage} className="bg-background-second rounded-lg border border-border p-6">
            <h4 className="text-lg text-text mb-4 font-semibold">{stage.stage}</h4>
            
            <div className="space-y-6">
              {stage.alerts.map((alert) => (
                <div key={alert.id} className="space-y-3 bg-blue-50 rounded-lg p-4">
                  <h5 className="text-sm font-medium text-text">{alert.label}</h5>
                  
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
                  <div className="flex space-x-2">
                    <Input
                      type="tel"
                      placeholder={alert.input?.placeholder || "Enter phone number (+1234567890)"}
                      value={inputValues[alert.id]}
                      onChange={(e) => handleInputChange(alert.id, e.target.value)}
                      className="flex-1"
                    />
                    <Button
                      onClick={() => addRecipient(alert.id)}
                      size="sm"
                      className="bg-primary hover:bg-primary/90"
                    >
                      <Plus className="h-4 w-4 mr-1" />
                      {alert.actions?.[0]?.label || 'Add'}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

