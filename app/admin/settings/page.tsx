import { StoreSettingsForm } from "@/components/admin/store-settings-form";
import { saveStoreSettingsAction } from "@/lib/admin/store-settings-actions";
import { createClient } from "@/lib/supabase/server";
import type { StoreSettings } from "@/types/database";

export const instant = false;

export default async function StoreSettingsPage() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("store_settings")
    .select("*")
    .eq("id", 1)
    .maybeSingle();
  if (error) throw error;

  return (
    <div className="space-y-7">
      <header>
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-brand-sage">CMS katalog</p>
        <h1 className="mt-1 text-3xl font-semibold text-brand-navy sm:text-4xl">Pengaturan Toko</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Atur identitas, kontak, dan informasi yang tampil di website.
        </p>
      </header>
      <StoreSettingsForm
        settings={(data as StoreSettings | null) ?? null}
        saveSettings={saveStoreSettingsAction}
      />
    </div>
  );
}
