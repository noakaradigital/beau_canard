import Link from "next/link";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { AdminModal } from "@/components/admin/admin-modal";
import { AdminDataTable } from "@/components/admin/data-table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ProductImagesManager } from "@/components/admin/product-images-manager";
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
import { formatPrice } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type { ProductImage } from "@/types/database";
import {
  PRODUCT_IMAGES_BUCKET,
  productImageStoragePath,
} from "@/lib/supabase/storage";

export const instant = false;

type ProductsPageProps = {
  searchParams: Promise<{
    direction?: string;
    create?: string;
    edit?: string;
    page?: string;
    q?: string;
    sort?: string;
  }>;
};

const productSorts = ["name", "slug", "base_price", "created_at"] as const;

export default async function ProductsPage({ searchParams }: ProductsPageProps) {
  const params = await searchParams;
  const query = sanitizeSearch(params.q);
  const page = parsePage(params.page);
  const sort = productSorts.includes(params.sort as (typeof productSorts)[number])
    ? params.sort!
    : "created_at";
  const direction = params.direction === "asc" ? "asc" : "desc";
  const { from, to } = getPageRange(page);
  const supabase = await createClient();
  let productsQuery = supabase
    .from("products")
    .select("*, category:categories(name)", { count: "exact" })
    .order(sort, { ascending: direction === "asc" })
    .range(from, to);
  if (query) {
    productsQuery = productsQuery.or(
      `name.ilike.%${query}%,slug.ilike.%${query}%`,
    );
  }
  const [productsResult, categoriesResult] = await Promise.all([
    productsQuery,
    supabase.from("categories").select("id,name").order("name"),
  ]);
  if (productsResult.error) throw productsResult.error;
  if (categoriesResult.error) throw categoriesResult.error;

  const { data: editingProduct, error: editingError } = params.edit
    ? await supabase.from("products").select("*").eq("id", params.edit).maybeSingle()
    : { data: null, error: null };
  if (editingError) throw editingError;
  const editingProductId = editingProduct?.id;
  let productImages: ProductImage[] = [];
  if (editingProduct) {
    const { data, error } = await supabase
      .from("product_images")
      .select("*")
      .eq("product_id", editingProduct.id)
      .order("sort_order");
    if (error) throw error;
    productImages = data ?? [];
  }

  async function saveProduct(formData: FormData) {
    "use server";
    const client = await createClient();
    const id = String(formData.get("id") ?? "");
    const name = String(formData.get("name") ?? "").trim();
    const slug = String(formData.get("slug") ?? "")
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "");
    const categoryId = String(formData.get("category_id") ?? "");
    const basePrice = Number(formData.get("base_price"));
    const material = String(formData.get("material") ?? "").trim() || null;
    const description = String(formData.get("description") ?? "").trim() || null;

    if (!name || !slug || !Number.isSafeInteger(basePrice) || basePrice < 0) {
      throw new Error("Nama, slug, dan harga produk yang valid wajib diisi.");
    }
    if (name.length > 200 || slug.length > 220 || (material?.length ?? 0) > 100) {
      throw new Error("Nama, slug, atau material melebihi batas karakter.");
    }
    const values = {
      name,
      slug,
      category_id: categoryId || null,
      base_price: basePrice,
      material,
      description,
      is_active: formData.get("is_active") === "on",
    };

    let savedProductId = id;
    if (id) {
      const { error } = await client
        .from("products")
        .update({ ...values, updated_at: new Date().toISOString() })
        .eq("id", id);
      if (error) throw error;
    } else {
      const { data: userData, error: userError } = await client.auth.getUser();
      if (userError) throw userError;
      if (!userData.user) throw new Error("Sesi admin tidak ditemukan.");
      const { data, error } = await client
        .from("products")
        .insert({ ...values, created_by: userData.user.id })
        .select("id")
        .single();
      if (error) throw error;
      savedProductId = data.id;
    }

    revalidatePath("/admin/products");
    revalidatePath("/admin/variants");
    revalidatePath("/");
    revalidatePath("/shop");
    redirect(`/admin/products?edit=${savedProductId}`);
  }

  async function saveSizeChart(imageUrl: string | null) {
    "use server";
    if (!editingProductId) throw new Error("Produk tidak ditemukan.");
    if (imageUrl && imageUrl.length > 500) {
      throw new Error("URL gambar size chart melampaui batas kolom database.");
    }
    const client = await createClient();
    const { error } = await client
      .from("products")
      .update({
        size_chart_image: imageUrl,
        updated_at: new Date().toISOString(),
      })
      .eq("id", editingProductId)
      .select("id")
      .single();
    if (error) throw error;
    revalidatePath("/admin/products");
    revalidatePath("/");
    revalidatePath("/shop");
    revalidatePath("/shop/[slug]", "page");
  }

  async function deleteProduct(formData: FormData) {
    "use server";
    const client = await createClient();
    const id = String(formData.get("id") ?? "");
    if (!id) throw new Error("Produk tidak ditemukan.");
    const { data: product, error: productError } = await client
      .from("products")
      .select("size_chart_image")
      .eq("id", id)
      .maybeSingle();
    if (productError) throw productError;
    const { data: images, error: imagesError } = await client
      .from("product_images")
      .select("image_url")
      .eq("product_id", id);
    if (imagesError) throw imagesError;
    const { error } = await client.from("products").delete().eq("id", id);
    if (error) throw error;
    revalidatePath("/admin/products");
    revalidatePath("/admin/variants");
    revalidatePath("/admin/inquiries");
    revalidatePath("/");
    revalidatePath("/shop");
    const storagePaths = [
      ...(images ?? []).map((image) => productImageStoragePath(image.image_url)),
      product?.size_chart_image
        ? productImageStoragePath(product.size_chart_image)
        : null,
    ].filter((path): path is string => path !== null);
    if (storagePaths.length) {
      const { error: storageError } = await client.storage
        .from(PRODUCT_IMAGES_BUCKET)
        .remove(storagePaths);
      if (storageError) {
        console.error("Failed to clean up deleted product image files:", storageError.message);
        throw new Error(`Produk terhapus, tetapi file gambar gagal dibersihkan: ${storageError.message}`);
      }
    }
    redirect("/admin/products");
  }

  const rows = (productsResult.data ?? []).map((product) => (
    <TableRow key={product.id}>
      <TableCell>
        <p className="font-semibold text-brand-navy">{product.name}</p>
        <p className="mt-1 text-xs text-muted-foreground">{product.category?.name ?? "Tanpa kategori"}</p>
      </TableCell>
      <TableCell className="font-mono text-xs">{product.slug}</TableCell>
      <TableCell className="whitespace-nowrap">{formatPrice(product.base_price)}</TableCell>
      <TableCell>
        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${product.is_active ? "bg-brand-sage/20 text-brand-navy" : "bg-brand-soft-plum/50 text-brand-plum"}`}>
          {product.is_active ? "Aktif" : "Nonaktif"}
        </span>
      </TableCell>
      <TableCell className="whitespace-nowrap text-right">
        <div className="flex justify-end gap-2">
          <Button asChild size="sm" variant="outline">
            <Link href={`/admin/products?edit=${product.id}`}>Edit & gambar</Link>
          </Button>
          <form action={deleteProduct}>
            <input type="hidden" name="id" value={product.id} />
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
            <h1 className="text-3xl font-semibold text-brand-navy sm:text-4xl">Produk</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Produk aktif tampil di katalog publik dan beranda.
            </p>
          </div>
          <Button asChild className="w-full sm:w-auto">
            <Link href="/admin/products?create=1">Tambah produk</Link>
          </Button>
        </div>
      </header>

      {(params.create === "1" || editingProduct) && (
        <AdminModal
          closeHref="/admin/products"
          title={editingProduct ? "Edit produk dan gambar" : "Tambah produk"}
        >
          <div className="space-y-6">
          <form action={saveProduct} className="grid gap-4 md:grid-cols-2">
            {editingProduct && <input type="hidden" name="id" value={editingProduct.id} />}
            <label className="grid gap-2 text-sm font-medium">
              Nama produk
              <Input name="name" required maxLength={200} defaultValue={editingProduct?.name ?? ""} />
            </label>
            <label className="grid gap-2 text-sm font-medium">
              Slug
              <Input name="slug" required maxLength={220} defaultValue={editingProduct?.slug ?? ""} />
            </label>
            <label className="grid gap-2 text-sm font-medium">
              Kategori
              <select
                name="category_id"
                defaultValue={editingProduct?.category_id ?? ""}
                className="h-9 rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                <option value="">Tanpa kategori</option>
                {(categoriesResult.data ?? []).map((category) => (
                  <option key={category.id} value={category.id}>{category.name}</option>
                ))}
              </select>
            </label>
            <label className="grid gap-2 text-sm font-medium">
              Harga dasar (Rp)
              <Input
                name="base_price"
                type="number"
                min={0}
                step={100}
                required
                defaultValue={editingProduct?.base_price ?? ""}
              />
            </label>
            <label className="grid gap-2 text-sm font-medium">
              Material
              <Input name="material" maxLength={100} defaultValue={editingProduct?.material ?? ""} />
            </label>
            <label className="grid gap-2 text-sm font-medium md:col-span-2">
              Deskripsi
              <textarea
                name="description"
                defaultValue={editingProduct?.description ?? ""}
                className="min-h-28 rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-1 focus-visible:ring-ring"
              />
            </label>
            <label className="flex items-center gap-2 text-sm font-medium">
              <input
                name="is_active"
                type="checkbox"
                defaultChecked={editingProduct?.is_active ?? true}
                className="size-4 accent-brand-navy"
              />
              Tampilkan di katalog dan beranda
            </label>
            <div className="flex gap-2 md:justify-end">
              <Button type="submit">{editingProduct ? "Simpan perubahan" : "Tambah produk"}</Button>
              <Button asChild type="button" variant="outline">
                <Link href="/admin/products">Batal</Link>
              </Button>
            </div>
          </form>

          {editingProduct && (
            <ProductImagesManager
              images={productImages}
              productId={editingProduct.id}
              productName={editingProduct.name}
              saveSizeChart={saveSizeChart}
              sizeChartImage={editingProduct.size_chart_image}
            />
          )}
          </div>
        </AdminModal>
      )}

      <AdminDataTable
        basePath="/admin/products"
        columns={[
          { label: "Produk", sortKey: "name" },
          { label: "Slug", sortKey: "slug" },
          { label: "Harga", sortKey: "base_price" },
          { label: "Status" },
          { label: "Aksi" },
        ]}
        direction={direction}
        page={page}
        pageSize={ADMIN_PAGE_SIZE}
        query={query}
        rows={rows}
        sort={sort}
        total={productsResult.count ?? 0}
      />
      <div className="flex flex-wrap gap-2">
        <Button asChild variant="secondary"><Link href="/admin/variants">Kelola varian</Link></Button>
      </div>
    </div>
  );
}
