export type TriggerOption = "hour" | "day" | "week" | "month" | "custom" | undefined;

export interface ScheduleConfig {
  trigger: TriggerOption;
  hour?: number;
  minute?: number;
  dayOfWeek?: number;
  dayOfMonth?: number;
  timezone: string;
  cronExpression?: string;
}
