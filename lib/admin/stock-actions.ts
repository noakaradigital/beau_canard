"use server";

import { revalidatePath } from "next/cache";
import {
  DEFAULT_STORE_TIME_ZONE,
  transactionDateTimeInputToIso,
} from "@/lib/admin/transaction-date";
import { createClient } from "@/lib/supabase/server";

function parseStockLines(value: FormDataEntryValue | null) {
  try {
    const parsed: unknown = JSON.parse(typeof value === "string" ? value : "[]");
    if (!Array.isArray(parsed)) return { error: "Daftar item transaksi tidak valid." };
    const items = parsed.map((item, index) => {
      if (!isRecord(item) || typeof item.variant_id !== "string") {
        throw new Error(`Item ${index + 1} tidak valid.`);
      }
      const qty = Number(item.qty);
      const unitPrice = item.unit_price === null || item.unit_price === "" ? null : Number(item.unit_price);
      if (!Number.isSafeInteger(qty) || qty < 1) throw new Error(`Qty item ${index + 1} harus berupa bilangan bulat positif.`);
      if (unitPrice !== null && (!Number.isFinite(unitPrice) || unitPrice < 0 || unitPrice > 9999999999.99)) {
        throw new Error(`Harga item ${index + 1} tidak valid.`);
      }
      return { variant_id: item.variant_id, qty, unit_price: unitPrice };
    });
    if (!items.length) return { error: "Tambahkan minimal satu item transaksi." };
    if (new Set(items.map((item) => item.variant_id)).size !== items.length) {
      return { error: "Varian yang sama tidak boleh muncul lebih dari sekali." };
    }
    return { items };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Daftar item transaksi tidak valid." };
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

async function getStoreTimeZone(supabase: Awaited<ReturnType<typeof createClient>>) {
  const { data, error } = await supabase
    .from("store_settings")
    .select("timezone")
    .eq("id", 1)
    .maybeSingle();
  if (error) {
    return {
      timeZone: DEFAULT_STORE_TIME_ZONE,
      error: error.code === "42703" && error.message.includes("timezone")
        ? "Kolom timezone belum tersedia di store_settings. Jalankan query SQL penambahan zona waktu terlebih dahulu."
        : error.message,
    };
  }
  return { timeZone: data?.timezone ?? DEFAULT_STORE_TIME_ZONE, error: null };
}

export async function createStockTransactionAction(formData: FormData) {
  const supabase = await createClient();
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError) return { error: userError.message };
  if (!userData.user) return { error: "Sesi admin tidak ditemukan." };
  const storeTimeZone = await getStoreTimeZone(supabase);
  if (storeTimeZone.error) return { error: storeTimeZone.error };

  const type = String(formData.get("type") ?? "");
  const referenceNo = String(formData.get("reference_no") ?? "").trim();
  const transactionDate = transactionDateTimeInputToIso(
    String(formData.get("transaction_date") ?? ""),
    storeTimeZone.timeZone,
  );
  const supplierId = String(formData.get("supplier_id") ?? "").trim() || null;
  const customerId = String(formData.get("customer_id") ?? "").trim() || null;
  const partyNameInput = String(formData.get("party_name") ?? "").trim() || null;
  const partyName = type === "outbound" && !customerId ? partyNameInput : null;
  const notes = String(formData.get("notes") ?? "").trim() || null;
  if (type !== "inbound" && type !== "outbound") return { error: "Tipe transaksi tidak valid." };
  if (type === "outbound" && !customerId && !partyName) return { error: "Pilih customer atau isi nama pembeli." };
  if (!referenceNo || referenceNo.length > 100) return { error: "Nomor referensi wajib diisi (maksimal 100 karakter)." };
  if (!transactionDate) return { error: "Tanggal dan jam transaksi tidak valid." };
  const parsedLines = parseStockLines(formData.get("items"));
  if (parsedLines.error || !parsedLines.items) return { error: parsedLines.error };
  const items = parsedLines.items;

  const variantIds = items.map((item) => item.variant_id);
  const { data: variants, error: variantsError } = await supabase
    .from("product_variants")
    .select("id,stock")
    .in("id", variantIds);
  if (variantsError) return { error: variantsError.message };
  if ((variants ?? []).length !== items.length) return { error: "Salah satu varian tidak ditemukan." };
  if (type === "outbound") {
    const stockById = new Map((variants ?? []).map((variant) => [variant.id, variant.stock]));
    const insufficient = items.find((item) => item.qty > (stockById.get(item.variant_id) ?? 0));
    if (insufficient) return { error: `Stok tidak mencukupi untuk varian yang dipilih (tersedia ${stockById.get(insufficient.variant_id) ?? 0}).` };
  }

  const { data: transaction, error: transactionError } = await supabase
    .from("stock_transactions")
    .insert({
      reference_no: referenceNo,
      type,
      transaction_date: transactionDate,
      supplier_id: type === "inbound" ? supplierId : null,
      customer_id: type === "outbound" ? customerId : null,
      party_name: partyName,
      notes,
    })
    .select("id")
    .single();
  if (transactionError) return { error: transactionError.message };

  const { error: itemError } = await supabase
    .from("stock_transaction_items")
    .insert(items.map((item) => ({ ...item, transaction_id: transaction.id })));
  if (itemError) {
    const { error: rollbackError } = await supabase
      .from("stock_transactions")
      .delete()
      .eq("id", transaction.id);
    return {
      error: rollbackError
        ? `Item gagal disimpan (${itemError.message}); transaksi juga belum dapat dibatalkan (${rollbackError.message}).`
        : itemError.message,
    };
  }

  revalidatePath("/admin/transaksi");
  revalidatePath("/admin/transaksi/inbound");
  revalidatePath("/admin/transaksi/outbound");
  revalidatePath("/admin/laporan");
  revalidatePath("/admin");
  revalidatePath("/katalog");
  revalidatePath("/");
  revalidatePath("/produk/[slug]", "page");
  return { success: true };
}

export async function deleteStockTransactionAction(id: string) {
  const supabase = await createClient();
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError) return { error: userError.message };
  if (!userData.user) return { error: "Sesi admin tidak ditemukan." };
  if (!id) return { error: "Transaksi tidak ditemukan." };

  const { error } = await supabase.from("stock_transactions").delete().eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/admin/transaksi");
  revalidatePath("/admin/transaksi/inbound");
  revalidatePath("/admin/transaksi/outbound");
  revalidatePath("/admin/laporan");
  revalidatePath("/admin");
  revalidatePath("/katalog");
  revalidatePath("/");
  revalidatePath("/produk/[slug]", "page");
  return { success: true };
}

