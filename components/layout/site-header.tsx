import Image from "next/image";
import Link from "next/link";
import { Search } from "lucide-react";
import { MobileNav } from "@/components/layout/mobile-nav";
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
                : "rounded-full object-cover ring-1 ring-brand-gold/60"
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
                  className="relative block py-2 transition-colors after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:origin-left after:scale-x-0 after:rounded-full after:bg-brand-gold after:transition-transform after:duration-300 hover:text-brand-navy hover:after:scale-x-100 focus-visible:after:scale-x-100"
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
            className="grid size-11 place-items-center rounded-full transition-colors hover:bg-brand-cloud-blue/60 hover:text-brand-navy"
          >
            <Search className="size-5" />
          </Link>

          <MobileNav items={siteConfig.nav} />
        </div>
      </div>
    </header>
  );
}