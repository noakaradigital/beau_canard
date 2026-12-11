"use server";

import { revalidatePath } from "next/cache";
import { isValidStoreTimeZone } from "@/lib/admin/transaction-date";
import { createClient } from "@/lib/supabase/server";
import { PRODUCT_IMAGES_BUCKET, productImageStoragePath } from "@/lib/supabase/storage";

function fieldValue(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

function optionalUrl(value: string, label: string) {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" && url.protocol !== "http:") {
      throw new Error();
    }
    return url.toString();
  } catch {
    throw new Error(`Tautan ${label} harus berupa alamat web yang valid.`);
  }
}

function readableError(error: unknown) {
  if (error instanceof Error) return error.message;
  if (typeof error === "string" && error.trim()) return error;
  if (typeof error === "object" && error !== null) {
    const record = error as Record<string, unknown>;
    const parts = [
      typeof record.message === "string" ? record.message : null,
      typeof record.details === "string" ? record.details : null,
      typeof record.hint === "string" ? `Petunjuk: ${record.hint}` : null,
      typeof record.code === "string" ? `Kode: ${record.code}` : null,
    ].filter((part): part is string => Boolean(part));
    if (parts.length) return parts.join(" ");
  }
  return "Pengaturan toko belum berhasil disimpan karena terjadi kesalahan yang tidak diketahui.";
}

function storeLogoStoragePath(url: string | null) {
  if (!url) return null;
  const path = productImageStoragePath(url);
  return path && /^store\/logo_\d+\.webp$/.test(path) ? path : null;
}

