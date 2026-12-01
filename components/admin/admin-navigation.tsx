"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { useState } from "react";
import { LogoutButton } from "@/components/logout-button";

const adminLinks = [
  ["Dashboard", "/admin"],
  ["Kategori", "/admin/categories"],
  ["Produk", "/admin/products"],
  ["Varian", "/admin/variants"],
  ["Minat", "/admin/inquiries"],
] as const;

export function AdminNavigation() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);

  return (
    <nav
      aria-label="Navigasi admin"
      className="mb-6 rounded-xl bg-brand-navy p-3 text-sm text-white shadow-sm sm:mb-8 sm:p-2"
    >
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls="admin-navigation-links"
        aria-label={isOpen ? "Tutup navigasi admin" : "Buka navigasi admin"}
        className="flex h-10 w-full items-center justify-between rounded-md px-2 text-white hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 sm:hidden"
        onClick={() => setIsOpen((open) => !open)}
      >
        <span className="font-semibold">Menu admin</span>
        {isOpen ? <X aria-hidden="true" className="size-5" /> : <Menu aria-hidden="true" className="size-5" />}
      </button>
      <div
        id="admin-navigation-links"
        className={`${isOpen ? "grid" : "hidden"} mt-2 gap-1 border-t border-white/15 pt-3 sm:mt-0 sm:flex sm:items-center sm:gap-1 sm:border-0 sm:pt-0`}
      >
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
                    ? "bg-white text-brand-navy"
                    : "text-white/90 hover:bg-white/10 hover:text-white"
                }`}
                onClick={() => setIsOpen(false)}
              >
                {label}
              </Link>
            );
          })}
        </div>
        <div className="flex shrink-0 justify-end border-t border-white/15 pt-3 sm:border-0 sm:pt-0">
          <LogoutButton />
        </div>
      </div>
    </nav>
  );
}
