export interface TimeZoneOption {
  value: string;
  label: string;
  offsetMinutes: number;
}

export const TIMEZONE_OPTIONS: TimeZoneOption[] = [
  { value: "UTC", label: "UTC", offsetMinutes: 0 },
  { value: "GMT", label: "GMT", offsetMinutes: 0 },
  {
    value: "America/New_York",
    label: "Eastern Time (ET)",
    offsetMinutes: -300,
  },
  { value: "America/Chicago", label: "Central Time (CT)", offsetMinutes: -360 },
  { value: "America/Denver", label: "Mountain Time (MT)", offsetMinutes: -420 },
  {
    value: "America/Los_Angeles",
    label: "Pacific Time (PT)",
    offsetMinutes: -480,
  },
  { value: "America/Anchorage", label: "Alaska Time", offsetMinutes: -540 },
  { value: "Pacific/Honolulu", label: "Hawaii Time", offsetMinutes: -600 },
  { value: "Europe/London", label: "British Time (BST)", offsetMinutes: 0 },
  {
    value: "Europe/Paris",
    label: "Central European Time (CET)",
    offsetMinutes: 60,
  },
  {
    value: "Europe/Helsinki",
    label: "Eastern European Time (EET)",
    offsetMinutes: 120,
  },
  { value: "Europe/Moscow", label: "Moscow Time (MSK)", offsetMinutes: 180 },
  { value: "Asia/Tehran", label: "Iran Time (IRST)", offsetMinutes: 210 },
  { value: "Asia/Dubai", label: "Gulf Time (GST)", offsetMinutes: 240 },
  { value: "Asia/Kabul", label: "Afghanistan Time", offsetMinutes: 270 },
  { value: "Asia/Karachi", label: "Pakistan Time (PKT)", offsetMinutes: 300 },
  { value: "Asia/Kolkata", label: "India Time (IST)", offsetMinutes: 330 },
  { value: "Asia/Kathmandu", label: "Nepal Time", offsetMinutes: 345 },
  { value: "Asia/Dhaka", label: "Bangladesh Time (BST)", offsetMinutes: 360 },
  { value: "Asia/Rangoon", label: "Myanmar Time", offsetMinutes: 390 },
  { value: "Asia/Bangkok", label: "Indochina Time (ICT)", offsetMinutes: 420 },
  { value: "Asia/Shanghai", label: "China Time (CST)", offsetMinutes: 480 },
  { value: "Asia/Tokyo", label: "Japan Time (JST)", offsetMinutes: 540 },
  {
    value: "Australia/Adelaide",
    label: "Central Australia Time",
    offsetMinutes: 570,
  },
  {
    value: "Australia/Sydney",
    label: "Australian Eastern Time (AET)",
    offsetMinutes: 600,
  },
  {
    value: "Pacific/Guadalcanal",
    label: "Solomon Islands Time",
    offsetMinutes: 660,
  },
  {
    value: "Pacific/Auckland",
    label: "New Zealand Time (NZT)",
    offsetMinutes: 720,
  },
  {
    value: "Pacific/Kiritimati",
    label: "Line Islands Time",
    offsetMinutes: 840,
  },
];

export const getTimezoneOffsetMinutes = (timezone: string): number => {
  const timezoneOption = TIMEZONE_OPTIONS.find(
    (option) => option.value === timezone
  );
  return timezoneOption ? timezoneOption.offsetMinutes : 0;
};
