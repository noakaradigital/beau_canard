import Image from "next/image";
import Link from "next/link";
import { AdminModal } from "@/components/admin/admin-modal";
import { AdminDataTable } from "@/components/admin/data-table";
import { DeleteActionButton } from "@/components/admin/delete-action-button";
import { ProductFormModal } from "@/components/admin/product-form-modal";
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
import { formatPrice } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type { ProductImage, ProductVariant } from "@/types/database";
import {
  deleteProductAction,
  saveProductAction,
  saveProductImagesAction,
} from "@/lib/admin/product-actions";

export const instant = false;

type ProductsPageProps = {
  searchParams: Promise<{
    direction?: string;
    create?: string;
    edit?: string;
    page?: string;
    category?: string;
    q?: string;
    sort?: string;
  }>;
};

const productSorts = ["name", "slug", "base_price", "is_active", "created_at"] as const;

export default async function ProductsPage({ searchParams }: ProductsPageProps) {
  const params = await searchParams;
  const query = sanitizeSearch(params.q);
  const page = parsePage(params.page);
  const sort = productSorts.includes(params.sort as (typeof productSorts)[number])
    ? params.sort!
    : "created_at";
  const direction = params.direction === "asc" ? "asc" : "desc";
  const supabase = await createClient();
  const editDataPromise = params.edit
    ? Promise.all([
        supabase.from("products").select("*").eq("id", params.edit).maybeSingle(),
        supabase
          .from("product_images")
          .select("*")
          .eq("product_id", params.edit)
          .order("sort_order"),
        supabase
          .from("product_variants")
          .select("*")
          .eq("product_id", params.edit)
          .order("color_name")
          .order("size"),
      ])
    : Promise.resolve(null);
  const [categoriesResult, suppliersResult, editData, settingsResult] = await Promise.all([
    supabase.from("categories").select("id,name,slug").order("name"),
    supabase.from("suppliers").select("id,name").order("name"),
    editDataPromise,
    supabase.from("store_settings").select("timezone").eq("id", 1).maybeSingle(),
  ]);
  if (categoriesResult.error) throw categoriesResult.error;
  const categories = categoriesResult.data ?? [];
  if (suppliersResult.error) throw suppliersResult.error;
  if (settingsResult.error) throw settingsResult.error;
  const timeZone = settingsResult.data?.timezone ?? DEFAULT_STORE_TIME_ZONE;
  let editingProduct = null;
  let productImages: ProductImage[] = [];
  let productVariants: ProductVariant[] = [];
  if (editData) {
    const [editingResult, imagesResult, variantsResult] = editData;
    if (editingResult.error) throw editingResult.error;
    if (imagesResult.error) throw imagesResult.error;
    if (variantsResult.error) throw variantsResult.error;
    editingProduct = editingResult.data;
    productImages = imagesResult.data ?? [];
    productVariants = variantsResult.data ?? [];
  }

  const categoryFilter =
    params.category &&
    (params.category === "__uncategorized__" ||
      categories.some((category) => category.slug === params.category))
      ? params.category
      : "";
  const { from, to } = getPageRange(page);
  let productsQuery = supabase
    .from("products")
    .select(
      "*, category:categories(name), images:product_images(image_url,thumbnail_url,is_primary,sort_order)",
      { count: "exact" },
    )
    .order(sort, { ascending: direction === "asc" })
    .range(from, to);
  if (query) {
    productsQuery = productsQuery.or(
      `name.ilike.%${query}%,slug.ilike.%${query}%`,
    );
  }
  if (categoryFilter === "__uncategorized__") {
    productsQuery = productsQuery.is("category_id", null);
  } else if (categoryFilter) {
    const categoryId = categories.find((category) => category.slug === categoryFilter)?.id;
    if (categoryId) productsQuery = productsQuery.eq("category_id", categoryId);
  }
  const productsResult = await productsQuery;
  if (productsResult.error) throw productsResult.error;

  const rows = (productsResult.data ?? []).map((product) => {
    const productImages: ProductImage[] = product.images ?? [];
    const primaryImage =
      productImages.find((image) => image.is_primary) ??
      [...productImages].sort((first, second) => first.sort_order - second.sort_order)[0];
    const thumbnailUrl = primaryImage?.thumbnail_url || primaryImage?.image_url;

    return (
      <TableRow key={product.id}>
        <TableCell>
          <div className="flex min-w-56 items-center gap-3">
            <div className="relative size-14 shrink-0 overflow-hidden rounded-lg border border-border bg-brand-cream">
              <Image
                src={thumbnailUrl || "/images/no-image.svg"}
                alt={thumbnailUrl ? `Foto ${product.name}` : "Belum ada foto"}
                fill
                sizes="56px"
                unoptimized={Boolean(thumbnailUrl)}
                className="object-cover"
              />
            </div>
            <div className="min-w-0">
              <p className="truncate font-semibold text-brand-navy">{product.name}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {product.category?.name ?? "Tanpa kategori"}
              </p>
            </div>
          </div>
        </TableCell>
        <TableCell className="font-mono text-xs">{product.slug}</TableCell>
        <TableCell className="whitespace-nowrap">{formatPrice(product.base_price)}</TableCell>
        <TableCell className="whitespace-nowrap">{formatAdminDate(product.created_at, timeZone)}</TableCell>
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
            <DeleteActionButton
              id={product.id}
              confirmMessage={`Hapus produk "${product.name}"?`}
              action={deleteProductAction}
            />
          </div>
        </TableCell>
      </TableRow>
    );
  });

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
          <ProductFormModal
            initialData={editingProduct}
            categories={categoriesResult.data ?? []}
            suppliers={suppliersResult.data ?? []}
            variants={productVariants}
            images={productImages}
            saveProduct={saveProductAction}
            saveProductImages={saveProductImagesAction}
          />
        </AdminModal>
      )}

      <AdminDataTable
        basePath="/admin/products"
        columns={[
          { label: "Produk", sortKey: "name" },
          { label: "Slug", sortKey: "slug" },
          { label: "Harga", sortKey: "base_price" },
          { label: "Ditambahkan", sortKey: "created_at" },
          { label: "Status", sortKey: "is_active" },
          { label: "Aksi" },
        ]}
        filterFields={[
          {
            name: "category",
            placeholder: "Semua kategori",
            searchPlaceholder: "Cari kategori...",
            ariaLabel: "Filter berdasarkan kategori",
            options: [
              { value: "", label: "Semua kategori" },
              { value: "__uncategorized__", label: "Tanpa kategori" },
              ...categories.map((category) => ({
                value: category.slug,
                label: category.name,
              })),
            ],
          },
        ]}
        filters={{ category: categoryFilter }}
        direction={direction}
        page={page}
        pageSize={ADMIN_PAGE_SIZE}
        query={query}
        rows={rows}
        sort={sort}
        total={productsResult.count ?? 0}
      />
    </div>
  );
}
