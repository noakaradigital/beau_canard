import { CtaButton } from "@/components/ui/cta-button";
import { siteConfig } from "@/lib/site-config";

export function Hero() {
  return (
    <section className="relative overflow-hidden">
      {/* Lingkaran dekoratif ala moodboard */}
      <div
        aria-hidden
        className="absolute -right-24 top-24 size-80 rounded-full bg-brand-soft-plum md:size-[28rem]"
      />
      <div
        aria-hidden
        className="absolute -right-10 top-12 size-96 rounded-full border border-brand-gold/60 md:size-[32rem]"
      />

      <div className="container relative py-20 md:py-32">
        <h1 className="font-heading text-6xl font-semibold leading-none text-brand-navy md:text-8xl">
          Beau Canard
        </h1>
        <p className="mt-4 font-slogan text-2xl italic text-brand-slate md:text-4xl">
          {siteConfig.slogan}
        </p>
        <div className="mt-8">
          <CtaButton href="/shop" variant="sage">
            Shop Our Collection
          </CtaButton>
        </div>
      </div>
    </section>
  );
}