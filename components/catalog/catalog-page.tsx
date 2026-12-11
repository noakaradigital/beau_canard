import Link from "next/link";
import { ProductCard } from "@/components/catalog/product-card";
import { CatalogFilters } from "@/components/catalog/catalog-filters";
import { getActiveCategories, getCatalogProducts, getStoreSettings } from "@/lib/services/catalog.service";
import { getStoreDisplayName } from "@/lib/site-config";

type SearchParams = Record<string, string | string[] | undefined>;

function firstValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function parsePrice(value: string | undefined) {
  if (!value) return undefined;
  const price = Number(value);
  return Number.isSafeInteger(price) && price >= 0 ? price : undefined;
}

export async function CatalogPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const category = firstValue(params.kategori) ?? firstValue(params.category);
  const search = firstValue(params.q);
  const stock = firstValue(params.stok);
  const requestedSort = firstValue(params.sort);
  let minPrice = parsePrice(firstValue(params.min_price));
  let maxPrice = parsePrice(firstValue(params.max_price));
  if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
    minPrice = undefined;
    maxPrice = undefined;
  }
  const sort =
    requestedSort === "price-asc" ||
    requestedSort === "price-desc" ||
    requestedSort === "name"
      ? requestedSort
      : "latest";
  const stockFilter = stock === "ready" || stock === "preorder" ? stock : undefined;
  const [categories, products, settings] = await Promise.all([
    getActiveCategories(),
    getCatalogProducts(category, search, stockFilter, minPrice, maxPrice, sort),
    getStoreSettings(),
  ]);
  const storeName = getStoreDisplayName(settings?.store_name);
  const query = new URLSearchParams();
  if (search) query.set("q", search);
  if (stockFilter) query.set("stok", stockFilter);
  if (minPrice !== undefined) query.set("min_price", String(minPrice));
  if (maxPrice !== undefined) query.set("max_price", String(maxPrice));
  if (sort !== "latest") query.set("sort", sort);
  const currentFilters = query.toString();
  const variantCount = products.reduce(
    (count, product) =>
      count +
      (product.variants?.filter((variant) => {
        if (!variant.is_active) return false;
        if (stockFilter === "ready") return variant.stock_status === "ready";
        if (stockFilter === "preorder") {
          return variant.stock_status === "preorder" || variant.stock_status === "pre_order";
        }
        return true;
      }).length ?? 0),
    0,
  );

  return (
    <section className="container py-12 md:py-16">
      <header className="flex flex-col gap-5 border-b border-border/60 pb-7 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-brand-slate">Katalog {storeName}</p>
          <h1 className="mt-2 text-4xl font-semibold text-brand-navy md:text-6xl">Temukan produk pilihanmu</h1>
          <p className="mt-3 text-brand-slate">Telusuri koleksi berdasarkan kategori, stok, dan rentang harga.</p>
        </div>
        <p className="shrink-0 rounded-full bg-brand-cloud-blue/65 px-4 py-3 text-sm font-semibold text-brand-navy">
          {products.length.toLocaleString("id-ID")} produk · {variantCount.toLocaleString("id-ID")} varian
        </p>
      </header>

      <nav className="mt-8 flex gap-2 overflow-x-auto pb-2" aria-label="Kategori produk">
        <Link
          href={`/katalog${currentFilters ? `?${currentFilters}` : ""}`}
          className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold ${!category ? "bg-primary text-primary-foreground" : "border border-border bg-card text-brand-navy hover:bg-muted"}`}
        >
          Semua kategori
        </Link>
        {categories.map((item) => {
          const categoryParams = new URLSearchParams(currentFilters);
          categoryParams.set("kategori", item.slug);
          return (
            <Link
              key={item.id}
              href={`/katalog?${categoryParams.toString()}`}
              className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold ${category === item.slug ? "bg-primary text-primary-foreground" : "border border-border bg-card text-brand-navy hover:bg-muted"}`}
            >
              {item.name}
            </Link>
          );
        })}
      </nav>

      <CatalogFilters
        category={category}
        search={search}
        stock={stockFilter}
        minPrice={minPrice}
        maxPrice={maxPrice}
        sort={sort}
        resultCount={products.length}
      />

      {products.length ? (
        <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      ) : (
        <div className="mt-8 rounded-2xl border border-border bg-card px-6 py-16 text-center">
          <p className="font-heading text-2xl font-semibold text-brand-navy">Produk tidak ditemukan</p>
          <p className="mt-2 text-sm text-brand-slate">Coba kata kunci, kategori, atau status stok lain.</p>
        </div>
      )}
    </section>
  );
}
