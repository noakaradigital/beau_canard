"use client";

import imageCompression from "browser-image-compression";
import Image from "next/image";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAdminToast, useAdminToastAfterNavigation } from "@/components/admin/admin-toast-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LoadingIndicator } from "@/components/ui/loading-indicator";
import { createClient } from "@/lib/supabase/client";
import { PRODUCT_IMAGES_BUCKET } from "@/lib/supabase/storage";
import { DEFAULT_STORE_TIME_ZONE } from "@/lib/admin/transaction-date";
import type { StoreSettings } from "@/types/database";

type StoreSettingsSaveResult = {
  warning?: string;
  error?: string;
  logoUrl?: string | null;
  fieldErrors?: Record<string, string>;
};

type StoreSettingsFormProps = {
  settings: StoreSettings | null;
  saveSettings: (
    formData: FormData,
    uploadedLogoUrl: string | null,
    removeLogo: boolean,
  ) => Promise<StoreSettingsSaveResult>;
};

const logoFileTypes = new Set(["image/png", "image/webp", "image/jpeg"]);
const socialFields = [
  { name: "instagram_url", label: "Tautan Instagram" },
  { name: "shopee_url", label: "Tautan Shopee" },
  { name: "tiktok_url", label: "Tautan TikTok" },
] as const;

