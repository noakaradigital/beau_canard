import Image from "next/image";
import { CtaButton } from "@/components/ui/cta-button";
import { getStoreDisplayName, siteConfig } from "@/lib/site-config";
import { getStoreSettings } from "@/lib/services/catalog.service";

export async function Hero() {
  const settings = await getStoreSettings();
  const storeName = getStoreDisplayName(settings?.store_name);

  return (
    <section className="relative isolate overflow-hidden border-b border-border/60">
      {/* Komposisi lingkaran dekoratif ala moodboard */}
      <div
        aria-hidden
        className="pointer-events-none absolute -right-32 -top-20 -z-10 size-80 sm:-right-24 sm:size-96 md:-right-28 md:top-1/2 md:size-[30rem] md:-translate-y-1/2 lg:right-[4%] lg:size-[34rem]"
      >
        {/* Cincin luar */}
        <div className="absolute inset-0 rounded-full border border-brand-gold/50" />
        {/* Lingkaran utama */}
        <div className="absolute inset-[9%] translate-x-[4%] translate-y-[3%] rounded-full bg-brand-soft-plum" />
        {settings?.hero_image_url && (
          <div className="absolute inset-[22%] overflow-hidden rounded-full">
            <Image
              src={settings.hero_image_url}
              alt=""
              fill
              priority
              sizes="(max-width: 768px) 30vw, 25rem"
              className="object-cover"
            />
          </div>
        )}
        {/* Cincin dalam */}
        <div className="absolute inset-[22%] rounded-full border border-white/70" />
        {/* Aksen kecil */}
        <div className="absolute bottom-[12%] left-[6%] size-[18%] rounded-full bg-brand-pastel-gold shadow-soft" />
        <div className="absolute left-[14%] top-[14%] size-3 rounded-full bg-brand-gold" />
      </div>

      <div className="container flex min-h-[32rem] flex-col justify-center py-20 sm:py-24 md:min-h-[38rem] lg:min-h-[42rem]">
        <div className="max-w-xl motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 motion-safe:duration-700 lg:max-w-2xl">
          <span aria-hidden className="mb-6 flex items-center gap-2">
            <span className="h-px w-14 bg-brand-gold" />
            <span className="size-1.5 rounded-full bg-brand-gold" />
          </span>

          <h1 className="font-heading text-[clamp(3.75rem,13vw,8rem)] font-semibold leading-[0.92] tracking-tight text-brand-navy">
            {settings?.hero_title || storeName}
          </h1>

          <p className="mt-6 max-w-md text-balance font-slogan text-2xl italic leading-snug text-brand-slate md:text-3xl lg:text-4xl">
            {settings?.hero_subtitle || settings?.tagline || siteConfig.slogan}
          </p>

          <div className="mt-10">
            <CtaButton href="/katalog" variant="sage">
              Shop Our Collection
            </CtaButton>
          </div>
        </div>
      </div>
    </section>
  );
}