import Link from "next/link";
import { siteConfig } from "@/lib/site-config";

export function SiteFooter() {
  return (
    <footer className="relative isolate mt-24 overflow-hidden bg-brand-navy text-white">
      {/* Garis aksen dan lingkaran, senada dengan hero */}
      <div aria-hidden className="h-1 bg-brand-gold" />
      <div
        aria-hidden
        className="pointer-events-none absolute -right-24 -top-32 -z-10 size-80 rounded-full border border-brand-gold/25"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -right-12 -top-20 -z-10 size-56 rounded-full bg-white/5"
      />

      <div className="container flex flex-col gap-10 py-14 md:flex-row md:items-end md:justify-between md:py-20">
        <div>
          <p className="font-heading text-4xl font-semibold uppercase tracking-tight md:text-5xl">
            {siteConfig.name}
          </p>
          <p className="mt-2 font-slogan text-lg italic text-brand-pastel-gold md:text-xl">
            {siteConfig.tagline}
          </p>
        </div>

        <nav
          aria-label="Footer"
          className="border-t border-white/10 pt-6 md:border-0 md:pt-0"
        >
          <ul className="grid grid-cols-2 gap-x-8 gap-y-1 font-body text-sm sm:flex sm:flex-wrap">
            {siteConfig.nav.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="inline-block py-2 text-white/80 underline-offset-8 transition-colors hover:text-brand-gold hover:underline"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      <div className="border-t border-white/10">
        <div className="container py-5 text-center font-body text-xs text-white/60 md:text-left">
          © 2026 {siteConfig.name}. All rights reserved.
        </div>
      </div>
    </footer>
  );
}