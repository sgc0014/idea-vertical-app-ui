import {
  startOfDay,
  endOfDay,
  subDays,
  startOfMonth,
  endOfMonth,
  startOfYear,
  subMonths,
  format,
} from "date-fns";

/**
 * Converts a time period string to a date range tuple
 * @param timePeriod - The time period identifier (e.g., "last_7_days", "this_month")
 * @returns A tuple of [startDate, endDate] in YYYY-MM-DD format, or null for "all_time"
 */
export const getDateRangeFromTimePeriod = (
  timePeriod: string
): [string, string] | null => {
  const now = new Date();
  let startDate: Date;
  let endDate: Date = now;

  switch (timePeriod) {
    case "today":
      startDate = startOfDay(now);
      endDate = endOfDay(now);
      break;
    case "yesterday":
      startDate = startOfDay(subDays(now, 1));
      endDate = endOfDay(subDays(now, 1));
      break;
    case "last_7_days":
      startDate = startOfDay(subDays(now, 6));
      endDate = endOfDay(now);
      break;
    case "last_30_days":
      startDate = startOfDay(subDays(now, 29));
      endDate = endOfDay(now);
      break;
    case "last_90_days":
      startDate = startOfDay(subDays(now, 89));
      endDate = endOfDay(now);
      break;
    case "this_month":
      startDate = startOfMonth(now);
      endDate = endOfDay(now);
      break;
    case "last_month": {
      const lastMonth = subMonths(now, 1);
      startDate = startOfMonth(lastMonth);
      endDate = endOfMonth(lastMonth);
      break;
    }
    case "this_year":
      startDate = startOfYear(now);
      endDate = endOfDay(now);
      break;
    case "all_time":
      return null; // No date range filter
    default:
      return null;
  }

  // Format dates as YYYY-MM-DD using date-fns
  return [format(startDate, "yyyy-MM-dd"), format(endDate, "yyyy-MM-dd")];
};
