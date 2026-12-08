import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Hero } from "@/components/home/hero";
import { ProductCard } from "@/components/catalog/product-card";
import { CtaButton } from "@/components/ui/cta-button";
import { getLandingProducts } from "@/lib/services/catalog.service";

export const instant = false;

export const metadata: Metadata = {
  title: { absolute: "Beau Canard | Belanja Koleksi Terbaru" },
  description:
    "Lihat koleksi terbaru Beau Canard. Jelajahi pilihan produk kami dan temukan favorit Anda di toko online Beau Canard.",
  alternates: { canonical: "/" },
};

export default async function HomePage() {
  const products = await getLandingProducts();

  return (
    <>
      <Hero />

      <section aria-labelledby="koleksi-terbaru" className="container py-16 md:py-24">
        <header className="flex flex-col gap-5 border-b border-border/60 pb-8 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-xl">
            <p className="flex items-center gap-3 text-sm font-semibold uppercase tracking-[0.18em] text-brand-sage">
              <span aria-hidden className="h-px w-8 bg-brand-gold" />
              Beau Canard
            </p>
            <h2
              id="koleksi-terbaru"
              className="mt-3 font-heading text-4xl font-semibold text-brand-navy md:text-5xl"
            >
              Koleksi terbaru
            </h2>
            <p className="mt-3 text-brand-slate">
              Pilihan terbaru dari Beau Canard. Temukan yang paling Anda suka.
            </p>
          </div>
          <Link
            href="/shop"
            className="group inline-flex min-h-11 items-center gap-2 self-start rounded-full border border-brand-navy/20 px-5 text-sm font-semibold text-brand-navy transition-colors hover:border-brand-navy hover:bg-brand-navy hover:text-white sm:self-auto"
          >
            Lihat semua<span className="sr-only"> produk Beau Canard</span>
            <ArrowRight
              aria-hidden
              className="size-4 transition-transform group-hover:translate-x-1"
            />
          </Link>
        </header>

        {products.length ? (
          <ul className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 md:gap-x-6 lg:grid-cols-4">
            {products.map((product) => (
              <li key={product.id} className="min-w-0">
                <ProductCard product={product} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-10 rounded-2xl bg-brand-cream px-6 py-16 text-center font-slogan text-xl italic text-brand-slate">
            Koleksi baru akan segera hadir.
          </p>
        )}
      </section>

      {products.length > 0 && (
        <section aria-labelledby="ajakan-belanja" className="container">
          <div className="relative isolate overflow-hidden rounded-3xl bg-brand-cream px-6 py-14 text-center md:py-20">
            <div
              aria-hidden
              className="absolute -left-16 -top-16 -z-10 size-48 rounded-full bg-brand-soft-plum"
            />
            <div
              aria-hidden
              className="absolute -bottom-24 -right-16 -z-10 size-64 rounded-full border border-brand-gold/60"
            />
            <h2
              id="ajakan-belanja"
              className="text-balance font-heading text-3xl font-semibold text-brand-navy md:text-4xl"
            >
              Temukan favorit Anda di Beau Canard
            </h2>
            <p className="mx-auto mt-3 max-w-md text-brand-slate">
              Masih ingin melihat pilihan lain? Jelajahi toko kami.
            </p>
            <div className="mt-8 flex justify-center">
              <CtaButton href="/shop" variant="sage">
                Shop Our Collection
              </CtaButton>
            </div>
          </div>
        </section>
      )}
    </>
  );
}