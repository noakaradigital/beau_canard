import { Hero } from "@/components/home/hero";
import { ProductCard } from "@/components/catalog/product-card";
import { getLandingProducts } from "@/lib/services/catalog.service";
import Link from "next/link";

export const instant = false;

export default async function HomePage() {
  const products = await getLandingProducts();

  return (
    <>
      <Hero />
      <section className="container pb-16 md:pb-24">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-brand-sage">
              Beau Canard
            </p>
            <h2 className="mt-2 font-heading text-4xl font-semibold text-brand-navy md:text-5xl">
              Koleksi terbaru
            </h2>
          </div>
          <Link href="/shop" className="text-sm font-semibold text-brand-navy underline underline-offset-4">
            Lihat semua
          </Link>
        </div>
        {products.length ? (
          <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <p className="mt-8 rounded-lg bg-brand-cream px-6 py-10 text-center text-brand-slate">
            Koleksi baru akan segera hadir.
          </p>
        )}
      </section>
    </>
  );
}