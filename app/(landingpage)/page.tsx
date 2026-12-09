import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Hero } from "@/components/home/hero";
import { ProductCard } from "@/components/catalog/product-card";
import { CtaButton } from "@/components/ui/cta-button";
import { SocialIcon } from "@/components/ui/social-icon";
import { getActiveCategories, getLandingProducts, getStoreSettings } from "@/lib/services/catalog.service";
import { getStoreDisplayName } from "@/lib/site-config";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getStoreSettings();
  const storeName = getStoreDisplayName(settings?.store_name);
  return {
    title: { absolute: `${storeName} | Belanja koleksi terbaru` },
    description:
      settings?.tagline ||
      `Lihat koleksi terbaru ${storeName}. Jelajahi pilihan produk kami dan temukan favorit Anda.`,
    alternates: { canonical: "/" },
  };
}

export default async function HomePage() {
  const [products, categories, settings] = await Promise.all([
    getLandingProducts(),
    getActiveCategories(),
    getStoreSettings(),
  ]);
  const wholesaleNumber = settings?.whatsapp_number?.replace(/\D/g, "");
  const storeName = getStoreDisplayName(settings?.store_name);
  const wholesaleText = settings?.whatsapp_wholesale_text || "Halo, saya ingin bertanya tentang pemesanan grosir.";
  const wholesaleHref =
    wholesaleNumber
      ? `https://wa.me/${wholesaleNumber}?text=${encodeURIComponent(wholesaleText)}`
      : null;

  return (
    <>
      <Hero />

      <section aria-labelledby="koleksi-kategori" className="container py-16 md:pb-4 md:pt-24">
        <header className="max-w-xl border-b border-border/60 pb-7">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-brand-sage">Jelajahi pilihan</p>
          <h2 id="koleksi-kategori" className="mt-3 font-heading text-4xl font-semibold text-brand-navy md:text-5xl">
            Koleksi kategori
          </h2>
        </header>
        {categories.length ? (
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {categories.map((category) => (
              <li key={category.id}>
                <Link
                  href={`/katalog?kategori=${encodeURIComponent(category.slug)}`}
                  className="group block h-full rounded-2xl border border-border/70 bg-card px-6 py-6 transition-all duration-300 hover:-translate-y-0.5 hover:border-brand-sage motion-reduce:transition-none motion-reduce:transform-none"
                >
                  <h3 className="font-heading text-xl font-semibold text-brand-navy">{category.name}</h3>
                  {category.description && (
                    <p className="mt-2 text-sm leading-6 text-brand-slate">{category.description}</p>
                  )}
                  <span className="mt-4 inline-block text-sm font-semibold text-brand-plum underline-offset-4 group-hover:underline">
                    Lihat koleksi
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-8 rounded-2xl bg-brand-cream px-6 py-8 text-center text-brand-slate">
            Kategori akan segera hadir.
          </p>
        )}
      </section>

      <section aria-labelledby="produk-unggulan" className="container py-16 md:py-20">
        <header className="flex flex-col gap-5 border-b border-border/60 pb-8 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-xl">
            <p className="flex items-center gap-3 text-sm font-semibold uppercase tracking-[0.18em] text-brand-sage">
              <span aria-hidden className="h-px w-8 bg-brand-gold" />
              {storeName}
            </p>
            <h2
              id="produk-unggulan"
              className="mt-3 font-heading text-4xl font-semibold text-brand-navy md:text-5xl"
            >
              Produk pilihan
            </h2>
            <p className="mt-3 text-brand-slate">
              Pilihan terbaru dari {storeName}. Temukan yang paling Anda suka.
            </p>
          </div>
          <Link
            href="/katalog"
            className="group inline-flex min-h-11 items-center gap-2 self-start rounded-full border border-brand-navy/20 px-5 text-sm font-semibold text-brand-navy transition-colors hover:border-brand-navy hover:bg-brand-navy hover:text-white sm:self-auto"
          >
            Lihat semua
            <span className="sr-only"> produk {storeName}</span>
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

      {wholesaleHref && (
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
              Temukan favorit Anda di {storeName}
            </h2>
            <p className="mx-auto mt-3 max-w-md text-brand-slate">
              Hubungi kami melalui WhatsApp untuk informasi pemesanan grosir dan partai besar.
            </p>
            <div className="mt-8 flex justify-center">
              <CtaButton href={wholesaleHref} variant="sage">
                <SocialIcon name="whatsapp" className="size-4" />
                Tanya Grosir via WhatsApp
              </CtaButton>
            </div>
          </div>
        </section>
      )}
    </>
  );
}