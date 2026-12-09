"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function saveCategoryAction(formData: FormData) {
  const client = await createClient();
  const id = String(formData.get("id") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const slug = String(formData.get("slug") ?? "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  const description = String(formData.get("description") ?? "").trim() || null;

  if (!name || name.length > 100) {
    return { error: "Nama kategori wajib diisi dan maksimal 100 karakter.", field: "name" };
  }
  if (!slug || slug.length > 120) {
    return { error: "Slug kategori wajib diisi dan maksimal 120 karakter.", field: "slug" };
  }

  const { data: userData, error: userError } = await client.auth.getUser();
  if (userError) return { error: `Gagal memeriksa sesi admin: ${userError.message}` };
  if (!userData.user) return { error: "Sesi admin tidak ditemukan." };

  const result = id
    ? await client
        .from("categories")
        .update({
          name,
          slug,
          description,
          updated_at: new Date().toISOString(),
        })
        .eq("id", id)
    : await client.from("categories").insert({
        name,
        slug,
        description,
        created_by: userData.user.id,
      });
  if (result.error) {
    return {
      error:
        result.error.code === "23505"
          ? "Slug kategori sudah digunakan. Pilih slug yang berbeda."
          : result.error.message,
      field: result.error.code === "23505" ? "slug" : undefined,
    };
  }

  try {
    revalidatePath("/admin/categories");
    revalidatePath("/katalog");
    revalidatePath("/");
    return { success: true };
  } catch (error) {
    return {
      success: true,
      warning: error instanceof Error ? error.message : "Cache halaman belum diperbarui.",
    };
  }
}

export async function deleteCategoryAction(id: string) {
  if (!id) return { error: "Kategori tidak ditemukan." };
  const client = await createClient();
  const { error } = await client.from("categories").delete().eq("id", id);
  if (error) return { error: error.message };
  try {
    revalidatePath("/admin/categories");
    revalidatePath("/katalog");
    revalidatePath("/");
    return { success: true };
  } catch (error) {
    return {
      success: true,
      warning: error instanceof Error ? error.message : "Cache halaman belum diperbarui.",
    };
  }
}
