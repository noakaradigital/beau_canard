import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { DataTableFilters, type AdminTableFilterField } from "@/components/admin/data-table-filters";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export type AdminTableColumn = {
  label: string;
  sortKey?: string;
};

type AdminDataTableProps = {
  basePath: string;
  columns: AdminTableColumn[];
  direction: "asc" | "desc";
  page: number;
  pageSize: number;
  query: string;
  filters?: Record<string, string>;
  filterFields?: AdminTableFilterField[];
  rows: ReactNode;
  sort: string;
  total: number;
};

export function AdminDataTable({
  basePath,
  columns,
  direction,
  page,
  pageSize,
  query,
  filters = {},
  filterFields = [],
  rows,
  sort,
  total,
}: AdminDataTableProps) {
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(Math.max(page, 1), pageCount);

  function pageHref(nextPage: number, nextSort = sort, nextDirection = direction) {
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    for (const [name, value] of Object.entries(filters)) {
      if (value) params.set(name, value);
    }
    if (nextPage > 1) params.set("page", String(nextPage));
    if (nextSort) params.set("sort", nextSort);
    params.set("direction", nextDirection);
    const search = params.toString();
    return search ? `${basePath}?${search}` : basePath;
  }

  const visiblePages = [...new Set(
    [1, currentPage - 1, currentPage, currentPage + 1, pageCount]
      .filter((item) => item >= 1 && item <= pageCount),
  )].sort((first, second) => first - second);
  const firstItem = total === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const lastItem = Math.min(currentPage * pageSize, total);
  const isFiltered = Boolean(query) || Object.values(filters).some(Boolean);

  return (
    <Card className="overflow-hidden border-brand-soft-blue/70 shadow-sm">
      <div className="flex flex-col gap-4 border-b border-border bg-white/70 p-4 sm:flex-row sm:items-center sm:justify-between">
        <DataTableFilters
          basePath={basePath}
          query={query}
          sort={sort}
          direction={direction}
          filters={filters}
          fields={filterFields}
        />
        <p className="shrink-0 text-sm text-muted-foreground">
          Menampilkan <span className="font-semibold text-brand-navy">{firstItem}–{lastItem}</span> dari{" "}
          <span className="font-semibold text-brand-navy">{total}</span> data
        </p>
      </div>
      <Table className="min-w-[720px]">
        <TableHeader>
          <TableRow className="bg-brand-cloud-blue/70 hover:bg-brand-cloud-blue/70">
            {columns.map((column) => {
              const nextDirection =
                sort === column.sortKey && direction === "asc" ? "desc" : "asc";
              return (
                <TableHead key={column.label}>
                  {column.sortKey ? (
                    <Link
                      href={pageHref(1, column.sortKey, nextDirection)}
                      className="inline-flex items-center gap-1 hover:text-brand-slate"
                    >
                      {column.label}
                      {sort === column.sortKey && (
                        <span aria-label={direction === "asc" ? "menaik" : "menurun"}>
                          {direction === "asc" ? "↑" : "↓"}
                        </span>
                      )}
                    </Link>
                  ) : column.label}
                </TableHead>
              );
            })}
          </TableRow>
        </TableHeader>
        <TableBody>
          {total === 0 ? (
            <TableRow>
              <TableCell colSpan={columns.length} className="py-12 text-center text-muted-foreground">
                {isFiltered
                  ? "Tidak ada data yang cocok. Coba ubah pencarian atau filter."
                  : "Data belum tersedia."}
              </TableCell>
            </TableRow>
          ) : rows}
        </TableBody>
      </Table>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-white/70 p-4">
        {currentPage <= 1 ? (
          <Button size="sm" variant="outline" disabled>
            <ChevronLeft aria-hidden="true" className="mr-1 size-4" />
            Sebelumnya
          </Button>
        ) : (
          <Button asChild size="sm" variant="outline">
            <Link href={pageHref(currentPage - 1)}>
              <ChevronLeft aria-hidden="true" className="mr-1 size-4" />
              Sebelumnya
            </Link>
          </Button>
        )}
        <nav aria-label="Halaman tabel" className="order-3 flex w-full items-center justify-center gap-1 sm:order-none sm:w-auto">
          {visiblePages.map((item, index) => {
            const previous = visiblePages[index - 1];
            return (
              <span key={item} className="flex items-center gap-1">
                {previous !== undefined && item - previous > 1 && (
                  <span aria-hidden="true" className="px-1 text-muted-foreground">…</span>
                )}
                <Button
                  asChild={item !== currentPage}
                  size="sm"
                  variant={item === currentPage ? "default" : "outline"}
                  aria-current={item === currentPage ? "page" : undefined}
                  className="min-w-9 px-2"
                >
                  {item === currentPage ? (
                    <span>{item}</span>
                  ) : (
                    <Link href={pageHref(item)}>{item}</Link>
                  )}
                </Button>
              </span>
            );
          })}
        </nav>
        {currentPage >= pageCount ? (
          <Button size="sm" variant="outline" disabled>
            Berikutnya
            <ChevronRight aria-hidden="true" className="ml-1 size-4" />
          </Button>
        ) : (
          <Button asChild size="sm" variant="outline">
            <Link href={pageHref(currentPage + 1)}>
              Berikutnya
              <ChevronRight aria-hidden="true" className="ml-1 size-4" />
            </Link>
          </Button>
        )}
      </div>
    </Card>
  );
}
