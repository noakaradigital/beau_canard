"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type MasterDataKind = "category" | "supplier" | "customer";

export async function createMasterDataAction(
  kind: MasterDataKind,
  values: { name: string; phone?: string; address?: string; notes?: string },
) {
  const supabase = await createClient();
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError) return { error: userError.message };
  if (!userData.user) return { error: "Sesi admin tidak ditemukan." };

  const name = values.name.trim();
  if (!name) return { error: "Nama wajib diisi." };
  if (name.length > 200) return { error: "Nama melebihi batas karakter." };

  let result: { id: string; name: string } | null = null;
  if (kind === "category") {
    const slugBase = name
      .toLocaleLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    if (!slugBase) return { error: "Nama kategori tidak menghasilkan slug yang valid." };
    const { data, error } = await supabase
      .from("categories")
      .insert({ name, slug: `${slugBase}-${crypto.randomUUID().slice(0, 6)}` })
      .select("id,name")
      .single();
    if (error) return { error: error.message };
    result = data;
  } else {
    const table = kind === "supplier" ? "suppliers" : "customers";
    const { data, error } = await supabase
      .from(table)
      .insert({
        name,
        phone: values.phone?.trim() || null,
        address: values.address?.trim() || null,
        notes: values.notes?.trim() || null,
      })
      .select("id,name")
      .single();
    if (error) return { error: error.message };
    result = data;
  }

  revalidatePath("/admin");
  revalidatePath("/admin/products");
  revalidatePath("/admin/transaksi");
  revalidatePath("/admin/transaksi/inbound");
  revalidatePath("/admin/transaksi/outbound");
  return { data: result };
}