export async function saveStoreSettingsAction(
  formData: FormData,
  uploadedLogoUrl: string | null,
  removeLogo: boolean,
) {
  const client = await createClient();
  let uploadedLogoPath: string | null = null;
  let settingsUpdated = false;
  let savedLogoUrl: string | null = null;
  let storeName = "";
  let tagline = "";
  let heroTitle = "";
  let heroSubtitle = "";
  let whatsappNumber = "";
  let wholesaleText = "";
  let address = "";
  let timeZone = "";

  try {
    const { data: userData, error: userError } = await client.auth.getUser();
    if (userError) throw userError;
    if (!userData.user) throw new Error("Sesi admin tidak ditemukan. Silakan masuk kembali.");

    storeName = fieldValue(formData, "store_name");
    tagline = fieldValue(formData, "tagline");
    heroTitle = fieldValue(formData, "hero_title");
    heroSubtitle = fieldValue(formData, "hero_subtitle");
    whatsappNumber = fieldValue(formData, "whatsapp_number");
    wholesaleText = fieldValue(formData, "whatsapp_wholesale_text");
    address = fieldValue(formData, "address");
    timeZone = fieldValue(formData, "timezone");

    if (!storeName || storeName.length > 150) {
      throw new Error("Nama toko wajib diisi dan maksimal 150 karakter.");
    }
    if (!whatsappNumber) throw new Error("Nomor WhatsApp wajib diisi.");
    if (whatsappNumber.length > 20 || !/^[+0-9().\s-]{5,20}$/.test(whatsappNumber)) {
      throw new Error("Nomor WhatsApp tidak valid. Gunakan maksimal 20 angka dan tanda +.");
    }
    if (tagline.length > 255 || heroTitle.length > 200) {
      throw new Error("Tagline maksimal 255 karakter dan judul utama maksimal 200 karakter.");
    }
    if (!isValidStoreTimeZone(timeZone)) {
      throw new Error("Zona waktu toko tidak valid. Pilih salah satu zona waktu yang tersedia.");
    }

    const heroImageUrl = optionalUrl(fieldValue(formData, "hero_image_url"), "gambar beranda");
    const instagramUrl = optionalUrl(fieldValue(formData, "instagram_url"), "Instagram");
    const shopeeUrl = optionalUrl(fieldValue(formData, "shopee_url"), "Shopee");
    const tiktokUrl = optionalUrl(fieldValue(formData, "tiktok_url"), "TikTok");
    if (uploadedLogoUrl) {
      uploadedLogoPath = storeLogoStoragePath(uploadedLogoUrl);
      if (!uploadedLogoPath) throw new Error("File logo toko yang diunggah tidak valid.");
    }

    const { data: currentSettings, error: readError } = await client
      .from("store_settings")
      .select("id,logo_url")
      .eq("id", 1)
      .maybeSingle();
    if (readError) throw readError;
    if (!currentSettings) {
      throw new Error("Baris pengaturan toko dengan id 1 belum ada di tabel store_settings.");
    }

    const values = {
      store_name: storeName,
      tagline: tagline || null,
      hero_title: heroTitle || null,
      hero_subtitle: heroSubtitle || null,
      hero_image_url: heroImageUrl,
      whatsapp_number: whatsappNumber,
      whatsapp_wholesale_text: wholesaleText || null,
      instagram_url: instagramUrl,
      shopee_url: shopeeUrl,
      tiktok_url: tiktokUrl,
      address: address || null,
      timezone: timeZone,
      logo_url: uploadedLogoUrl ?? (removeLogo ? null : currentSettings.logo_url),
      updated_at: new Date().toISOString(),
      updated_by: userData.user.id,
    };

    let updateResult = await client
      .from("store_settings")
      .update(values)
      .eq("id", 1)
      .select("id")
      .maybeSingle();

    if (
      updateResult.error?.code === "42703" &&
      /updated_at|updated_by/.test(updateResult.error.message)
    ) {
      const { updated_at, updated_by, ...schemaValues } = values;
      void updated_at;
      void updated_by;
      updateResult = await client
        .from("store_settings")
        .update(schemaValues)
        .eq("id", 1)
        .select("id")
        .maybeSingle();
    }
    if (updateResult.error?.code === "42703" && updateResult.error.message.includes("timezone")) {
      throw new Error(
        "Kolom timezone belum tersedia di store_settings. Jalankan query ALTER TABLE yang diberikan untuk menambahkan pengaturan zona waktu.",
      );
    }
    if (updateResult.error) throw updateResult.error;
    if (!updateResult.data) {
      throw new Error(
        "Tidak ada policy database yang mengizinkan akun ini memperbarui pengaturan toko.",
      );
    }
    settingsUpdated = true;
    savedLogoUrl = uploadedLogoUrl ?? (removeLogo ? null : currentSettings.logo_url);

    let warning: string | undefined;
    const oldLogoPath = storeLogoStoragePath(currentSettings.logo_url);
    const nextLogoPath = storeLogoStoragePath(savedLogoUrl);
    if (oldLogoPath && oldLogoPath !== nextLogoPath) {
      const { error } = await client.storage
        .from(PRODUCT_IMAGES_BUCKET)
        .remove([oldLogoPath]);
      if (error) {
        warning = `Pengaturan tersimpan, tetapi logo lama gagal dihapus: ${error.message}`;
      }
    }

    try {
      revalidatePath("/admin/settings");
      revalidatePath("/admin", "layout");
      revalidatePath("/", "layout");
    } catch (error) {
      const detail = readableError(error);
      return {
        logoUrl: savedLogoUrl,
        warning: [
          warning,
          `Pengaturan tersimpan, tetapi cache halaman belum diperbarui: ${detail}`,
        ].filter(Boolean).join(" "),
      };
    }
    return { success: true, logoUrl: savedLogoUrl, warning };
  } catch (error) {
    let message = readableError(error);
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "42501"
    ) {
      message = "Akses ditolak oleh policy database untuk tabel store_settings.";
    }

    const fieldErrors: Record<string, string> = {};
    if (message.includes("Nama toko")) fieldErrors.store_name = message;
    else if (message.includes("Zona waktu")) fieldErrors.timezone = message;
    else if (message.includes("Nomor WhatsApp")) fieldErrors.whatsapp_number = message;
    else if (message.includes("Instagram")) fieldErrors.instagram_url = message;
    else if (message.includes("Shopee")) fieldErrors.shopee_url = message;
    else if (message.includes("TikTok")) fieldErrors.tiktok_url = message;
    else if (message.includes("gambar beranda")) fieldErrors.hero_image_url = message;
    else if (message.includes("logo")) fieldErrors.logo_url = message;
    else if (message.includes("Tagline") || message.includes("judul utama")) {
      if (tagline.length > 255) fieldErrors.tagline = "Tagline maksimal 255 karakter.";
      if (heroTitle.length > 200) fieldErrors.hero_title = "Judul utama maksimal 200 karakter.";
    }

    if (Object.keys(fieldErrors).length === 0) {
      const databaseField = [
        "store_name",
        "tagline",
        "hero_title",
        "hero_subtitle",
        "hero_image_url",
        "whatsapp_number",
        "whatsapp_wholesale_text",
        "instagram_url",
        "shopee_url",
        "tiktok_url",
        "address",
        "timezone",
        "logo_url",
      ].find((field) => message.includes(field));
      if (databaseField) fieldErrors[databaseField] = message;
    }
    if (settingsUpdated) {
      return {
        logoUrl: savedLogoUrl,
        warning: `Pengaturan tersimpan, tetapi proses lanjutan gagal: ${message}`,
      };
    }
    if (uploadedLogoPath) {
      const { error: cleanupError } = await client.storage
        .from(PRODUCT_IMAGES_BUCKET)
        .remove([uploadedLogoPath]);
      if (cleanupError) {
        return {
          error: `${message} File logo sementara gagal dibersihkan: ${cleanupError.message}`,
          fieldErrors,
        };
      }
    }
    return { error: message, fieldErrors };
  }
}
