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
    <footer className="border-t border-border bg-brand-cream/55 text-brand-navy">
      <div className="container flex flex-col gap-8 py-12 md:flex-row md:items-end md:justify-between md:gap-10 md:py-16">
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
          <p className="mt-2 font-slogan text-lg italic text-brand-slate md:text-xl">
            {settings?.tagline || siteConfig.tagline}
          </p>
          {settings?.address && (
            <p className="mt-4 max-w-md text-sm leading-6 text-brand-slate">{settings.address}</p>
          )}
        </div>

        <nav
          aria-label="Footer"
          className="border-t border-brand-navy/10 pt-6 md:border-0 md:pt-0"
        >
          <ul className="grid grid-cols-2 gap-x-8 gap-y-1 font-body text-sm sm:flex sm:flex-wrap">
            {siteConfig.nav.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="inline-block py-2 text-brand-navy/80 underline-offset-8 transition-colors hover:text-brand-navy hover:underline"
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
                    className="inline-flex items-center gap-2 py-2 text-brand-navy/80 transition-colors hover:text-brand-navy"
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

      <div className="border-t border-brand-navy/10">
        <div className="container py-5 text-center font-body text-xs text-brand-slate md:text-left">
          © 2026 {storeName}. All rights reserved.
        </div>
      </div>
    </footer>
  );
}