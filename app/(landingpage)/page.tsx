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

      <section
        aria-labelledby="koleksi-kategori"
        className="landing-page-section landing-page-section-soft"
      >
        <div className="container">
        <header className="max-w-xl border-b border-border/70 pb-6">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-brand-slate">Jelajahi pilihan</p>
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
                  className="group block h-full rounded-2xl border border-border/70 bg-white px-6 py-6 transition-all duration-300 hover:-translate-y-0.5 hover:border-brand-cornflower-blue/70 hover:bg-brand-cloud-blue/20 motion-reduce:transition-none motion-reduce:transform-none"
                >
                  <h3 className="font-heading text-xl font-semibold text-brand-navy">{category.name}</h3>
                  {category.description && (
                    <p className="mt-2 text-sm leading-6 text-brand-slate">{category.description}</p>
                  )}
                  <span className="mt-4 inline-block text-sm font-semibold text-brand-navy underline-offset-4 group-hover:underline">
                    Lihat koleksi
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-8 rounded-2xl bg-white/80 px-6 py-8 text-center text-brand-slate">
            Kategori akan segera hadir.
          </p>
        )}
      </div>
      </section>

      <section
        aria-labelledby="produk-unggulan"
        className="landing-page-section landing-page-section-white"
      >
        <div className="container">
        <header className="flex flex-col gap-5 border-b border-border/70 pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-xl">
            <p className="flex items-center gap-3 text-sm font-semibold uppercase tracking-[0.18em] text-brand-slate">
              <span aria-hidden className="h-px w-8 bg-brand-cornflower-blue" />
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
            className="group inline-flex min-h-11 items-center gap-2 self-start rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 sm:self-auto"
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
          <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 md:gap-x-6 lg:grid-cols-4">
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
      </div>
      </section>

      {wholesaleHref && (
        <section aria-labelledby="ajakan-belanja" className="landing-page-section">
          <div className="container">
            <div className="flex flex-col gap-7 rounded-3xl border border-border bg-card px-6 py-9 shadow-sm sm:px-10 md:flex-row md:items-center md:justify-between md:px-12 md:py-10">
              <div className="max-w-2xl">
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-slate">
                  Layanan pelanggan
                </p>
                <h2
                  id="ajakan-belanja"
                  className="mt-2 text-balance font-heading text-3xl font-semibold text-brand-navy md:text-4xl"
                >
                  Temukan favorit Anda di {storeName}
                </h2>
                <p className="mt-3 max-w-xl leading-6 text-brand-slate">
                  Hubungi kami melalui WhatsApp untuk informasi pemesanan grosir dan partai besar.
                </p>
              </div>
              <CtaButton
                href={wholesaleHref}
                variant="whatsapp"
                className="min-h-12 shrink-0 justify-center px-6"
              >
                <SocialIcon name="whatsapp" className="size-5" />
                Tanya Grosir via WhatsApp
              </CtaButton>
            </div>
          </div>
        </section>
      )}
    </>
  );
}