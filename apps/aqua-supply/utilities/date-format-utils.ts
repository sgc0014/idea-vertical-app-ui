/**
 * Formats a date to IST timezone in the format: "DD MMM YYYY HH:mm IST"
 * @param date - The date to format
 * @returns Formatted date string (e.g., "14 Nov 2025 11:00 IST")
 */
export function formatDateToIST(date: Date): string {
  // Convert to IST (UTC+5:30)
  const istOffset = 5.5 * 60 * 60 * 1000; // IST offset in milliseconds
  const utcTime = new Date(date.getTime());
  const istDate = new Date(utcTime.getTime() + istOffset);

  const day = istDate.getUTCDate();
  const monthNames = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];
  const month = monthNames[istDate.getUTCMonth()];
  const year = istDate.getUTCFullYear();
  const hours = istDate.getUTCHours().toString().padStart(2, "0");
  const minutes = istDate.getUTCMinutes().toString().padStart(2, "0");

  return `${day} ${month} ${year} ${hours}:${minutes} IST`;
}

