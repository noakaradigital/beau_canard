import Link from "next/link";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { AdminModal } from "@/components/admin/admin-modal";
import { AdminDataTable } from "@/components/admin/data-table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { TableCell, TableRow } from "@/components/ui/table";
import {
  ADMIN_PAGE_SIZE,
  getPageRange,
  parsePage,
  sanitizeSearch,
} from "@/lib/admin/table";
import { formatPrice } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type { StockStatus } from "@/types/database";

export const instant = false;

type VariantsPageProps = {
  searchParams: Promise<{
    direction?: string;
    create?: string;
    edit?: string;
    page?: string;
    q?: string;
    sort?: string;
  }>;
};

const stockStatuses: StockStatus[] = ["ready", "preorder", "out_of_stock"];
const variantSorts = ["color_name", "size", "stock_status", "created_at"] as const;

export default async function VariantsPage({ searchParams }: VariantsPageProps) {
  const params = await searchParams;
  const query = sanitizeSearch(params.q);
  const page = parsePage(params.page);
  const sort = variantSorts.includes(params.sort as (typeof variantSorts)[number])
    ? params.sort!
    : "created_at";
  const direction = params.direction === "asc" ? "asc" : "desc";
  const { from, to } = getPageRange(page);
  const supabase = await createClient();
  let variantsQuery = supabase
    .from("product_variants")
    .select("*, product:products(name,slug)", { count: "exact" })
    .order(sort, { ascending: direction === "asc" })
    .range(from, to);
  if (query) {
    variantsQuery = variantsQuery.or(
      `color_name.ilike.%${query}%,size.ilike.%${query}%`,
    );
  }
  const [variantsResult, productsResult] = await Promise.all([
    variantsQuery,
    supabase.from("products").select("id,name").order("name"),
  ]);
  if (variantsResult.error) throw variantsResult.error;
  if (productsResult.error) throw productsResult.error;

  const { data: editingVariant, error: editingError } = params.edit
    ? await supabase.from("product_variants").select("*").eq("id", params.edit).maybeSingle()
    : { data: null, error: null };
  if (editingError) throw editingError;

  async function saveVariant(formData: FormData) {
    "use server";
    const client = await createClient();
    const id = String(formData.get("id") ?? "");
    const productId = String(formData.get("product_id") ?? "");
    const colorName = String(formData.get("color_name") ?? "").trim();
    const colorHex = String(formData.get("color_hex") ?? "").trim() || null;
    const size = String(formData.get("size") ?? "").trim();
    const rawPrice = String(formData.get("price") ?? "").trim();
    const price = rawPrice ? Number(rawPrice) : null;
    const stockStatus = String(formData.get("stock_status") ?? "");
    if (!productId || !colorName || !size || colorName.length > 50 || size.length > 20) {
      throw new Error("Produk, nama warna, dan ukuran wajib diisi.");
    }
    if (!stockStatuses.includes(stockStatus as StockStatus)) {
      throw new Error("Status stok tidak valid.");
    }
    if (colorHex && !/^#[0-9A-Fa-f]{6}$/.test(colorHex)) {
      throw new Error("Warna harus menggunakan format HEX, contoh #FFFFFF.");
    }
    if (price !== null && (!Number.isSafeInteger(price) || price < 0)) {
      throw new Error("Harga varian harus berupa bilangan bulat positif.");
    }

    const values = {
      product_id: productId,
      color_name: colorName,
      color_hex: colorHex,
      size,
      price,
      stock_status: stockStatus as StockStatus,
      is_active: formData.get("is_active") === "on",
    };
    if (id) {
      const { error } = await client
        .from("product_variants")
        .update({ ...values, updated_at: new Date().toISOString() })
        .eq("id", id);
      if (error) throw error;
    } else {
      const { data: userData, error: userError } = await client.auth.getUser();
      if (userError) throw userError;
      if (!userData.user) throw new Error("Sesi admin tidak ditemukan.");
      const { error } = await client
        .from("product_variants")
        .insert({ ...values, created_by: userData.user.id });
      if (error) throw error;
    }
    revalidatePath("/admin/variants");
    revalidatePath("/admin/products");
    revalidatePath("/");
    revalidatePath("/shop");
    revalidatePath("/shop/[slug]", "page");
    redirect("/admin/variants");
  }

  async function deleteVariant(formData: FormData) {
    "use server";
    const client = await createClient();
    const id = String(formData.get("id") ?? "");
    if (!id) throw new Error("Varian tidak ditemukan.");
    const { error } = await client.from("product_variants").delete().eq("id", id);
    if (error) throw error;
    revalidatePath("/admin/variants");
    revalidatePath("/");
    revalidatePath("/shop");
    revalidatePath("/shop/[slug]", "page");
    redirect("/admin/variants");
  }

  const rows = (variantsResult.data ?? []).map((variant) => (
    <TableRow key={variant.id}>
      <TableCell>
        <p className="font-semibold text-brand-navy">{variant.product?.name ?? "Produk dihapus"}</p>
        <p className="mt-1 text-xs text-muted-foreground">{variant.product?.slug}</p>
      </TableCell>
      <TableCell>
        <span className="inline-flex items-center gap-2">
          <span
            aria-hidden="true"
            className="size-4 rounded-full border border-border"
            style={{ backgroundColor: variant.color_hex ?? "#FFFFFF" }}
          />
          {variant.color_name}
        </span>
      </TableCell>
      <TableCell>{variant.size}</TableCell>
      <TableCell className="whitespace-nowrap">
        {variant.price === null ? "Harga dasar" : formatPrice(variant.price)}
      </TableCell>
      <TableCell>
        <span className="rounded-full bg-brand-soft-blue/40 px-2.5 py-1 text-xs font-semibold capitalize text-brand-navy">
          {variant.stock_status.replace("_", " ")}
        </span>
      </TableCell>
      <TableCell className="whitespace-nowrap text-right">
        <div className="flex justify-end gap-2">
          <Button asChild size="sm" variant="outline">
            <Link href={`/admin/variants?edit=${variant.id}`}>Edit</Link>
          </Button>
          <form action={deleteVariant}>
            <input type="hidden" name="id" value={variant.id} />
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
            <h1 className="text-3xl font-semibold text-brand-navy sm:text-4xl">Varian produk</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Atur kombinasi warna, ukuran, harga, dan status stok.
            </p>
          </div>
          <Button asChild className="w-full sm:w-auto">
            <Link href="/admin/variants?create=1">Tambah varian</Link>
          </Button>
        </div>
      </header>

      {(params.create === "1" || editingVariant) && (
        <AdminModal
          closeHref="/admin/variants"
          title={editingVariant ? "Edit varian" : "Tambah varian"}
        >
          <form action={saveVariant} className="grid gap-4 md:grid-cols-2">
            {editingVariant && <input type="hidden" name="id" value={editingVariant.id} />}
            <label className="grid gap-2 text-sm font-medium">
              Produk
              <select
                name="product_id"
                required
                defaultValue={editingVariant?.product_id ?? ""}
                className="h-9 rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                <option value="" disabled>Pilih produk</option>
                {(productsResult.data ?? []).map((product) => (
                  <option key={product.id} value={product.id}>{product.name}</option>
                ))}
              </select>
            </label>
            <label className="grid gap-2 text-sm font-medium">
              Nama warna
              <Input name="color_name" required maxLength={50} defaultValue={editingVariant?.color_name ?? ""} placeholder="Contoh: Sage" />
            </label>
            <label className="grid gap-2 text-sm font-medium">
              Warna HEX
              <Input name="color_hex" maxLength={7} defaultValue={editingVariant?.color_hex ?? ""} placeholder="#8FAF8B" />
            </label>
            <label className="grid gap-2 text-sm font-medium">
              Ukuran
              <Input name="size" required maxLength={20} defaultValue={editingVariant?.size ?? ""} placeholder="S, M, L, XL" />
            </label>
            <label className="grid gap-2 text-sm font-medium">
              Harga khusus (opsional)
              <Input name="price" type="number" min={0} step={100} defaultValue={editingVariant?.price ?? ""} />
            </label>
            <label className="grid gap-2 text-sm font-medium">
              Status stok
              <select
                name="stock_status"
                defaultValue={editingVariant?.stock_status ?? "ready"}
                className="h-9 rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                <option value="ready">Ready</option>
                <option value="preorder">Pre-order</option>
                <option value="out_of_stock">Habis</option>
              </select>
            </label>
            <label className="flex items-center gap-2 text-sm font-medium">
              <input
                name="is_active"
                type="checkbox"
                defaultChecked={editingVariant?.is_active ?? true}
                className="size-4 accent-brand-navy"
              />
              Varian aktif
            </label>
            <div className="flex gap-2 md:justify-end">
              <Button type="submit">{editingVariant ? "Simpan perubahan" : "Tambah varian"}</Button>
              <Button asChild type="button" variant="outline">
                <Link href="/admin/variants">Batal</Link>
              </Button>
            </div>
          </form>
        </AdminModal>
      )}

      <AdminDataTable
        basePath="/admin/variants"
        columns={[
          { label: "Produk" },
          { label: "Warna", sortKey: "color_name" },
          { label: "Ukuran", sortKey: "size" },
          { label: "Harga" },
          { label: "Status stok", sortKey: "stock_status" },
          { label: "Aksi" },
        ]}
        direction={direction}
        page={page}
        pageSize={ADMIN_PAGE_SIZE}
        query={query}
        rows={rows}
        sort={sort}
        total={variantsResult.count ?? 0}
      />
    </div>
  );
}
