export const DEFAULT_STORE_TIME_ZONE = "Asia/Jakarta";

export const STORE_TIME_ZONES = [
  "Asia/Jakarta",
  "Asia/Makassar",
  "Asia/Jayapura",
] as const;

const timeZoneLabels: Record<(typeof STORE_TIME_ZONES)[number], string> = {
  "Asia/Jakarta": "WIB",
  "Asia/Makassar": "WITA",
  "Asia/Jayapura": "WIT",
};

export function isValidStoreTimeZone(timeZone: string): boolean {
  return STORE_TIME_ZONES.some((supportedTimeZone) => supportedTimeZone === timeZone);
}

export function getStoreTimeZoneLabel(timeZone: string) {
  return timeZoneLabels[timeZone as keyof typeof timeZoneLabels] ?? timeZone;
}

export function formatDateTime(
  dateInput: string | Date,
  timeZone = DEFAULT_STORE_TIME_ZONE,
) {
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(date.getTime())) throw new Error("Tanggal dan waktu tidak valid.");

  const dateParts = new Intl.DateTimeFormat("id-ID", {
    timeZone,
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).formatToParts(date);
  const timeParts = new Intl.DateTimeFormat("id-ID", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const part = (parts: Intl.DateTimeFormatPart[], type: Intl.DateTimeFormatPartTypes) => {
    const value = parts.find((item) => item.type === type)?.value;
    if (!value) throw new Error(`Bagian tanggal ${type} tidak tersedia.`);
    return value;
  };
  const dateLabel = `${part(dateParts, "day")} ${part(dateParts, "month")} ${part(dateParts, "year")}`;
  const timeLabel = `${part(timeParts, "hour")}:${part(timeParts, "minute")}`;
  return `${dateLabel}, ${timeLabel} ${getStoreTimeZoneLabel(timeZone)}`;
}