import Link from "next/link";
import { CtaButton } from "@/components/ui/cta-button";
import { getStoreSettings } from "@/lib/services/catalog.service";
import { getStoreDisplayName, siteConfig } from "@/lib/site-config";

export default async function AboutPage() {
  const settings = await getStoreSettings();
  const storeName = getStoreDisplayName(settings?.store_name);
  const tagline = settings?.tagline || siteConfig.tagline;
  return (
    <div className="container py-12 md:py-20">
      <section className="relative overflow-hidden rounded-3xl bg-brand-navy px-7 py-14 text-white md:px-16 md:py-20">
        <div aria-hidden className="absolute -right-20 -top-24 size-72 rounded-full border border-brand-gold/50 md:size-96" />
        <div className="relative max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-brand-pastel-gold">Tentang kami</p>
          <h1 className="mt-4 text-5xl font-semibold md:text-7xl">{storeName}</h1>
          <p className="mt-5 font-slogan text-2xl italic text-brand-soft-blue md:text-3xl">
            {settings?.hero_subtitle || settings?.tagline || siteConfig.slogan}
          </p>
        </div>
      </section>

      <section className="mx-auto grid max-w-5xl gap-10 py-14 md:grid-cols-[.8fr_1.2fr] md:py-20">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-brand-sage">Cerita {storeName}</p>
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
          <p className="font-slogan text-xl italic text-brand-plum">
            {tagline}.
          </p>
          <div className="pt-2">
            <CtaButton href="/katalog" variant="sage">Jelajahi koleksi</CtaButton>
          </div>
        </div>
      </section>

      <section className="rounded-2xl bg-brand-cream px-6 py-10 text-center md:px-10">
        <h2 className="text-3xl font-semibold text-brand-navy">Temukan koleksi favoritmu</h2>
        <p className="mx-auto mt-3 max-w-xl text-brand-slate">
          Lihat pilihan produk terbaru dan informasi yang tersedia di setiap halaman produk.
        </p>
        <Link href="/katalog" className="mt-6 inline-block font-semibold text-brand-plum underline underline-offset-4">
          Buka katalog
        </Link>
      </section>
    </div>
  );
}
