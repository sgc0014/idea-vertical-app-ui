import React, { useState, useEffect, useRef } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select/select";
import { CRON_OPTIONS, FIELD_TOOLTIPS } from "@/utilities/cron_builder_options";
import { Input } from "@/components/ui/input";
import { useCronBuilder } from "@/hooks/use-cron-builder";
import { LabelWithTooltip } from "@/components/ui/label-with-tooltip";

interface CronBuilderProps {
  onChange: (
    config: {
      schedule: string;
      schedule_type: string;
      minute?: string;
      time?: string;
      day_of_week?: string;
      day_of_month?: string;
      timezone: string;
    },
    isValid: boolean
  ) => void;
  initialValues?: {
    schedule?: string;
    schedule_type?: string;
    minute?: string;
    time?: string;
    day_of_week?: string;
    day_of_month?: string;
    timezone?: string;
  };
}

export function CronBuilder({
  onChange,
  initialValues = {},
}: CronBuilderProps) {
  const [scheduleType, setScheduleType] = useState<string>(
    initialValues.schedule_type || ""
  );
  const [minute, setMinute] = useState<string>(initialValues.minute || "");
  const [time, setTime] = useState<string>(initialValues.time || "");
  const [dayOfWeek, setDayOfWeek] = useState<string>(
    initialValues.day_of_week || ""
  );
  const [dayOfMonth, setDayOfMonth] = useState<string>(
    initialValues.day_of_month || ""
  );
  const [timeZone, setTimeZone] = useState<string>(
    initialValues.timezone || "UTC"
  );
  const [cronExpression, setCronExpression] = useState(
    initialValues.schedule || ""
  );
  const [cronDescription, setCronDescription] = useState("");

  const { generateCronExpression, validateCronExpression, convertTimeToUTC } =
    useCronBuilder();

  // Use refs to track previous values and prevent infinite loops
  const prevScheduleTypeRef = useRef(scheduleType);
  const prevMinuteRef = useRef(minute);
  const prevTimeRef = useRef(time);
  const prevDayOfWeekRef = useRef(dayOfWeek);
  const prevDayOfMonthRef = useRef(dayOfMonth);
  const prevTimeZoneRef = useRef(timeZone);
  const prevCronExpressionRef = useRef(cronExpression);

  // Set initial description if custom schedule is provided
  useEffect(() => {
    if (initialValues.schedule && initialValues.schedule_type === "custom") {
      const { description } = validateCronExpression(initialValues.schedule);
      setCronDescription(description);
    }
  }, [
    initialValues.schedule,
    initialValues.schedule_type,
    validateCronExpression,
  ]);

  // Reset other fields when schedule type changes
  const handleScheduleTypeChange = (value: string) => {
    setScheduleType(value);
    setMinute("");
    setTime("");
    setDayOfWeek("");
    setDayOfMonth("");
    setCronExpression("");
    setCronDescription("");
  };

  // General schedule type effect
  useEffect(() => {
    // Skip if values haven't changed
    if (
      prevScheduleTypeRef.current === scheduleType &&
      prevMinuteRef.current === minute &&
      prevTimeRef.current === time &&
      prevDayOfWeekRef.current === dayOfWeek &&
      prevDayOfMonthRef.current === dayOfMonth &&
      prevTimeZoneRef.current === timeZone
    ) {
      return;
    }

    // Update ref values
    prevScheduleTypeRef.current = scheduleType;
    prevMinuteRef.current = minute;
    prevTimeRef.current = time;
    prevDayOfWeekRef.current = dayOfWeek;
    prevDayOfMonthRef.current = dayOfMonth;
    prevTimeZoneRef.current = timeZone;

    if (scheduleType && scheduleType !== "custom") {
      if (
        (scheduleType === "every_hour" && minute) ||
        (scheduleType === "every_day" && time) ||
        (scheduleType === "every_week" && dayOfWeek && time) ||
        (scheduleType === "every_month" && dayOfMonth && time)
      ) {
        // Convert time to UTC based on selected timezone
        let convertedTime = time;

        if (
          (scheduleType === "every_day" ||
            scheduleType === "every_week" ||
            scheduleType === "every_month") &&
          time
        ) {
          convertedTime = convertTimeToUTC(time, timeZone);
        }

        const cronExpr = generateCronExpression({
          scheduleType,
          minute,
          time: convertedTime,
          dayOfWeek,
          dayOfMonth,
        });

        const { isValid } = validateCronExpression(cronExpr);
        onChange(
          {
            schedule: cronExpr,
            schedule_type: scheduleType,
            minute,
            time,
            day_of_week: dayOfWeek,
            day_of_month: dayOfMonth,
            timezone: timeZone,
          },
          isValid
        );
      }
    }
  }, [
    scheduleType,
    minute,
    time,
    dayOfWeek,
    dayOfMonth,
    timeZone,
    generateCronExpression,
    validateCronExpression,
    onChange,
    convertTimeToUTC,
  ]);

  // Update custom cron effect
  useEffect(() => {
    // Skip if values haven't changed
    if (
      prevCronExpressionRef.current === cronExpression &&
      prevScheduleTypeRef.current === scheduleType &&
      prevTimeZoneRef.current === timeZone
    ) {
      return;
    }

    // Update ref values
    prevCronExpressionRef.current = cronExpression;
    prevScheduleTypeRef.current = scheduleType;
    prevTimeZoneRef.current = timeZone;

    if (scheduleType === "custom" && cronExpression) {
      const { isValid, description } = validateCronExpression(cronExpression);
      setCronDescription(description);
      onChange(
        {
          schedule: cronExpression,
          schedule_type: "custom",
          minute,
          time,
          day_of_week: dayOfWeek,
          day_of_month: dayOfMonth,
          timezone: timeZone,
        },
        cronExpression !== "" && isValid
      );
    }
  }, [
    cronExpression,
    scheduleType,
    timeZone,
    minute,
    time,
    dayOfWeek,
    dayOfMonth,
    validateCronExpression,
    onChange,
  ]);

  const handleTextChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setCronExpression(e.target.value);
    onChange(
      {
        schedule: e.target.value,
        schedule_type: "custom",
        minute,
        time,
        day_of_week: dayOfWeek,
        day_of_month: dayOfMonth,
        timezone: timeZone,
      },
      e.target.value !== ""
    );
  };

  const renderDynamicFields = () => {
    switch (scheduleType) {
      case 'custom':
        return (
          <div className="space-y-2">
            <LabelWithTooltip
              label="Cron Expression"
              tooltip={FIELD_TOOLTIPS.cronExpression}
              required
            />
            <Input
              value={cronExpression}
              onChange={handleTextChange}
              placeholder="* * * * *"
              className="bg-transparent h-9"
            />
            {cronDescription && <div className="text-sm text-gray-500">{cronDescription}</div>}
          </div>
        );

      case 'every_hour':
        return (
          <div className="space-y-2">
            <LabelWithTooltip label="Minute of the Hour" tooltip={FIELD_TOOLTIPS.minute} required />
            <Select value={minute} onValueChange={setMinute}>
              <SelectTrigger
                className={!minute ? 'bg-transparent text-gray-400' : 'bg-transparent'}
              >
                <SelectValue placeholder="Select" />
              </SelectTrigger>
              <SelectContent className="max-h-[200px] bg-background-second">
                {CRON_OPTIONS.minuteOptions.map(option => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        );

      case 'every_day':
        return (
          <div className="space-y-2">
            <LabelWithTooltip label="Time of Day" tooltip={FIELD_TOOLTIPS.timeOfDay} required />
            <Select value={time} onValueChange={setTime}>
              <SelectTrigger className={!time ? 'bg-transparent text-gray-400' : 'bg-transparent'}>
                <SelectValue placeholder="Select" />
              </SelectTrigger>
              <SelectContent className="max-h-[200px] bg-background-second">
                {CRON_OPTIONS.timeOptions.map(option => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        );

      case 'every_week':
        return (
          <>
            <div className="space-y-2">
              <LabelWithTooltip label="Day of Week" tooltip={FIELD_TOOLTIPS.dayOfWeek} required />
              <Select value={dayOfWeek} onValueChange={setDayOfWeek}>
                <SelectTrigger
                  className={!dayOfWeek ? 'bg-transparent text-gray-400' : 'bg-transparent'}
                >
                  <SelectValue placeholder="Select" />
                </SelectTrigger>
                <SelectContent className="max-h-[200px] bg-background-second">
                  {CRON_OPTIONS.daysOfWeek.map(option => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <LabelWithTooltip label="Time of Day" tooltip={FIELD_TOOLTIPS.timeOfDay} required />
              <Select value={time} onValueChange={setTime}>
                <SelectTrigger
                  className={!time ? 'bg-transparent text-gray-400' : 'bg-transparent'}
                >
                  <SelectValue placeholder="Select" />
                </SelectTrigger>
                <SelectContent className="max-h-[200px] bg-background-second">
                  {CRON_OPTIONS.timeOptions.map(option => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </>
        );

      case 'every_month':
        return (
          <>
            <div className="space-y-2">
              <LabelWithTooltip label="Day of Month" tooltip={FIELD_TOOLTIPS.dayOfMonth} required />
              <Select value={dayOfMonth} onValueChange={setDayOfMonth}>
                <SelectTrigger
                  className={!dayOfMonth ? 'bg-transparent text-gray-400' : 'bg-transparent'}
                >
                  <SelectValue placeholder="Select" />
                </SelectTrigger>
                <SelectContent className="max-h-[200px] bg-background-second">
                  {CRON_OPTIONS.daysOfMonth.map(option => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <LabelWithTooltip label="Time of Day" tooltip={FIELD_TOOLTIPS.timeOfDay} required />
              <Select value={time} onValueChange={setTime}>
                <SelectTrigger
                  className={!time ? 'bg-transparent text-gray-400' : 'bg-transparent'}
                >
                  <SelectValue placeholder="Select" />
                </SelectTrigger>
                <SelectContent className="max-h-[200px] bg-background-second">
                  {CRON_OPTIONS.timeOptions.map(option => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </>
        );

      default:
        return null;
    }
  };

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <LabelWithTooltip label="Schedule Type" tooltip={FIELD_TOOLTIPS.scheduleType} required />
        <Select value={scheduleType} onValueChange={handleScheduleTypeChange}>
          <SelectTrigger
            className={!scheduleType ? 'bg-transparent text-gray-400' : 'bg-transparent'}
          >
            <SelectValue placeholder="Select" />
          </SelectTrigger>
          <SelectContent className="bg-background-second">
            {CRON_OPTIONS.scheduleTypes.map(option => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {renderDynamicFields()}

      <div className="space-y-2">
        <LabelWithTooltip label="Time Zone" tooltip={FIELD_TOOLTIPS.timeZone} required />
        <Select value={timeZone} onValueChange={setTimeZone}>
          <SelectTrigger className={!timeZone ? 'bg-transparent text-gray-400' : 'bg-transparent'}>
            <SelectValue placeholder="Select" />
          </SelectTrigger>
          <SelectContent className="max-h-[200px] bg-background-second">
            {CRON_OPTIONS.timeZones.map(option => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
