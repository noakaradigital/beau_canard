import Image from "next/image";
import Link from "next/link";
import { getStoreDisplayName, siteConfig } from "@/lib/site-config";
import type { StoreSettings } from "@/types/database";
import { SocialIcon, type SocialIconName } from "@/components/ui/social-icon";

export function SiteFooter({ settings }: { settings: StoreSettings | null }) {
  const storeName = getStoreDisplayName(settings?.store_name);
  const whatsappNumber = settings?.whatsapp_number?.replace(/\D/g, "");
  const socialLinks: { label: string; href: string | null; icon: SocialIconName }[] = [
    { label: "WhatsApp", href: whatsappNumber ? `https://wa.me/${whatsappNumber}` : null, icon: "whatsapp" },
    { label: "Instagram", href: settings?.instagram_url ?? null, icon: "instagram" },
    { label: "Shopee", href: settings?.shopee_url ?? null, icon: "shopee" },
    { label: "TikTok", href: settings?.tiktok_url ?? null, icon: "tiktok" },
  ];
  const socials = socialLinks.filter(
    (social): social is { label: string; href: string; icon: SocialIconName } =>
      Boolean(social.href),
  );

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
          <div className="flex items-center gap-4">
            {settings?.logo_url && (
              <Image
                src={settings.logo_url}
                alt={`${storeName} logo`}
                width={180}
                height={64}
                unoptimized
                className="h-12 w-auto max-w-44 object-contain object-left"
              />
            )}
            <p className="font-heading text-4xl font-semibold uppercase tracking-tight md:text-5xl">
              {storeName}
            </p>
          </div>
          <p className="mt-2 font-slogan text-lg italic text-brand-pastel-gold md:text-xl">
            {settings?.tagline || siteConfig.tagline}
          </p>
          {settings?.address && (
            <p className="mt-4 max-w-md text-sm leading-6 text-white/75">{settings.address}</p>
          )}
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
          {socials.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 font-body text-sm">
              {socials.map((social) => (
                <li key={social.label}>
                  <a
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={social.label}
                    className="inline-flex items-center gap-2 py-2 text-white/80 transition-colors hover:text-brand-gold"
                  >
                    <SocialIcon name={social.icon} className="size-4" />
                    {social.label}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </nav>
      </div>

      <div className="border-t border-white/10">
        <div className="container py-5 text-center font-body text-xs text-white/60 md:text-left">
          © 2026 {storeName}. All rights reserved.
        </div>
      </div>
    </footer>
  );
}