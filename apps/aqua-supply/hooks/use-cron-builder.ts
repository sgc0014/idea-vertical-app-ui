import cronstrue from "cronstrue";
import { getTimezoneOffsetMinutes } from "@/utilities/timezone-constants";

interface UseCronBuilderReturn {
  generateCronExpression: (params: {
    scheduleType: string;
    minute?: string;
    time?: string;
    dayOfWeek?: string;
    dayOfMonth?: string;
  }) => string;
  validateCronExpression: (expression: string) => {
    isValid: boolean;
    description: string;
  };
  convertTimeToUTC: (time: string, timezone: string) => string;
}

export function useCronBuilder(): UseCronBuilderReturn {
  const generateCronExpression = ({
    scheduleType,
    minute,
    time,
    dayOfWeek,
    dayOfMonth,
  }: {
    scheduleType: string;
    minute?: string;
    time?: string;
    dayOfWeek?: string;
    dayOfMonth?: string;
  }): string => {
    if (!scheduleType) return "";

    switch (scheduleType) {
      case "every_hour":
        return minute ? `${minute} * * * *` : "0 * * * *";

      case "every_day": {
        if (!time) return "0 0 * * *";
        const [hour, min] = time.split(":");
        return `${min} ${hour} * * *`;
      }

      case "every_week": {
        if (!time || !dayOfWeek) return "0 0 * * 0";
        const [hour, min] = time.split(":");
        return `${min} ${hour} * * ${dayOfWeek}`;
      }

      case "every_month": {
        if (!time || !dayOfMonth) return "0 0 1 * *";
        const [hour, min] = time.split(":");
        return `${min} ${hour} ${dayOfMonth} * *`;
      }

      case "custom":
        return "* * * * *";

      default:
        return "";
    }
  };

  const validateCronExpression = (expression: string) => {
    if (!expression) {
      return {
        isValid: false,
        description: "Please enter a cron expression",
      };
    }

    try {
      const description = cronstrue.toString(expression);
      return {
        isValid: true,
        description,
      };
    } catch (error) {
      console.error(error);
      return {
        isValid: false,
        description: "Invalid cron expression",
      };
    }
  };

  /**
   * Convert time from a specific timezone to UTC
   * @param time Time in format "HH:MM"
   * @param timezone Timezone string (e.g., "UTC", "America/New_York")
   * @returns Time in UTC in format "HH:MM"
   */
  const convertTimeToUTC = (time: string, timezone: string): string => {
    if (!time) return time;

    try {
      // Parse the time (format: "HH:mm")
      const [hourStr, minuteStr] = time.split(":");
      const hour = parseInt(hourStr, 10);
      const min = parseInt(minuteStr, 10);

      // Get the timezone offset (positive for east of UTC, negative for west of UTC)
      const timezoneOffsetMinutes = getTimezoneOffsetMinutes(timezone);

      // Calculate total minutes in local time
      let totalMinutes = hour * 60 + min;

      // Subtract the offset to get UTC time
      // For timezones east of UTC (positive offset), we subtract the offset
      // For timezones west of UTC (negative offset), we add the offset (subtract negative)
      totalMinutes -= timezoneOffsetMinutes;

      // Handle wraparound for next/previous day
      while (totalMinutes < 0) totalMinutes += 24 * 60;
      totalMinutes %= 24 * 60;

      // Convert back to hours and minutes
      const utcHour = Math.floor(totalMinutes / 60);
      const utcMinute = totalMinutes % 60;

      // Format back to "HH:mm"
      return `${utcHour.toString().padStart(2, "0")}:${utcMinute
        .toString()
        .padStart(2, "0")}`;
    } catch (error) {
      console.error("Error converting time to UTC:", error);
      // Fall back to original time if conversion fails
      return time;
    }
  };

  return {
    generateCronExpression,
    validateCronExpression,
    convertTimeToUTC,
  };
}
