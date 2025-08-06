import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader } from "@/components/ui/dialog";
import { Large, Small } from "@/components/ui/typography";
import { DialogTrigger } from "@radix-ui/react-dialog";
import { Calendar } from "lucide-react";
import { useState } from "react";
import { DAYS_OF_WEEK } from "./config";
import { CronField, SelectField, TimeFields, TimezoneField, TriggerField } from "./form-fields";
import { ScheduleConfig } from "./types";
import { useSchedule } from "./use-schedule";

export function SchedulePopup({ onSchedule }: { onSchedule: (schedule: ScheduleConfig) => void }) {
  const [isOpen, setIsOpen] = useState(false);
  const {
    trigger,
    setTrigger,
    hour,
    setHour,
    minute,
    setMinute,
    dayOfWeek,
    setDayOfWeek,
    dayOfMonth,
    setDayOfMonth,
    timezone,
    setTimezone,
    cronExpression,
    cronDescription,
    handleCronExpressionChange,
    getScheduleConfig
  } = useSchedule();

  const handleSchedule = () => {
    onSchedule(getScheduleConfig());
    setIsOpen(false);
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="icon_ghost" size="icon">
          <Calendar size={20} />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-[680px]">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4" />
            <Large>Schedule</Large>
          </div>
          <Small className="text-gray-500">Add Schedule to Knowledge Base</Small>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <TriggerField trigger={trigger} setTrigger={setTrigger} />

          {trigger === "hour" && (
            <SelectField
              label="Minute of the Hour"
              value={minute.toString()}
              onValueChange={(value) => setMinute(parseInt(value))}
              options={Array.from({ length: 60 }, (_, i) => ({
                value: i.toString(),
                label: i.toString().padStart(2, "0")
              }))}
              placeholder="Select minute"
            />
          )}

          {trigger !== "hour" && trigger !== "custom" && <TimeFields hour={hour} minute={minute} setHour={setHour} setMinute={setMinute} />}

          {trigger === "week" && (
            <SelectField
              label="Day of Week"
              value={dayOfWeek.toString()}
              onValueChange={(value) => setDayOfWeek(parseInt(value))}
              options={DAYS_OF_WEEK}
              placeholder="Select day of week"
            />
          )}

          {trigger === "month" && (
            <SelectField
              label="Day of Month"
              value={dayOfMonth.toString()}
              onValueChange={(value) => setDayOfMonth(parseInt(value))}
              options={Array.from({ length: 31 }, (_, i) => ({
                value: (i + 1).toString(),
                label: (i + 1).toString()
              }))}
              placeholder="Select day of month"
            />
          )}

          {trigger === "custom" && (
            <CronField cronExpression={cronExpression} cronDescription={cronDescription} onChange={handleCronExpressionChange} />
          )}

          <TimezoneField timezone={timezone} setTimezone={setTimezone} />
        </div>

        <div className="flex justify-end gap-4">
          <Button variant="ghost" onClick={() => setIsOpen(false)}>
            Cancel
          </Button>
          <Button onClick={handleSchedule}>Schedule</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
