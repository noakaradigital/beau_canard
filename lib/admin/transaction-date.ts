import {
  DEFAULT_STORE_TIME_ZONE,
  formatDateTime,
  getStoreTimeZoneLabel,
  isValidStoreTimeZone,
} from "@/lib/admin/date-time";

export { DEFAULT_STORE_TIME_ZONE, getStoreTimeZoneLabel, isValidStoreTimeZone };

function getTransactionDateParts(value: string | Date, timeZone: string) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) throw new Error("Tanggal transaksi tidak valid.");
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const get = (type: Intl.DateTimeFormatPartTypes) => {
    const part = parts.find((item) => item.type === type)?.value;
    if (!part) throw new Error(`Bagian tanggal ${type} tidak tersedia.`);
    return part;
  };
  return {
    year: get("year"),
    month: get("month"),
    day: get("day"),
    hour: get("hour"),
    minute: get("minute"),
  };
}

export function getTransactionDateKey(
  value: string | Date,
  timeZone = DEFAULT_STORE_TIME_ZONE,
) {
  const { year, month, day } = getTransactionDateParts(value, timeZone);
  return `${year}-${month}-${day}`;
}

export function toTransactionDateTimeInput(
  value: string | Date,
  timeZone = DEFAULT_STORE_TIME_ZONE,
) {
  const { year, month, day, hour, minute } = getTransactionDateParts(value, timeZone);
  return `${year}-${month}-${day}T${hour}:${minute}`;
}

export function getCurrentTransactionDateTimeInput(timeZone = DEFAULT_STORE_TIME_ZONE) {
  return toTransactionDateTimeInput(new Date(), timeZone);
}

export function transactionDateTimeInputToIso(
  value: string,
  timeZone = DEFAULT_STORE_TIME_ZONE,
) {
  const localValue = /^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00` : value;
  const matched = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(localValue);
  if (!matched || !isValidStoreTimeZone(timeZone)) return null;

  const [, year, month, day, hour, minute] = matched;
  const targetAsUtc = Date.UTC(Number(year), Number(month) - 1, Number(day), Number(hour), Number(minute));
  const targetParts = { year, month, day, hour, minute };
  if (Object.entries(targetParts).some(([key, part]) =>
    getTransactionDateParts(new Date(targetAsUtc), "UTC")[key as keyof typeof targetParts] !== part
  )) return null;

  let timestamp = targetAsUtc;
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const localParts = getTransactionDateParts(new Date(timestamp), timeZone);
    const localAsUtc = Date.UTC(
      Number(localParts.year),
      Number(localParts.month) - 1,
      Number(localParts.day),
      Number(localParts.hour),
      Number(localParts.minute),
    );
    timestamp += targetAsUtc - localAsUtc;
  }

  const result = new Date(timestamp);
  if (Number.isNaN(result.getTime())) return null;
  const actual = getTransactionDateParts(result, timeZone);
  if (Object.keys(targetParts).some((key) =>
    actual[key as keyof typeof targetParts] !== targetParts[key as keyof typeof targetParts]
  )) return null;
  return result.toISOString();
}

export function formatTransactionDateTime(
  value: string,
  timeZone = DEFAULT_STORE_TIME_ZONE,
) {
  return formatDateTime(value, timeZone);
}

export function addTransactionCalendarDays(dateKey: string, days: number) {
  const date = new Date(`${dateKey}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) throw new Error("Tanggal transaksi tidak valid.");
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}
