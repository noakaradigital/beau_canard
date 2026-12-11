import type { Metadata } from "next";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { getStoreSettings } from "@/lib/services/catalog.service";
import { getStoreDisplayName, siteConfig } from "@/lib/site-config";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getStoreSettings();
  const storeName = getStoreDisplayName(settings?.store_name);
  const tagline = settings?.tagline || siteConfig.tagline;
  return {
    title: {
      default: `${storeName} — ${siteConfig.slogan}`,
      template: `%s | ${storeName}`,
    },
    description: `${tagline}. Wearable & homewear by ${storeName}.`,
  };
}

export default async function LandingPageLayout({
  children,
  modal,
}: Readonly<{ children: React.ReactNode; modal: React.ReactNode }>) {
  const settings = await getStoreSettings();
  return (
    <div className="landing-site flex min-h-screen flex-col">
      <SiteHeader settings={settings} />
      <main className="landing-main flex-1">{children}</main>
      <SiteFooter settings={settings} />
      {modal}
    </div>
  );
}
