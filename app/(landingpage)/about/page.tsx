import Link from "next/link";
import { CtaButton } from "@/components/ui/cta-button";
import { getStoreSettings } from "@/lib/services/catalog.service";
import { getStoreDisplayName, siteConfig } from "@/lib/site-config";

export default async function AboutPage() {
  const settings = await getStoreSettings();
  const storeName = getStoreDisplayName(settings?.store_name);
  const tagline = settings?.tagline || siteConfig.tagline;
  return (
    <div className="container py-12 md:py-16">
      <section className="relative overflow-hidden rounded-3xl bg-brand-cream/55 px-7 py-12 text-brand-navy md:px-16 md:py-16">
        <div aria-hidden className="absolute -right-20 -top-24 size-72 rounded-full border-[18px] border-brand-soft-plum/45 md:size-96" />
        <div className="relative max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-brand-slate">Tentang kami</p>
          <h1 className="mt-3 text-4xl font-semibold md:text-6xl">{storeName}</h1>
          <p className="mt-4 font-slogan text-2xl italic text-brand-slate md:text-3xl">
            {settings?.hero_subtitle || settings?.tagline || siteConfig.slogan}
          </p>
        </div>
      </section>

      <section className="mx-auto grid max-w-5xl gap-8 py-12 md:grid-cols-[.8fr_1.2fr] md:gap-10 md:py-16">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-brand-slate">Cerita {storeName}</p>
          <h2 className="mt-3 text-3xl font-semibold text-brand-navy md:text-4xl">
            Nyaman untuk keseharian
          </h2>
        </div>
        <div className="space-y-5 leading-7 text-brand-slate">
          <p>
            {storeName} menghadirkan katalog pakaian dan homewear yang dirancang
            untuk menemani momen sehari-hari. Kami percaya pilihan yang terasa
            nyaman dapat membantu hari berjalan lebih ringan.
          </p>
          <p>
            Jelajahi koleksi berdasarkan kategori, lihat detail material dan
            ukuran, lalu pilih warna serta ukuran yang tersedia pada setiap
            produk.
          </p>
          <p className="font-slogan text-xl italic text-brand-slate">
            {tagline}.
          </p>
          <div className="pt-2">
            <CtaButton href="/katalog" variant="primary">Jelajahi koleksi</CtaButton>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-card px-6 py-9 text-center md:px-10 md:py-10">
        <h2 className="text-3xl font-semibold text-brand-navy">Temukan koleksi favoritmu</h2>
        <p className="mx-auto mt-3 max-w-xl text-brand-slate">
          Lihat pilihan produk terbaru dan informasi yang tersedia di setiap halaman produk.
        </p>
        <Link href="/katalog" className="mt-6 inline-block font-semibold text-brand-navy underline underline-offset-4">
          Buka katalog
        </Link>
      </section>
    </div>
  );
}
