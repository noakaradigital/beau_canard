import { DEFAULT_STORE_TIME_ZONE, formatDateTime } from "@/lib/admin/date-time";

export const ADMIN_PAGE_SIZE = 10;

export type AdminSortDirection = "asc" | "desc";
export type AdminSortValue = string | number | boolean | null | undefined;

export function compareAdminSortValues(
  first: AdminSortValue,
  second: AdminSortValue,
  direction: AdminSortDirection,
) {
  if (first == null) return second == null ? 0 : 1;
  if (second == null) return -1;

  const comparison = typeof first === "number" && typeof second === "number"
    ? first - second
    : typeof first === "boolean" && typeof second === "boolean"
      ? Number(first) - Number(second)
      : String(first).localeCompare(String(second), "id", { numeric: true, sensitivity: "base" });
  return comparison * (direction === "asc" ? 1 : -1);
}

export function formatAdminDate(
  value?: string | null,
  timeZone = DEFAULT_STORE_TIME_ZONE,
) {
  if (!value) return "—";
  return formatDateTime(value, timeZone);
}

export function parsePage(value?: string) {
  const page = Number.parseInt(value ?? "1", 10);
  return Number.isFinite(page) ? Math.min(Math.max(page, 1), 10000) : 1;
}

export function sanitizeSearch(value?: string) {
  return (value ?? "")
    .trim()
    .replace(/[^a-zA-Z0-9 _-]/g, "")
    .slice(0, 100);
}

export function getPageRange(page: number) {
  const from = (page - 1) * ADMIN_PAGE_SIZE;
  return { from, to: from + ADMIN_PAGE_SIZE - 1 };
}
