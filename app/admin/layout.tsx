import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AdminNavigation } from "@/components/admin/admin-navigation";
import { AdminToastProvider } from "@/components/admin/admin-toast-provider";
import { getStoreSettings } from "@/lib/services/catalog.service";
import { getStoreDisplayName } from "@/lib/site-config";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getStoreSettings();
  const storeName = getStoreDisplayName(settings?.store_name);
  return {
    title: {
      default: `${storeName} CMS`,
      template: `%s | ${storeName} CMS`,
    },
  };
}

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: claims, error: claimsError } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (claimsError || !userId) redirect("/auth/login?next=%2Fadmin");
  const settings = await getStoreSettings();

  return (
    <AdminToastProvider>
      <main className="mx-auto min-h-screen w-full max-w-7xl px-4 py-5 sm:px-6 sm:py-7 lg:px-8 lg:py-10">
        <AdminNavigation settings={settings} />
        {children}
      </main>
    </AdminToastProvider>
  );
}
