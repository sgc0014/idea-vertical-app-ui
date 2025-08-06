import cronstrue from "cronstrue";
import { useState } from "react";
import { ScheduleConfig, TriggerOption } from "./types";

export function useSchedule() {
  const [trigger, setTrigger] = useState<TriggerOption>();
  const [hour, setHour] = useState<number>(0);
  const [minute, setMinute] = useState<number>(0);
  const [dayOfWeek, setDayOfWeek] = useState<number>(0);
  const [dayOfMonth, setDayOfMonth] = useState<number>(1);
  const [timezone, setTimezone] = useState<string>("UTC");
  const [cronExpression, setCronExpression] = useState<string>("");
  const [cronDescription, setCronDescription] = useState<string>("");

  const handleCronExpressionChange = (value: string) => {
    setCronExpression(value);
    try {
      const description = cronstrue.toString(value);
      setCronDescription(description);
    } catch (error) {
      console.log(error);
      setCronDescription("Invalid cron expression");
    }
  };

  const getScheduleConfig = (): ScheduleConfig => ({
    trigger,
    timezone,
    ...(trigger !== "hour" && { hour, minute }),
    ...(trigger === "week" && { dayOfWeek }),
    ...(trigger === "month" && { dayOfMonth }),
    ...(trigger === "custom" && { cronExpression })
  });

  return {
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
  };
}
