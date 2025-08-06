export const TIMEZONES = [
  { value: "UTC", label: "UTC" },
  { value: "America/New_York", label: "EST (UTC-5)" },
  { value: "Asia/Kolkata", label: "IST (UTC+5:30)" },
  { value: "Europe/London", label: "GMT (UTC+0)" },
  { value: "Asia/Tokyo", label: "JST (UTC+9)" },
  { value: "Australia/Sydney", label: "AEST (UTC+10)" }
];

export const DAYS_OF_WEEK = [
  { value: "0", label: "Sunday" },
  { value: "1", label: "Monday" },
  { value: "2", label: "Tuesday" },
  { value: "3", label: "Wednesday" },
  { value: "4", label: "Thursday" },
  { value: "5", label: "Friday" },
  { value: "6", label: "Saturday" }
];

export const TRIGGER_OPTIONS = [
  { value: "hour", label: "Every Hour" },
  { value: "day", label: "Every Day" },
  { value: "week", label: "Every Week" },
  { value: "month", label: "Every Month" },
  { value: "custom", label: "Custom (Cron Expression)" }
];
