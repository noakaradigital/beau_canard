import Image from "next/image";
import Link from "next/link";
import { Menu, Search, X } from "lucide-react";
import { getStoreDisplayName, siteConfig } from "@/lib/site-config";
import type { StoreSettings } from "@/types/database";

export function SiteHeader({ settings }: { settings: StoreSettings | null }) {
  const storeName = getStoreDisplayName(settings?.store_name);

  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/85 backdrop-blur-md">
      <div className="container flex h-16 items-center justify-between gap-4 md:h-20">
        <Link
          href="/"
          className="group/logo flex shrink-0 items-center gap-2.5"
          aria-label={`${storeName} — beranda`}
        >
          <Image
            src={settings?.logo_url || "/images/logo.jpeg"}
            alt={settings?.logo_url ? `${storeName} logo` : ""}
            width={40}
            height={40}
            priority
            unoptimized={Boolean(settings?.logo_url)}
            className={`size-9 object-contain transition-transform duration-300 group-hover/logo:scale-105 motion-reduce:transform-none md:size-10 ${
              settings?.logo_url
                ? "rounded-md"
                : "rounded-full object-cover ring-1 ring-brand-gold/40"
            }`}
          />
          <span className="font-heading text-xl font-semibold uppercase tracking-tight text-brand-navy sm:text-2xl">
            {storeName}
          </span>
        </Link>

        <nav aria-label="Menu utama" className="hidden md:block">
          <ul className="flex items-center gap-6 font-body text-sm font-semibold text-brand-navy lg:gap-10">
            {siteConfig.nav.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="relative block py-2 transition-colors after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:origin-left after:scale-x-0 after:rounded-full after:bg-brand-gold after:transition-transform after:duration-300 hover:text-brand-plum hover:after:scale-x-100 focus-visible:after:scale-x-100"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-1 text-brand-navy">
          <Link
            href="/katalog"
            aria-label="Cari produk"
            className="grid size-11 place-items-center rounded-full transition-colors hover:bg-muted hover:text-brand-plum"
          >
            <Search className="size-5" />
          </Link>

          <details className="group relative md:hidden">
            <summary
              aria-label="Buka menu"
              className="grid size-11 cursor-pointer list-none place-items-center rounded-full transition-colors hover:bg-muted group-open:bg-muted [&::-webkit-details-marker]:hidden"
            >
              <Menu className="size-5 group-open:hidden" />
              <X className="hidden size-5 group-open:block" />
            </summary>
            <nav
              aria-label="Menu mobile"
              className="absolute right-0 top-14 w-64 max-w-[calc(100vw-2rem)] rounded-2xl border border-border bg-card p-2 shadow-soft"
            >
              <ul className="divide-y divide-border/50">
                {siteConfig.nav.map((item) => (
                  <li key={item.href} className="py-0.5">
                    <Link
                      href={item.href}
                      className="block rounded-xl px-4 py-3 font-body text-sm font-semibold transition-colors hover:bg-muted hover:text-brand-plum"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </details>
        </div>
      </div>
    </header>
  );
}