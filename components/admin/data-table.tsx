import Link from "next/link";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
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
  rows,
  sort,
  total,
}: AdminDataTableProps) {
  const pageCount = Math.max(1, Math.ceil(total / pageSize));

  function pageHref(nextPage: number, nextSort = sort, nextDirection = direction) {
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    if (nextPage > 1) params.set("page", String(nextPage));
    if (nextSort) params.set("sort", nextSort);
    if (nextDirection !== "asc") params.set("direction", nextDirection);
    const search = params.toString();
    return search ? `${basePath}?${search}` : basePath;
  }

  return (
    <Card className="overflow-hidden border-brand-soft-blue/70 shadow-sm">
      <div className="flex flex-col gap-3 border-b border-border bg-white/70 p-4 sm:flex-row sm:items-center sm:justify-between">
        <form action={basePath} method="get" className="flex w-full gap-2 sm:max-w-sm">
          <Input
            name="q"
            defaultValue={query}
            placeholder="Cari data..."
            aria-label="Cari data"
          />
          <Button type="submit" variant="secondary">Cari</Button>
        </form>
        <p className="text-sm text-muted-foreground">
          {total} data · Halaman {Math.min(page, pageCount)} dari {pageCount}
        </p>
      </div>
      <Table className="min-w-[720px]">
        <TableHeader>
          <TableRow className="bg-brand-cream/70 hover:bg-brand-cream/70">
            {columns.map((column) => {
              const nextDirection =
                sort === column.sortKey && direction === "asc" ? "desc" : "asc";
              return (
                <TableHead key={column.label}>
                  {column.sortKey ? (
                    <Link
                      href={pageHref(1, column.sortKey, nextDirection)}
                      className="inline-flex items-center gap-1 hover:text-brand-plum"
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
                Data belum tersedia.
              </TableCell>
            </TableRow>
          ) : rows}
        </TableBody>
      </Table>
      <div className="flex items-center justify-between border-t border-border bg-white/70 p-4">
        {page <= 1 ? (
          <Button size="sm" variant="outline" disabled>Sebelumnya</Button>
        ) : (
          <Button asChild size="sm" variant="outline">
            <Link href={pageHref(page - 1)}>Sebelumnya</Link>
          </Button>
        )}
        {page >= pageCount ? (
          <Button size="sm" variant="outline" disabled>Berikutnya</Button>
        ) : (
          <Button asChild size="sm" variant="outline">
            <Link href={pageHref(page + 1)}>Berikutnya</Link>
          </Button>
        )}
      </div>
    </Card>
  );
}
