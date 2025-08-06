import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select/select";
import { TIMEZONES, TRIGGER_OPTIONS } from "./config";
import { TriggerOption } from "./types";

interface SelectFieldProps {
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  options: Array<{ value: string; label: string }>;
  placeholder?: string;
}

export function SelectField({ label, value, onValueChange, options, placeholder }: SelectFieldProps) {
  return (
    <div className="grid gap-2">
      <Label>{label}</Label>
      <Select value={value} onValueChange={onValueChange}>
        <SelectTrigger>
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

interface TimeFieldsProps {
  hour: number;
  minute: number;
  setHour: (hour: number) => void;
  setMinute: (minute: number) => void;
}

export function TimeFields({ hour, minute, setHour, setMinute }: TimeFieldsProps) {
  return (
    <div className="grid grid-cols-2 gap-4">
      <SelectField
        label="Hour"
        value={hour.toString()}
        onValueChange={(value) => setHour(parseInt(value))}
        options={Array.from({ length: 24 }, (_, i) => ({
          value: i.toString(),
          label: i.toString().padStart(2, "0")
        }))}
        placeholder="Select hour"
      />
      <SelectField
        label="Minute"
        value={minute.toString()}
        onValueChange={(value) => setMinute(parseInt(value))}
        options={Array.from({ length: 60 }, (_, i) => ({
          value: i.toString(),
          label: i.toString().padStart(2, "0")
        }))}
        placeholder="Select minute"
      />
    </div>
  );
}

interface CronFieldProps {
  cronExpression: string;
  cronDescription: string;
  onChange: (value: string) => void;
}

export function CronField({ cronExpression, cronDescription, onChange }: CronFieldProps) {
  return (
    <div className="grid gap-4">
      <div className="grid gap-2">
        <Label>Cron Expression</Label>
        <Input placeholder="*/5 * * * *" value={cronExpression} onChange={(e) => onChange(e.target.value)} />
      </div>
      {cronDescription && <div className="text-sm text-gray-500">{cronDescription}</div>}
    </div>
  );
}

export function TriggerField({ trigger, setTrigger }: { trigger: TriggerOption; setTrigger: (trigger: TriggerOption) => void }) {
  return (
    <SelectField
      label="Trigger"
      value={trigger || ""}
      onValueChange={(value) => setTrigger(value as TriggerOption)}
      options={TRIGGER_OPTIONS}
      placeholder="Select trigger"
    />
  );
}

export function TimezoneField({ timezone, setTimezone }: { timezone: string; setTimezone: (timezone: string) => void }) {
  return <SelectField label="Time Zone" value={timezone} onValueChange={setTimezone} options={TIMEZONES} placeholder="Select timezone" />;
}
