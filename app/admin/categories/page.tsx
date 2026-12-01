import Link from "next/link";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { AdminModal } from "@/components/admin/admin-modal";
import { AdminDataTable } from "@/components/admin/data-table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  TableCell,
  TableRow,
} from "@/components/ui/table";
import {
  ADMIN_PAGE_SIZE,
  getPageRange,
  parsePage,
  sanitizeSearch,
} from "@/lib/admin/table";
import { createClient } from "@/lib/supabase/server";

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

const categorySorts = ["name", "slug", "created_at"] as const;

export default async function CategoriesPage({ searchParams }: CategoriesPageProps) {
  const params = await searchParams;
  const query = sanitizeSearch(params.q);
  const page = parsePage(params.page);
  const sort = categorySorts.includes(params.sort as (typeof categorySorts)[number])
    ? params.sort!
    : "name";
  const direction = params.direction === "desc" ? "desc" : "asc";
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
  const { data: categories, count, error: categoriesError } = await categoriesQuery;
  if (categoriesError) throw categoriesError;

  const { data: editingCategory, error: editingError } = params.edit
    ? await supabase
        .from("categories")
        .select("*")
        .eq("id", params.edit)
        .maybeSingle()
    : { data: null, error: null };
  if (editingError) throw editingError;

  async function saveCategory(formData: FormData) {
    "use server";
    const client = await createClient();
    const id = String(formData.get("id") ?? "");
    const name = String(formData.get("name") ?? "").trim();
    const slug = String(formData.get("slug") ?? "")
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    const description = String(formData.get("description") ?? "").trim() || null;
    if (!name || !slug) throw new Error("Nama dan slug kategori wajib diisi.");
    if (name.length > 100 || slug.length > 120) {
      throw new Error("Nama atau slug kategori melebihi batas karakter.");
    }

    const { data: userData, error: userError } = await client.auth.getUser();
    if (userError) throw userError;
    if (!userData.user) throw new Error("Sesi admin tidak ditemukan.");

    const result = id
      ? await client
          .from("categories")
          .update({
            name,
            slug,
            description,
            updated_at: new Date().toISOString(),
          })
          .eq("id", id)
      : await client.from("categories").insert({
          name,
          slug,
          description,
          created_by: userData.user.id,
        });
    if (result.error) throw result.error;
    revalidatePath("/admin/categories");
    revalidatePath("/shop");
    revalidatePath("/");
    redirect("/admin/categories");
  }

  async function deleteCategory(formData: FormData) {
    "use server";
    const client = await createClient();
    const id = String(formData.get("id") ?? "");
    if (!id) throw new Error("Kategori tidak ditemukan.");
    const { error } = await client.from("categories").delete().eq("id", id);
    if (error) throw error;
    revalidatePath("/admin/categories");
    revalidatePath("/shop");
    revalidatePath("/");
    redirect("/admin/categories");
  }

  const rows = (categories ?? []).map((category) => (
    <TableRow key={category.id}>
      <TableCell className="font-semibold text-brand-navy">{category.name}</TableCell>
      <TableCell className="font-mono text-xs">{category.slug}</TableCell>
      <TableCell className="max-w-xs truncate text-muted-foreground">
        {category.description || "—"}
      </TableCell>
      <TableCell className="whitespace-nowrap text-right">
        <div className="flex justify-end gap-2">
          <Button asChild size="sm" variant="outline">
            <Link href={`/admin/categories?edit=${category.id}`}>Edit</Link>
          </Button>
          <form action={deleteCategory}>
            <input type="hidden" name="id" value={category.id} />
            <Button size="sm" variant="destructive">Hapus</Button>
          </form>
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
          <form action={saveCategory} className="grid gap-4 md:grid-cols-2">
            {editingCategory && <input type="hidden" name="id" value={editingCategory.id} />}
            <label className="grid gap-2 text-sm font-medium">
              Nama kategori
              <Input
                name="name"
                required
                maxLength={100}
                defaultValue={editingCategory?.name ?? ""}
                placeholder="Contoh: Loungewear"
              />
            </label>
            <label className="grid gap-2 text-sm font-medium">
              Slug
              <Input
                name="slug"
                required
                maxLength={120}
                defaultValue={editingCategory?.slug ?? ""}
                placeholder="loungewear"
              />
            </label>
            <label className="grid gap-2 text-sm font-medium md:col-span-2">
              Deskripsi
              <textarea
                name="description"
                maxLength={2000}
                defaultValue={editingCategory?.description ?? ""}
                className="min-h-24 rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-1 focus-visible:ring-ring"
              />
            </label>
            <div className="flex gap-2 md:col-span-2">
              <Button type="submit">{editingCategory ? "Simpan perubahan" : "Tambah kategori"}</Button>
              <Button asChild type="button" variant="outline">
                <Link href="/admin/categories">Batal</Link>
              </Button>
            </div>
          </form>
        </AdminModal>
      )}

      <AdminDataTable
        basePath="/admin/categories"
        columns={[
          { label: "Nama", sortKey: "name" },
          { label: "Slug", sortKey: "slug" },
          { label: "Deskripsi" },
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
