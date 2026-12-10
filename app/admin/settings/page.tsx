import Link from "next/link";
import { AdminModal } from "@/components/admin/admin-modal";
import { AuthUserManager } from "@/components/admin/auth-user-manager";
import { Button } from "@/components/ui/button";
import { StoreSettingsForm } from "@/components/admin/store-settings-form";
import { getAuthUserManagementData } from "@/lib/admin/auth-user-service";
import { saveStoreSettingsAction } from "@/lib/admin/store-settings-actions";
import { createClient } from "@/lib/supabase/server";
import { getStoreDisplayName } from "@/lib/site-config";
import type { StoreSettings } from "@/types/database";

export const instant = false;

export default async function StoreSettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string }>;
}) {
  const params = await searchParams;
  const supabase = await createClient();
  const [settingsResult, authUserData] = await Promise.all([
    supabase.from("store_settings").select("*").eq("id", 1).maybeSingle(),
    getAuthUserManagementData(),
  ]);
  if (settingsResult.error) throw settingsResult.error;
  const settings = (settingsResult.data as StoreSettings | null) ?? null;

  return (
    <div className="space-y-7">
      <header>
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-brand-sage">CMS katalog</p>
        <h1 className="mt-1 text-3xl font-semibold text-brand-navy sm:text-4xl">Pengaturan Toko</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Atur identitas, kontak, dan informasi yang tampil di website.
        </p>
      </header>
      <section className="flex flex-col gap-4 rounded-xl border border-brand-soft-blue/70 bg-card p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm text-brand-slate">Nama toko</p>
          <p className="mt-1 text-xl font-semibold text-brand-navy">{getStoreDisplayName(settings?.store_name)}</p>
          <p className="mt-2 text-sm text-muted-foreground">Pengaturan identitas, kontak, dan beranda toko.</p>
        </div>
        <Button asChild>
          <Link href="/admin/settings?edit=1">Edit pengaturan</Link>
        </Button>
      </section>
      <AuthUserManager initialData={authUserData} />
      {params.edit === "1" && (
        <AdminModal closeHref="/admin/settings" title="Edit pengaturan toko">
          <StoreSettingsForm settings={settings} saveSettings={saveStoreSettingsAction} />
        </AdminModal>
      )}
    </div>
  );
}
