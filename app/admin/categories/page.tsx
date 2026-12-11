import Link from "next/link";
import { AdminModal } from "@/components/admin/admin-modal";
import { AdminDataTable } from "@/components/admin/data-table";
import { CategoryForm } from "@/components/admin/category-form";
import { DeleteActionButton } from "@/components/admin/delete-action-button";
import { Button } from "@/components/ui/button";
import {
  TableCell,
  TableRow,
} from "@/components/ui/table";
import {
  formatAdminDate,
  ADMIN_PAGE_SIZE,
  getPageRange,
  parsePage,
  sanitizeSearch,
} from "@/lib/admin/table";
import { DEFAULT_STORE_TIME_ZONE } from "@/lib/admin/date-time";
import { createClient } from "@/lib/supabase/server";
import {
  deleteCategoryAction,
  saveCategoryAction,
} from "@/lib/admin/category-actions";

export const instant = false;

type CategoriesPageProps = {
  searchParams: Promise<{
    direction?: string;
    create?: string;
    edit?: string;
    page?: string;
    q?: string;
    sort?: string;
  }>;
};

const categorySorts = ["name", "slug", "description", "created_at"] as const;

export default async function CategoriesPage({ searchParams }: CategoriesPageProps) {
  const params = await searchParams;
  const query = sanitizeSearch(params.q);
  const page = parsePage(params.page);
  const sort = categorySorts.includes(params.sort as (typeof categorySorts)[number])
    ? params.sort!
    : "created_at";
  const direction = params.direction === "asc" ? "asc" : "desc";
  const { from, to } = getPageRange(page);
  const supabase = await createClient();
  let categoriesQuery = supabase
    .from("categories")
    .select("*", { count: "exact" })
    .order(sort, { ascending: direction === "asc" })
    .range(from, to);
  if (query) {
    categoriesQuery = categoriesQuery.or(
      `name.ilike.%${query}%,slug.ilike.%${query}%`,
    );
  }
  const editingCategoryPromise = params.edit
    ? supabase.from("categories").select("*").eq("id", params.edit).maybeSingle()
    : Promise.resolve({ data: null, error: null });
  const settingsPromise = supabase.from("store_settings").select("timezone").eq("id", 1).maybeSingle();
  const [
    { data: categories, count, error: categoriesError },
    { data: editingCategory, error: editingError },
    { data: settings, error: settingsError },
  ] = await Promise.all([categoriesQuery, editingCategoryPromise, settingsPromise]);
  if (categoriesError) throw categoriesError;
  if (editingError) throw editingError;
  if (settingsError) throw settingsError;
  const timeZone = settings?.timezone ?? DEFAULT_STORE_TIME_ZONE;

  const rows = (categories ?? []).map((category) => (
    <TableRow key={category.id}>
      <TableCell className="font-semibold text-brand-navy">{category.name}</TableCell>
      <TableCell className="font-mono text-xs">{category.slug}</TableCell>
      <TableCell className="max-w-xs truncate text-muted-foreground">
        {category.description || "—"}
      </TableCell>
      <TableCell className="whitespace-nowrap">{formatAdminDate(category.created_at, timeZone)}</TableCell>
      <TableCell className="whitespace-nowrap text-right">
        <div className="flex justify-end gap-2">
          <Button asChild size="sm" variant="outline">
            <Link href={`/admin/categories?edit=${category.id}`}>Edit</Link>
          </Button>
          <DeleteActionButton
            id={category.id}
            confirmMessage={`Hapus kategori "${category.name}"?`}
            action={deleteCategoryAction}
          />
        </div>
      </TableCell>
    </TableRow>
  ));

  return (
    <div className="space-y-7">
      <header>
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-brand-sage">CMS katalog</p>
        <div className="mt-1 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-3xl font-semibold text-brand-navy sm:text-4xl">Kategori</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Kelola kategori yang digunakan untuk menyusun katalog produk.
            </p>
          </div>
          <Button asChild className="w-full sm:w-auto">
            <Link href="/admin/categories?create=1">Tambah kategori</Link>
          </Button>
        </div>
      </header>

      {(params.create === "1" || editingCategory) && (
        <AdminModal
          closeHref="/admin/categories"
          title={editingCategory ? "Edit kategori" : "Tambah kategori"}
        >
          <CategoryForm
            initialData={editingCategory}
            saveCategory={saveCategoryAction}
          />
        </AdminModal>
      )}

      <AdminDataTable
        basePath="/admin/categories"
        columns={[
          { label: "Nama", sortKey: "name" },
          { label: "Slug", sortKey: "slug" },
          { label: "Deskripsi", sortKey: "description" },
          { label: "Ditambahkan", sortKey: "created_at" },
          { label: "Aksi" },
        ]}
        direction={direction}
        page={page}
        pageSize={ADMIN_PAGE_SIZE}
        query={query}
        rows={rows}
        sort={sort}
        total={count ?? 0}
      />
    </div>
  );
}
