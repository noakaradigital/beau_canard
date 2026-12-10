import type { Metadata } from "next";
import { LoginForm } from "@/components/login-form";
import Image from "next/image";
import { getStoreDisplayName } from "@/lib/site-config";
import { getStoreSettings } from "@/lib/services/catalog.service";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getStoreSettings();
  const storeName = getStoreDisplayName(settings?.store_name);
  return {
    title: `Masuk | ${storeName}`,
    description: `Masuk ke panel ${storeName}.`,
  };
}

export default async function Page() {
  const settings = await getStoreSettings();
  const storeName = getStoreDisplayName(settings?.store_name);
  return (
    <div className="flex min-h-svh w-full items-center justify-center p-6 md:p-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex items-center justify-center gap-3">
          {settings?.logo_url && (
            <Image
              src={settings.logo_url}
              alt=""
              width={48}
              height={48}
              unoptimized
              className="size-12 rounded-md object-contain"
            />
          )}
          <span className="font-heading text-xl font-semibold uppercase tracking-tight text-brand-navy">
            {storeName}
          </span>
        </div>
        <LoginForm />
      </div>
    </div>
  );
}
