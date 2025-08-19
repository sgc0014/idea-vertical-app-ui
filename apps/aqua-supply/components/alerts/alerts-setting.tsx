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

export default function AlertSettings({ className }: AlertSettingsProps) {
  // Alert Types state
  const [yieldAnomalies, setYieldAnomalies] = useState(true);
  const [qualityIssues, setQualityIssues] = useState(true);
  const [processDelays, setProcessDelays] = useState(true);

  // Recipients state for Grading Stage
  const [yieldAnomaliesRecipients, setYieldAnomaliesRecipients] = useState(['+1234567890']);
  const [qualityIssuesRecipients, setQualityIssuesRecipients] = useState(['+1234567892']);
  
  // Input states
  const [yieldAnomaliesInput, setYieldAnomaliesInput] = useState('');
  const [qualityIssuesInput, setQualityIssuesInput] = useState('');

  const addYieldAnomaliesRecipient = () => {
    if (yieldAnomaliesInput && !yieldAnomaliesRecipients.includes(yieldAnomaliesInput)) {
      setYieldAnomaliesRecipients([...yieldAnomaliesRecipients, yieldAnomaliesInput]);
      setYieldAnomaliesInput('');
    }
  };

  const removeYieldAnomaliesRecipient = (phone: string) => {
    setYieldAnomaliesRecipients(yieldAnomaliesRecipients.filter(p => p !== phone));
  };

  const addQualityIssuesRecipient = () => {
    if (qualityIssuesInput && !qualityIssuesRecipients.includes(qualityIssuesInput)) {
      setQualityIssuesRecipients([...qualityIssuesRecipients, qualityIssuesInput]);
      setQualityIssuesInput('');
    }
  };

  const removeQualityIssuesRecipient = (phone: string) => {
    setQualityIssuesRecipients(qualityIssuesRecipients.filter(p => p !== phone));
  };

  return (
    <div className={cn('space-y-8', className)}>
      {/* Alert Types Section */}
      <div className="space-y-6">
        <h3 className="text-lg font-semibold text-text">Alert Types</h3>
        
        <div className=" grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Yield Anomalies */}
          <div className="flex items-center justify-between p-4 bg-background-second rounded-lg border border-border">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-orange-100 rounded-lg">
                <AlertTriangle className="h-5 w-5 text-orange-600" />
              </div>
              <div>
                <h4 className="font-medium text-text">Yield Anomalies</h4>
                <p className="text-sm text-muted-foreground">Weight loss threshold alerts</p>
              </div>
            </div>
            <Switch
              checked={yieldAnomalies}
              onCheckedChange={setYieldAnomalies}
            />
          </div>

        

          {/* Process Delays */}
          <div className="flex items-center justify-between p-4 bg-background-second rounded-lg border border-border">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-purple-100 rounded-lg">
                <Clock className="h-5 w-5 text-purple-600" />
              </div>
              <div>
                <h4 className="font-medium text-text">Process Delays</h4>
                <p className="text-sm text-muted-foreground">Stage timing deviations</p>
              </div>
            </div>
            <Switch
              checked={processDelays}
              onCheckedChange={setProcessDelays}
            />
          </div>

            {/* Quality Issues */}
            <div className="flex items-center justify-between p-4 bg-background-second rounded-lg border border-border">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Zap className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <h4 className="font-medium text-text">Quality Issues</h4>
                <p className="text-sm text-muted-foreground">Temperature & process anomalies</p>
              </div>
            </div>
            <Switch
              checked={qualityIssues}
              onCheckedChange={setQualityIssues}
            />
          </div>
        </div>
      </div>

      {/* Alert Type & Stage-Specific Recipients Section */}
      <div className="space-y-6">
        <h3 className="text-lg font-semibold text-text">Alert Type & Stage-Specific Recipients</h3>
        
        {/* Grading Stage Panel */}
        <div className="bg-background-second rounded-lg border border-border p-6">
          <h4 className="font-medium text-lg text-text mb-4 font-semibold">Grading Stage</h4>
          
          <div className="space-y-6">
            {/* Yield Anomalies Recipients */}
            <div className="space-y-3 bg-blue-50 rounded-lg p-4">
              <h5 className="text-sm font-medium text-text">Yield Anomalies</h5>
              
              {/* Existing recipients */}
              <div className="flex flex-wrap gap-2">
                {yieldAnomaliesRecipients.map((phone, index) => (
                  <Badge
                    key={index}
                    variant="secondary"
                    className="bg-blue-100 text-blue-700 border-blue-200 hover:bg-blue-200"
                  >
                    {phone}
                    <button
                      onClick={() => removeYieldAnomaliesRecipient(phone)}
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
                  placeholder="Enter phone number (+1234567890)"
                  value={yieldAnomaliesInput}
                  onChange={(e) => setYieldAnomaliesInput(e.target.value)}
                  className="flex-1"
                />
                <Button
                  onClick={addYieldAnomaliesRecipient}
                  size="sm"
                  className="bg-primary hover:bg-primary/90"
                >
                  <Plus className="h-4 w-4 mr-1" />
                  Add
                </Button>
              </div>
            </div>

            {/* Quality Issues Recipients */}
            <div className="space-y-3 bg-blue-50 rounded-lg p-4">
              <h5 className="text-sm font-medium text-text">Quality Issues</h5>
              
              {/* Existing recipients */}
              <div className="flex flex-wrap gap-2">
                {qualityIssuesRecipients.map((phone, index) => (
                  <Badge
                    key={index}
                    variant="secondary"
                    className="bg-blue-100 text-blue-700 border-blue-200 hover:bg-blue-200"
                  >
                    {phone}
                    <button
                      onClick={() => removeQualityIssuesRecipient(phone)}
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
                  placeholder="Enter phone number (+1234567890)"
                  value={qualityIssuesInput}
                  onChange={(e) => setQualityIssuesInput(e.target.value)}
                  className="flex-1"
                />
                <Button
                  onClick={addQualityIssuesRecipient}
                  size="sm"
                  className="bg-primary hover:bg-primary/90"
                >
                  <Plus className="h-4 w-4 mr-1" />
                  Add
                </Button>
              </div>
            </div>
          </div>
        </div>
         {/* Soaking  Stage Panel */}
         <div className="bg-background-second rounded-lg border border-border p-6">
          <h4 className="font-medium text-lg text-text mb-4 font-semibold">Soaking Stage</h4>
          
          <div className="space-y-6">
            {/* Yield Anomalies Recipients */}
            <div className="space-y-3 bg-blue-50 rounded-lg p-4">
              <h5 className="text-sm font-medium text-text">Yield Anomalies</h5>
              
              {/* Existing recipients */}
              <div className="flex flex-wrap gap-2">
                {yieldAnomaliesRecipients.map((phone, index) => (
                  <Badge
                    key={index}
                    variant="secondary"
                    className="bg-blue-100 text-blue-700 border-blue-200 hover:bg-blue-200"
                  >
                    {phone}
                    <button
                      onClick={() => removeYieldAnomaliesRecipient(phone)}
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
                  placeholder="Enter phone number (+1234567890)"
                  value={yieldAnomaliesInput}
                  onChange={(e) => setYieldAnomaliesInput(e.target.value)}
                  className="flex-1"
                />
                <Button
                  onClick={addYieldAnomaliesRecipient}
                  size="sm"
                  className="bg-primary hover:bg-primary/90"
                >
                  <Plus className="h-4 w-4 mr-1" />
                  Add
                </Button>
              </div>
            </div>
  {/* Process Delays Recipients */}
  <div className="space-y-3 bg-blue-50 rounded-lg p-4">
              <h5 className="text-sm font-medium text-text">Process Delays</h5>
              
              {/* Existing recipients */}
              <div className="flex flex-wrap gap-2">
                {yieldAnomaliesRecipients.map((phone, index) => (
                  <Badge
                    key={index}
                    variant="secondary"
                    className="bg-blue-100 text-blue-700 border-blue-200 hover:bg-blue-200"
                  >
                    {phone}
                    <button
                      onClick={() => removeYieldAnomaliesRecipient(phone)}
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
                  placeholder="Enter phone number (+1234567890)"
                  value={yieldAnomaliesInput}
                  onChange={(e) => setYieldAnomaliesInput(e.target.value)}
                  className="flex-1"
                />
                <Button
                  onClick={addYieldAnomaliesRecipient}
                  size="sm"
                  className="bg-primary hover:bg-primary/90"
                >
                  <Plus className="h-4 w-4 mr-1" />
                  Add
                </Button>
              </div>
            </div>
            {/* Quality Issues Recipients */}
            <div className="space-y-3 bg-blue-50 rounded-lg p-4">
              <h5 className="text-sm font-medium text-text">Quality Issues</h5>
              
              {/* Existing recipients */}
              <div className="flex flex-wrap gap-2">
                {qualityIssuesRecipients.map((phone, index) => (
                  <Badge
                    key={index}
                    variant="secondary"
                    className="bg-blue-100 text-blue-700 border-blue-200 hover:bg-blue-200"
                  >
                    {phone}
                    <button
                      onClick={() => removeQualityIssuesRecipient(phone)}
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
                  placeholder="Enter phone number (+1234567890)"
                  value={qualityIssuesInput}
                  onChange={(e) => setQualityIssuesInput(e.target.value)}
                  className="flex-1"
                />
                <Button
                  onClick={addQualityIssuesRecipient}
                  size="sm"
                  className="bg-primary hover:bg-primary/90"
                >
                  <Plus className="h-4 w-4 mr-1" />
                  Add
                </Button>
              </div>
            </div>
          </div>
        </div>
         {/* Cooking Stage Panel */}
         <div className="bg-background-second rounded-lg border border-border p-6">
          <h4 className="font-medium text-lg text-text mb-4 font-semibold">Cooking Stage</h4>
          
          <div className="space-y-6">
            {/* Yield Anomalies Recipients */}
            <div className="space-y-3 bg-blue-50 rounded-lg p-4">
              <h5 className="text-sm font-medium text-text">Yield Anomalies</h5>
              
              {/* Existing recipients */}
              <div className="flex flex-wrap gap-2">
                {yieldAnomaliesRecipients.map((phone, index) => (
                  <Badge
                    key={index}
                    variant="secondary"
                    className="bg-blue-100 text-blue-700 border-blue-200 hover:bg-blue-200"
                  >
                    {phone}
                    <button
                      onClick={() => removeYieldAnomaliesRecipient(phone)}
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
                  placeholder="Enter phone number (+1234567890)"
                  value={yieldAnomaliesInput}
                  onChange={(e) => setYieldAnomaliesInput(e.target.value)}
                  className="flex-1"
                />
                <Button
                  onClick={addYieldAnomaliesRecipient}
                  size="sm"
                  className="bg-primary hover:bg-primary/90"
                >
                  <Plus className="h-4 w-4 mr-1" />
                  Add
                </Button>
              </div>
            </div>

            {/* Quality Issues Recipients */}
            <div className="space-y-3 bg-blue-50 rounded-lg p-4">
              <h5 className="text-sm font-medium text-text">Quality Issues</h5>
              
              {/* Existing recipients */}
              <div className="flex flex-wrap gap-2">
                {qualityIssuesRecipients.map((phone, index) => (
                  <Badge
                    key={index}
                    variant="secondary"
                    className="bg-blue-100 text-blue-700 border-blue-200 hover:bg-blue-200"
                  >
                    {phone}
                    <button
                      onClick={() => removeQualityIssuesRecipient(phone)}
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
                  placeholder="Enter phone number (+1234567890)"
                  value={qualityIssuesInput}
                  onChange={(e) => setQualityIssuesInput(e.target.value)}
                  className="flex-1"
                />
                <Button
                  onClick={addQualityIssuesRecipient}
                  size="sm"
                  className="bg-primary hover:bg-primary/90"
                >
                  <Plus className="h-4 w-4 mr-1" />
                  Add
                </Button>
              </div>
            </div>
          </div>
        </div>
         {/* Packing Stage Panel */}
         <div className="bg-background-second rounded-lg border border-border p-6">
          <h4 className="font-medium text-lg text-text mb-4 font-semibold">Packing Stage</h4>
          
          <div className="space-y-6">
            {/* Yield Anomalies Recipients */}
            <div className="space-y-3 bg-blue-50 rounded-lg p-4">
              <h5 className="text-sm font-medium text-text">Yield Anomalies</h5>
              
              {/* Existing recipients */}
              <div className="flex flex-wrap gap-2">
                {yieldAnomaliesRecipients.map((phone, index) => (
                  <Badge
                    key={index}
                    variant="secondary"
                    className="bg-blue-100 text-blue-700 border-blue-200 hover:bg-blue-200"
                  >
                    {phone}
                    <button
                      onClick={() => removeYieldAnomaliesRecipient(phone)}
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
                  placeholder="Enter phone number (+1234567890)"
                  value={yieldAnomaliesInput}
                  onChange={(e) => setYieldAnomaliesInput(e.target.value)}
                  className="flex-1"
                />
                <Button
                  onClick={addYieldAnomaliesRecipient}
                  size="sm"
                  className="bg-primary hover:bg-primary/90"
                >
                  <Plus className="h-4 w-4 mr-1" />
                  Add
                </Button>
              </div>
            </div>

            {/* Quality Issues Recipients */}
            <div className="space-y-3 bg-blue-50 rounded-lg p-4">
              <h5 className="text-sm font-medium text-text">Quality Issues</h5>
              
              {/* Existing recipients */}
              <div className="flex flex-wrap gap-2">
                {qualityIssuesRecipients.map((phone, index) => (
                  <Badge
                    key={index}
                    variant="secondary"
                    className="bg-blue-100 text-blue-700 border-blue-200 hover:bg-blue-200"
                  >
                    {phone}
                    <button
                      onClick={() => removeQualityIssuesRecipient(phone)}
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
                  placeholder="Enter phone number (+1234567890)"
                  value={qualityIssuesInput}
                  onChange={(e) => setQualityIssuesInput(e.target.value)}
                  className="flex-1"
                />
                <Button
                  onClick={addQualityIssuesRecipient}
                  size="sm"
                  className="bg-primary hover:bg-primary/90"
                >
                  <Plus className="h-4 w-4 mr-1" />
                  Add
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