export function StoreSettingsForm({ settings, saveSettings }: StoreSettingsFormProps) {
  const router = useRouter();
  const showToast = useAdminToast();
  const showToastAfterNavigation = useAdminToastAfterNavigation();
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState(settings?.logo_url ?? null);
  const [removeLogo, setRemoveLogo] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!logoPreview?.startsWith("blob:")) return;
    return () => URL.revokeObjectURL(logoPreview);
  }, [logoPreview]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setBusy(true);
    setErrorMessage(null);
    setFieldErrors({});

    let uploadedLogoPath: string | null = null;
    let saveActionCalled = false;
    try {
      let uploadedLogoUrl: string | null = null;
      if (logoFile) {
        const compressed = await imageCompression(logoFile, {
          fileType: "image/webp",
          initialQuality: 0.9,
          maxSizeMB: 0.35,
          maxWidthOrHeight: 500,
          useWebWorker: true,
        });
        const file = new File([compressed], `logo_${Date.now()}.webp`, {
          type: "image/webp",
        });
        uploadedLogoPath = `store/${file.name}`;
        const supabase = createClient();
        const { error } = await supabase.storage
          .from(PRODUCT_IMAGES_BUCKET)
          .upload(uploadedLogoPath, file, {
            cacheControl: "3600",
            contentType: "image/webp",
            upsert: false,
          });
        if (error) {
          uploadedLogoPath = null;
          throw error;
        }
        uploadedLogoUrl = supabase.storage
          .from(PRODUCT_IMAGES_BUCKET)
          .getPublicUrl(uploadedLogoPath).data.publicUrl;
      }

      saveActionCalled = true;
      const result = await saveSettings(
        formData,
        uploadedLogoUrl,
        removeLogo,
      );
      if (result.error) {
        setFieldErrors(result.fieldErrors ?? {});
        setErrorMessage(result.error);
        showToast("error", result.error);
        return;
      }

      setLogoFile(null);
      setRemoveLogo(false);
      setLogoPreview(result.logoUrl ?? null);
      showToastAfterNavigation(
        "/admin/settings",
        result.warning ? "warning" : "success",
        result.warning || "Pengaturan toko berhasil disimpan.",
      );
      router.replace("/admin/settings");
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : typeof error === "object" &&
              error !== null &&
              "message" in error &&
              typeof error.message === "string"
            ? error.message
            : "Pengaturan toko belum berhasil disimpan.";
      let cleanupWarning = "";
      if (uploadedLogoPath && !saveActionCalled) {
        const { error: cleanupError } = await createClient()
          .storage.from(PRODUCT_IMAGES_BUCKET)
          .remove([uploadedLogoPath]);
        if (cleanupError) {
          cleanupWarning = ` Logo sementara gagal dibersihkan: ${cleanupError.message}`;
        }
      }
      if (logoFile && !saveActionCalled) {
        setFieldErrors({ logo_url: `${message}${cleanupWarning}` });
      }
      setErrorMessage(`${message}${cleanupWarning}`);
      showToast("error", `${message}${cleanupWarning}`);
    } finally {
      setBusy(false);
    }
  }

  function handleInvalid(event: React.FormEvent<HTMLFormElement>) {
    const target = event.target;
    if (!(target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement)) return;
    const message = target.validationMessage || "Periksa kembali kolom ini.";
    setFieldErrors((current) => ({ ...current, [target.name]: message }));
    showToast("error", message);
  }

  function chooseLogo(file?: File) {
    if (!file) return;
    if (!logoFileTypes.has(file.type)) {
      const message = "Pilih logo berformat PNG, WebP, atau JPG.";
      setFieldErrors((current) => ({ ...current, logo_url: message }));
      setErrorMessage(message);
      showToast("error", message);
      return;
    }
    setFieldErrors((current) => ({ ...current, logo_url: "" }));
    setErrorMessage(null);
    setLogoFile(file);
    setRemoveLogo(false);
    setLogoPreview(URL.createObjectURL(file));
  }

  function removeCurrentLogo() {
    if (logoFile) {
      setLogoFile(null);
      setLogoPreview(settings?.logo_url ?? null);
      setRemoveLogo(false);
    } else {
      setLogoPreview(null);
      setRemoveLogo(Boolean(settings?.logo_url));
    }
  }

  return (
    <form onSubmit={handleSubmit} onInvalidCapture={handleInvalid} className="space-y-6">
      <fieldset disabled={busy} className="min-w-0 space-y-6 border-0 p-0">
        <section className="space-y-4 rounded-xl border border-border bg-card p-4 sm:p-6">
          <div>
            <h2 className="font-semibold text-brand-navy">Identitas toko</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Logo transparan PNG atau WebP akan dipertahankan saat dikompres ke WebP.
            </p>
          </div>
          <div className="grid gap-2 text-sm font-medium">
            <span>Logo toko</span>
            <div className="flex flex-wrap items-center gap-4">
              <div className="relative grid h-20 w-40 place-items-center overflow-hidden rounded-lg border border-border bg-brand-cream p-2">
                {logoPreview ? (
                  <Image
                    src={logoPreview}
                    alt="Preview logo toko"
                    fill
                    unoptimized
                    sizes="160px"
                    className="object-contain p-2"
                  />
                ) : (
                  <span className="text-xs font-normal text-muted-foreground">
                    Belum ada logo
                  </span>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                <label className="inline-flex min-h-9 cursor-pointer items-center rounded-md border border-border px-3 text-sm font-semibold text-brand-navy hover:bg-brand-cream">
                  {logoPreview ? "Ganti logo" : "Pilih logo"}
                  <input
                    type="file"
                    accept="image/png,image/webp,image/jpeg"
                    className="sr-only"
                    onChange={(event) => {
                      chooseLogo(event.currentTarget.files?.[0]);
                      event.currentTarget.value = "";
                    }}
                  />
                </label>
                {logoPreview && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={removeCurrentLogo}
                  >
                    Hapus logo
                  </Button>
                )}
                {removeLogo && settings?.logo_url && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setRemoveLogo(false);
                      setLogoPreview(settings.logo_url);
                    }}
                  >
                    Batalkan hapus
                  </Button>
                )}
              </div>
            </div>
            {fieldErrors.logo_url && <FieldError message={fieldErrors.logo_url} />}
            <p className="text-xs font-normal text-muted-foreground">
              Ukuran maksimal 500 px. File akan diunggah ke penyimpanan toko.
            </p>
          </div>
          <label className="grid gap-2 text-sm font-medium">
            Nama toko
            <Input
              name="store_name"
              required
              maxLength={150}
              defaultValue={settings?.store_name ?? "Beau Canard"}
              placeholder="Contoh: Beau Canard"
              aria-invalid={Boolean(fieldErrors.store_name)}
            />
            {fieldErrors.store_name && <FieldError message={fieldErrors.store_name} />}
          </label>
          <label className="grid gap-2 text-sm font-medium">
            Zona waktu toko
            <select
              name="timezone"
              defaultValue={settings?.timezone ?? DEFAULT_STORE_TIME_ZONE}
              className="h-10 rounded-md border border-brand-slate/40 bg-card px-3 text-sm text-brand-navy outline-none focus-visible:ring-2 focus-visible:ring-brand-navy/40"
              aria-invalid={Boolean(fieldErrors.timezone)}
            >
              <option value="Asia/Jakarta">WIB — Waktu Indonesia Barat (UTC+7)</option>
              <option value="Asia/Makassar">WITA — Waktu Indonesia Tengah (UTC+8)</option>
              <option value="Asia/Jayapura">WIT — Waktu Indonesia Timur (UTC+9)</option>
            </select>
            {fieldErrors.timezone && <FieldError message={fieldErrors.timezone} />}
            <span className="text-xs font-normal text-muted-foreground">
              Dipakai untuk input, laporan, dan tampilan tanggal transaksi.
            </span>
          </label>
        </section>

        <section className="space-y-4 rounded-xl border border-border bg-card p-4 sm:p-6">
          <div>
            <h2 className="font-semibold text-brand-navy">Tampilan beranda</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Teks ini mengatur sapaan utama dan gambar pada halaman depan.
            </p>
          </div>
          <label className="grid gap-2 text-sm font-medium">
            Tagline
            <Input
              name="tagline"
              maxLength={255}
              defaultValue={settings?.tagline ?? ""}
              placeholder="Kalimat singkat tentang toko"
              aria-invalid={Boolean(fieldErrors.tagline)}
            />
            {fieldErrors.tagline && <FieldError message={fieldErrors.tagline} />}
          </label>
          <label className="grid gap-2 text-sm font-medium">
            Judul utama
            <Input
              name="hero_title"
              maxLength={200}
              defaultValue={settings?.hero_title ?? ""}
              placeholder="Kosongkan untuk memakai nama toko"
              aria-invalid={Boolean(fieldErrors.hero_title)}
            />
            {fieldErrors.hero_title && <FieldError message={fieldErrors.hero_title} />}
          </label>
          <label className="grid gap-2 text-sm font-medium">
            Kalimat pendamping
            <textarea
              name="hero_subtitle"
              defaultValue={settings?.hero_subtitle ?? ""}
              placeholder="Tulis kalimat singkat yang tampil di bawah judul."
              className="min-h-20 rounded-md border border-brand-slate/40 bg-card px-3 py-2 text-sm text-brand-navy placeholder:text-brand-slate/70 outline-none focus-visible:ring-2 focus-visible:ring-brand-navy/40"
              aria-invalid={Boolean(fieldErrors.hero_subtitle)}
            />
            {fieldErrors.hero_subtitle && <FieldError message={fieldErrors.hero_subtitle} />}
          </label>
          <label className="grid gap-2 text-sm font-medium">
            Tautan gambar beranda (opsional)
            <Input
              name="hero_image_url"
              type="url"
              maxLength={500}
              defaultValue={settings?.hero_image_url ?? ""}
              placeholder="https://..."
              aria-invalid={Boolean(fieldErrors.hero_image_url)}
            />
            {fieldErrors.hero_image_url && <FieldError message={fieldErrors.hero_image_url} />}
          </label>
        </section>

        <section className="space-y-4 rounded-xl border border-border bg-card p-4 sm:p-6">
          <div>
            <h2 className="font-semibold text-brand-navy">Kontak dan media sosial</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Nomor WhatsApp wajib memakai kode negara, misalnya 628123456789.
            </p>
          </div>
          <label className="grid gap-2 text-sm font-medium">
            Nomor WhatsApp (wajib)
            <Input
              name="whatsapp_number"
              type="tel"
              required
              maxLength={20}
              defaultValue={settings?.whatsapp_number ?? ""}
              placeholder="628123456789"
              aria-invalid={Boolean(fieldErrors.whatsapp_number)}
            />
            {fieldErrors.whatsapp_number && <FieldError message={fieldErrors.whatsapp_number} />}
          </label>
          <label className="grid gap-2 text-sm font-medium">
            Pesan WhatsApp untuk grosir
            <textarea
              name="whatsapp_wholesale_text"
              defaultValue={settings?.whatsapp_wholesale_text ?? ""}
              placeholder="Halo, saya ingin bertanya tentang pemesanan grosir."
              className="min-h-20 rounded-md border border-brand-slate/40 bg-card px-3 py-2 text-sm text-brand-navy placeholder:text-brand-slate/70 outline-none focus-visible:ring-2 focus-visible:ring-brand-navy/40"
              aria-invalid={Boolean(fieldErrors.whatsapp_wholesale_text)}
            />
            {fieldErrors.whatsapp_wholesale_text && <FieldError message={fieldErrors.whatsapp_wholesale_text} />}
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            {socialFields.map(({ name, label }) => (
              <label key={name} className="grid gap-2 text-sm font-medium">
                {label} (opsional)
                <Input
                  name={name}
                  type="url"
                  maxLength={255}
                  defaultValue={settings?.[name] ?? ""}
                  placeholder="https://..."
                  aria-invalid={Boolean(fieldErrors[name])}
                />
                {fieldErrors[name] && <FieldError message={fieldErrors[name]} />}
              </label>
            ))}
          </div>
          <label className="grid gap-2 text-sm font-medium">
            Alamat toko (opsional)
            <textarea
              name="address"
              defaultValue={settings?.address ?? ""}
              placeholder="Alamat atau petunjuk lokasi toko"
              className="min-h-20 rounded-md border border-brand-slate/40 bg-card px-3 py-2 text-sm text-brand-navy placeholder:text-brand-slate/70 outline-none focus-visible:ring-2 focus-visible:ring-brand-navy/40"
              aria-invalid={Boolean(fieldErrors.address)}
            />
            {fieldErrors.address && <FieldError message={fieldErrors.address} />}
          </label>
        </section>
      </fieldset>

      {errorMessage && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {errorMessage}
        </p>
      )}
      <div className="flex justify-end">
        <Button type="submit" disabled={busy}>
          {busy ? <LoadingIndicator label="Menyimpan..." /> : "Simpan pengaturan"}
        </Button>
      </div>
    </form>
  );
}

function FieldError({ message }: { message: string }) {
  return <span role="alert" className="text-xs font-medium text-destructive">{message}</span>;
}
