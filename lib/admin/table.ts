export const ADMIN_PAGE_SIZE = 10;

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