export async function updateStockTransactionAction(id: string, formData: FormData) {
  const supabase = await createClient();
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError) return { error: userError.message };
  if (!userData.user) return { error: "Sesi admin tidak ditemukan." };
  if (!id) return { error: "Transaksi tidak ditemukan." };
  const storeTimeZone = await getStoreTimeZone(supabase);
  if (storeTimeZone.error) return { error: storeTimeZone.error };

  const type = String(formData.get("type") ?? "");
  const transactionDate = transactionDateTimeInputToIso(
    String(formData.get("transaction_date") ?? ""),
    storeTimeZone.timeZone,
  );
  const supplierId = String(formData.get("supplier_id") ?? "").trim() || null;
  const customerId = String(formData.get("customer_id") ?? "").trim() || null;
  const partyNameInput = String(formData.get("party_name") ?? "").trim() || null;
  const partyName = type === "outbound" && !customerId ? partyNameInput : null;
  const notes = String(formData.get("notes") ?? "").trim() || null;
  if (type !== "inbound" && type !== "outbound") return { error: "Tipe transaksi tidak valid." };
  if (type === "outbound" && !customerId && !partyName) return { error: "Pilih customer atau isi nama pembeli." };
  if (!transactionDate) return { error: "Tanggal dan jam transaksi tidak valid." };
  const parsedLines = parseStockLines(formData.get("items"));
  if (parsedLines.error || !parsedLines.items) return { error: parsedLines.error };
  const items = parsedLines.items;

  const { data: current, error: currentError } = await supabase
    .from("stock_transactions")
    .select("id,type,transaction_date,supplier_id,customer_id,party_name,notes")
    .eq("id", id)
    .single();
  if (currentError) return { error: currentError.message };
  if (current.type !== type) return { error: "Tipe transaksi tidak dapat diubah dari halaman ini." };

  const { data: oldItems, error: oldItemsError } = await supabase
    .from("stock_transaction_items")
    .select("variant_id,qty,unit_price")
    .eq("transaction_id", id);
  if (oldItemsError) return { error: oldItemsError.message };

  const variantIds = [...new Set([...items.map((item) => item.variant_id), ...(oldItems ?? []).map((item) => item.variant_id)])];
  const { data: variants, error: variantsError } = await supabase
    .from("product_variants")
    .select("id,stock")
    .in("id", variantIds);
  if (variantsError) return { error: variantsError.message };
  if ((variants ?? []).length !== variantIds.length) return { error: "Salah satu varian transaksi tidak ditemukan." };
  if (type === "outbound") {
    const stockById = new Map((variants ?? []).map((variant) => [variant.id, variant.stock]));
    const availableById = new Map<string, number>();
    for (const oldItem of oldItems ?? []) {
      availableById.set(oldItem.variant_id, (availableById.get(oldItem.variant_id) ?? stockById.get(oldItem.variant_id) ?? 0) + oldItem.qty);
    }
    const insufficient = items.find((item) => item.qty > (availableById.get(item.variant_id) ?? stockById.get(item.variant_id) ?? 0));
    if (insufficient) {
      return { error: `Stok tidak mencukupi untuk varian yang dipilih (tersedia ${availableById.get(insufficient.variant_id) ?? stockById.get(insufficient.variant_id) ?? 0}).` };
    }
  }

  const oldHeader = {
    transaction_date: current.transaction_date,
    supplier_id: current.supplier_id,
    customer_id: current.customer_id,
    party_name: current.party_name,
    notes: current.notes,
  };
  const newHeader = {
    transaction_date: transactionDate,
    supplier_id: type === "inbound" ? supplierId : null,
    customer_id: type === "outbound" ? customerId : null,
    party_name: partyName,
    notes,
  };
  const { error: headerError } = await supabase
    .from("stock_transactions")
    .update(newHeader)
    .eq("id", id);
  if (headerError) return { error: headerError.message };

  const { error: deleteItemsError } = await supabase
    .from("stock_transaction_items")
    .delete()
    .eq("transaction_id", id);
  if (deleteItemsError) {
    const { error: rollbackError } = await supabase.from("stock_transactions").update(oldHeader).eq("id", id);
    return { error: rollbackError ? `Detail tidak dapat diganti (${deleteItemsError.message}); data transaksi gagal dipulihkan (${rollbackError.message}).` : deleteItemsError.message };
  }

  const { error: insertItemsError } = await supabase
    .from("stock_transaction_items")
    .insert(items.map((item) => ({ ...item, transaction_id: id })));
  if (insertItemsError) {
    const { error: restoreItemsError } = await supabase
      .from("stock_transaction_items")
      .insert((oldItems ?? []).map((item) => ({ ...item, transaction_id: id })));
    const { error: restoreHeaderError } = await supabase
      .from("stock_transactions")
      .update(oldHeader)
      .eq("id", id);
    const rollbackErrors = [restoreItemsError?.message, restoreHeaderError?.message].filter(Boolean);
    return {
      error: rollbackErrors.length
        ? `Perubahan item gagal (${insertItemsError.message}); pemulihan juga gagal (${rollbackErrors.join("; ")}).`
        : insertItemsError.message,
    };
  }

  revalidatePath("/admin/transaksi/inbound");
  revalidatePath("/admin/transaksi/outbound");
  revalidatePath("/admin/laporan");
  revalidatePath("/admin");
  revalidatePath("/katalog");
  revalidatePath("/");
  revalidatePath("/produk/[slug]", "page");
  return { success: true };
}
