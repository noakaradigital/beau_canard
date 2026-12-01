import { ProductCard } from "@/components/catalog/product-card";
import { getActiveCategories, getCatalogProducts } from "@/lib/services/catalog.service";
import Link from "next/link";

export const instant = false;

type ShopPageProps = {
  searchParams: Promise<{ category?: string; q?: string }>;
};

export default async function ShopPage({ searchParams }: ShopPageProps) {
  const params = await searchParams;
  const [categories, products] = await Promise.all([
    getActiveCategories(),
    getCatalogProducts(params.category, params.q),
  ]);

  return (
    <section className="container py-12 md:py-16">
      <h1 className="text-5xl font-semibold text-brand-navy md:text-7xl">Shop</h1>
      <form action="/shop" className="mt-8 flex flex-col gap-3 sm:flex-row">
        {params.category && <input type="hidden" name="category" value={params.category} />}
        <input
          name="q"
          defaultValue={params.q}
          placeholder="Cari produk"
          className="h-11 min-w-0 flex-1 rounded-full border border-border bg-card px-5 outline-none focus:ring-2 focus:ring-brand-soft-blue"
        />
        <button className="h-11 rounded-full bg-brand-navy px-6 text-sm font-semibold text-white">
          Cari
        </button>
      </form>

      <nav className="mt-6 flex gap-2 overflow-x-auto pb-2" aria-label="Kategori produk">
        <Link
          href="/shop"
          className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold ${!params.category ? "bg-brand-sage text-white" : "bg-muted"}`}
        >
          Semua
        </Link>
        {categories.map((category) => (
          <Link
            key={category.id}
            href={`/shop?category=${encodeURIComponent(category.slug)}${params.q ? `&q=${encodeURIComponent(params.q)}` : ""}`}
            className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold ${params.category === category.slug ? "bg-brand-sage text-white" : "bg-muted"}`}
          >
            {category.name}
          </Link>
        ))}
      </nav>

      {products.length ? (
        <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      ) : (
        <div className="mt-10 rounded-lg bg-brand-cream px-6 py-16 text-center">
          <p className="font-heading text-2xl font-semibold text-brand-navy">Produk tidak ditemukan</p>
          <p className="mt-2 text-sm text-brand-slate">Coba kata kunci atau kategori lain.</p>
        </div>
      )}
    </section>
  );
}
