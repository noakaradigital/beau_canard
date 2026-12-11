"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { useState } from "react";
import { LogoutButton } from "@/components/logout-button";
import { getStoreDisplayName } from "@/lib/site-config";
import type { StoreSettings } from "@/types/database";

const adminLinks = [
  ["Dashboard", "/admin"],
  ["Kategori", "/admin/categories"],
  ["Produk", "/admin/products"],
  ["Barang Masuk", "/admin/transaksi/inbound"],
  ["Barang Keluar", "/admin/transaksi/outbound"],
  ["Laporan stok", "/admin/laporan"],
  ["Pengaturan Toko", "/admin/settings"],
  ["Minat", "/admin/inquiries"],
] as const;

export function AdminNavigation({
  settings,
}: {
  settings: Pick<StoreSettings, "store_name" | "logo_url"> | null;
}) {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const storeName = getStoreDisplayName(settings?.store_name);

  return (
    <nav
      aria-label="Navigasi admin"
      className="mb-6 rounded-2xl border border-brand-soft-blue/70 bg-brand-cloud-blue p-3 text-sm text-brand-navy shadow-sm sm:mb-8 sm:p-2"
    >
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls="admin-navigation-links"
        aria-label={isOpen ? "Tutup navigasi admin" : "Buka navigasi admin"}
        className="flex h-10 w-full items-center justify-between rounded-full px-3 text-brand-navy hover:bg-white/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:hidden"
        onClick={() => setIsOpen((open) => !open)}
      >
        <span className="font-semibold">Menu admin</span>
        {isOpen ? <X aria-hidden="true" className="size-5" /> : <Menu aria-hidden="true" className="size-5" />}
      </button>
      <div
        id="admin-navigation-links"
        className={`${isOpen ? "grid" : "hidden"} mt-2 gap-1 border-t border-brand-navy/10 pt-3 sm:mt-0 sm:flex sm:items-center sm:gap-1 sm:border-0 sm:pt-0`}
      >
        <Link
          href="/admin"
          className="flex min-w-0 items-center gap-2 rounded-full px-2 py-2 font-semibold text-brand-navy sm:mr-2"
          onClick={() => setIsOpen(false)}
        >
          {settings?.logo_url && (
            <Image
              src={settings.logo_url}
              alt=""
              width={32}
              height={32}
              unoptimized
              className="size-8 shrink-0 rounded object-contain"
            />
          )}
          <span className="max-w-40 truncate">{storeName}</span>
        </Link>
        <div className="flex min-w-0 flex-col gap-1 sm:flex-1 sm:flex-row sm:flex-wrap sm:items-center">
          {adminLinks.map(([label, href]) => {
            const active =
              href === "/admin" ? pathname === href : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={`shrink-0 rounded-md px-3 py-2 transition-colors sm:px-4 ${
                  active
                    ? "bg-primary text-primary-foreground"
                    : "text-brand-navy/85 hover:bg-white/75 hover:text-brand-navy"
                }`}
                onClick={() => setIsOpen(false)}
              >
                {label}
              </Link>
            );
          })}
        </div>
        <div className="flex shrink-0 justify-end border-t border-brand-navy/10 pt-3 sm:border-0 sm:pt-0">
          <LogoutButton />
        </div>
      </div>
    </nav>
  );
}
