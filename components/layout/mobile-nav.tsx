"use client";

import Link from "next/link";
import { Menu, X } from "lucide-react";
import { useState } from "react";

type NavItem = { label: string; href: string };

export function MobileNav({ items }: { items: readonly NavItem[] }) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="relative md:hidden">
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls="mobile-site-nav"
        aria-label={isOpen ? "Tutup menu" : "Buka menu"}
        className={`grid size-11 place-items-center rounded-full transition-colors hover:bg-muted ${isOpen ? "bg-muted" : ""}`}
        onClick={() => setIsOpen((open) => !open)}
      >
        {isOpen ? <X aria-hidden="true" className="size-5" /> : <Menu aria-hidden="true" className="size-5" />}
      </button>
      {isOpen && (
        <nav
          id="mobile-site-nav"
          aria-label="Menu mobile"
          className="absolute right-0 top-14 w-64 max-w-[calc(100vw-2rem)] rounded-2xl border border-border bg-card p-2 shadow-soft"
        >
          <ul className="divide-y divide-border/50">
            {items.map((item) => (
              <li key={item.href} className="py-0.5">
                <Link
                  href={item.href}
                  className="block rounded-xl px-4 py-3 font-body text-sm font-semibold transition-colors hover:bg-muted hover:text-brand-plum"
                  onClick={() => setIsOpen(false)}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </div>
  );
}
