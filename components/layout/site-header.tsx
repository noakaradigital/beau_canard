import Image from "next/image";
import Link from "next/link";
import { Menu, Search } from "lucide-react";
import { siteConfig } from "@/lib/site-config";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/90 backdrop-blur">
      <div className="container flex h-16 items-center justify-between">
        <Link href="/" className="flex items-center gap-2" aria-label="Beau Canard — beranda">
          <Image src="/images/logo-icon.png" alt="" width={36} height={36} priority />
          <span className="font-heading text-2xl font-semibold uppercase tracking-tight text-brand-navy">
            Beau Canard
          </span>
        </Link>

        <nav aria-label="Menu utama" className="hidden md:block">
          <ul className="flex items-center gap-8 font-body text-sm font-semibold">
            {siteConfig.nav.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="transition-colors hover:text-brand-plum">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-1">
          <Link
            href="/shop"
            aria-label="Cari produk"
            className="grid size-11 place-items-center rounded-full hover:bg-muted"
          >
            <Search className="size-5" />
          </Link>

          <details className="group relative md:hidden">
            <summary
              aria-label="Buka menu"
              className="grid size-11 cursor-pointer list-none place-items-center rounded-full hover:bg-muted [&::-webkit-details-marker]:hidden"
            >
              <Menu className="size-5" />
            </summary>
            <nav
              aria-label="Menu mobile"
              className="absolute right-0 top-12 w-56 rounded-lg border border-border bg-card p-2 shadow-soft"
            >
              <ul>
                {siteConfig.nav.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="block rounded-md px-4 py-3 font-body text-sm font-semibold hover:bg-muted"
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