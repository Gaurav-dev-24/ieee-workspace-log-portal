import { formatInTimeZone } from "date-fns-tz";

export const IST_TIMEZONE = "Asia/Kolkata";

export const getNow = () => new Date();

export const formatIstDateTime = (date: Date) =>
  formatInTimeZone(date, IST_TIMEZONE, "yyyy-MM-dd HH:mm:ss");

export const formatIstTime = (date: Date) =>
  formatInTimeZone(date, IST_TIMEZONE, "HH:mm:ss");

export const formatDurationLabel = (durationMinutes: number) => {
  const hours = Math.floor(durationMinutes / 60);
  const minutes = durationMinutes % 60;

  if (hours && minutes) {
    return `${hours}h ${minutes}m`;
  }

  if (hours) {
    return `${hours}h`;
  }

  return `${minutes}m`;
};
