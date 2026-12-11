"use server";

import { revalidatePath } from "next/cache";
import {
  DEFAULT_STORE_TIME_ZONE,
  getTransactionDateKey,
} from "@/lib/admin/transaction-date";
import { createClient } from "@/lib/supabase/server";
import {
  PRODUCT_IMAGES_BUCKET,
  productImageStoragePath,
} from "@/lib/supabase/storage";

type VariantInput = {
  clientId: string;
  databaseId: string | null;
  colorName: string;
  colorHex: string | null;
  size: string;
  price: number | null;
  initialStock: number;
};

type GalleryInput = {
  clientId: string;
  id: string;
  imageUrl: string;
  thumbnailUrl: string;
  variantId: string | null;
};

function fieldValue(value: FormDataEntryValue | null | undefined) {
  return typeof value === "string" ? value.trim() : "";
}

function errorText(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function imagePathForProduct(url: string, productId: string) {
  const path = productImageStoragePath(url);
  return path && path.startsWith(`${productId}/`) ? path : null;
}

function readGalleryInput(serialized: string): GalleryInput[] {
  const parsed: unknown = JSON.parse(serialized);
  if (!Array.isArray(parsed)) throw new Error("Daftar foto produk tidak valid.");

  return parsed.map((item, index) => {
    if (!isRecord(item)) throw new Error(`Data foto ${index + 1} tidak valid.`);
    const { clientId, id, image_url, thumbnail_url, variant_id } = item;
    if (
      typeof clientId !== "string" ||
      typeof id !== "string" ||
      typeof image_url !== "string" ||
      typeof thumbnail_url !== "string" ||
      !(typeof variant_id === "string" || variant_id === null)
    ) {
      throw new Error(`Data foto ${index + 1} tidak lengkap.`);
    }
    return {
      clientId,
      id,
      imageUrl: image_url,
      thumbnailUrl: thumbnail_url,
      variantId: variant_id,
    };
  });
}

export async function saveProductAction(formData: FormData) {
  const client = await createClient();
  let productId = fieldValue(formData.get("id"));
  let slug = "";
  const variantIds: Record<string, string> = {};
  const isNewProduct = !productId;

  try {
    const name = fieldValue(formData.get("name"));
    const providedSlug = fieldValue(formData.get("slug"))
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "");
    slug =
      providedSlug ||
      name
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, "-")
        .replace(/-+/g, "-")
        .replace(/^-|-$/g, "") ||
      `produk-${crypto.randomUUID().slice(0, 8)}`;
    const rawBasePrice = fieldValue(formData.get("base_price"));
    const basePrice = rawBasePrice ? Number(rawBasePrice) : Number.NaN;
    const material = fieldValue(formData.get("material")) || null;
    const description = fieldValue(formData.get("description")) || null;
    const categoryId = fieldValue(formData.get("category_id")) || null;
    const supplierId = fieldValue(formData.get("supplier_id")) || null;
    const rawWholesalePrice = fieldValue(formData.get("wholesale_price"));
    const rawWholesaleMinQty = fieldValue(formData.get("wholesale_min_qty"));
    const wholesalePrice = rawWholesalePrice ? Number(rawWholesalePrice) : null;
    const wholesaleMinQty = rawWholesaleMinQty ? Number(rawWholesaleMinQty) : null;

    if (!name || !Number.isSafeInteger(basePrice) || basePrice < 0) {
      throw new Error("Isi nama produk dan harga dengan benar.");
    }
    if (name.length > 200 || slug.length > 220 || (material?.length ?? 0) > 100) {
      throw new Error("Nama produk atau bahan melebihi batas karakter.");
    }
    if ((wholesalePrice === null) !== (wholesaleMinQty === null)) {
      throw new Error("Isi harga grosir dan minimal jumlah bersama-sama, atau kosongkan keduanya.");
    }
    if (
      (wholesalePrice !== null &&
        (!Number.isSafeInteger(wholesalePrice) || wholesalePrice < 0)) ||
      (wholesaleMinQty !== null &&
        (!Number.isSafeInteger(wholesaleMinQty) || wholesaleMinQty < 1))
    ) {
      throw new Error("Harga grosir atau minimal jumlah tidak valid.");
    }

    const clientIds = formData.getAll("variant_client_id");
    const databaseIds = formData.getAll("variant_id");
    const colorNames = formData.getAll("variant_color_name");
    const colorHexes = formData.getAll("variant_color_hex");
    const sizes = formData.getAll("variant_size");
    const prices = formData.getAll("variant_price");
    const initialStocks = formData.getAll("variant_initial_stock");
    const fieldLists = [databaseIds, colorNames, colorHexes, sizes, prices, initialStocks];
    if (fieldLists.some((fields) => fields.length !== clientIds.length)) {
      throw new Error("Pilihan warna dan ukuran belum lengkap. Periksa kembali setiap baris.");
    }

    const variants: VariantInput[] = [];
    for (let index = 0; index < clientIds.length; index += 1) {
      const clientId = fieldValue(clientIds[index]);
      const databaseId = fieldValue(databaseIds[index]) || null;
      const colorName = fieldValue(colorNames[index]);
      const colorHex = fieldValue(colorHexes[index]).toUpperCase();
      const size = fieldValue(sizes[index]);
      const rawPrice = fieldValue(prices[index]);
      const rawInitialStock = fieldValue(initialStocks[index]);
      const initialStock = rawInitialStock ? Number(rawInitialStock) : 0;
      if (!colorName && !size && !rawPrice && !colorHex && !databaseId && initialStock === 0) continue;

      if (!clientId || !colorName || !size) {
        throw new Error(`Pilihan ${index + 1}: isi warna dan ukuran, atau hapus baris tersebut.`);
      }
      if (colorName.length > 50 || size.length > 20) {
        throw new Error(`Pilihan ${index + 1}: nama warna atau ukuran terlalu panjang.`);
      }
      if (colorHex && !/^#[0-9A-F]{6}$/.test(colorHex)) {
        throw new Error(`Pilihan ${index + 1}: kode warna tidak valid.`);
      }
      if (!Number.isSafeInteger(initialStock) || initialStock < 0 || initialStock > 2147483647) {
        throw new Error(`Pilihan ${index + 1}: stok awal harus berupa bilangan bulat nol atau lebih.`);
      }
      const price = rawPrice ? Number(rawPrice) : null;
      if (price !== null && (!Number.isSafeInteger(price) || price < 0)) {
        throw new Error(`Pilihan ${index + 1}: harga harus berupa angka bulat nol atau lebih.`);
      }
      variants.push({
        clientId,
        databaseId,
        colorName,
        colorHex: colorHex || null,
        size,
        price,
        initialStock,
      });
    }

    if (new Set(variants.map((variant) => variant.clientId)).size !== variants.length) {
      throw new Error("Ada pilihan warna dan ukuran dengan identitas yang sama.");
    }
    const variantCombinations = variants.map(
      (variant) =>
        `${variant.colorName.toLocaleLowerCase()}|${variant.size.toLocaleLowerCase()}`,
    );
    if (new Set(variantCombinations).size !== variantCombinations.length) {
      throw new Error("Ada pilihan warna dan ukuran yang sama lebih dari sekali.");
    }

    const { data: userData, error: userError } = await client.auth.getUser();
    if (userError) throw userError;
    if (!userData.user) throw new Error("Sesi admin tidak ditemukan.");
    const values = {
      name,
      slug,
      category_id: categoryId,
      supplier_id: supplierId,
      base_price: basePrice,
      wholesale_price: wholesalePrice,
      wholesale_min_qty: wholesaleMinQty,
      material,
      description,
      is_active: formData.get("is_active") === "on",
      is_featured: formData.get("is_featured") === "on",
    };

    if (isNewProduct) {
      const baseSlug = slug;
      let suffix = 2;
      while (true) {
        const { data: existingProduct, error } = await client
          .from("products")
          .select("id")
          .eq("slug", slug)
          .maybeSingle();
        if (error) throw error;
        if (!existingProduct) break;
        slug = `${baseSlug}-${suffix++}`;
      }
      values.slug = slug;
      const { data, error } = await client
        .from("products")
        .insert({ ...values, created_by: userData.user.id })
        .select("id")
        .single();
      if (error) throw error;
      productId = data.id;
    } else {
      const { data, error } = await client
        .from("products")
        .update({ ...values, updated_at: new Date().toISOString() })
        .eq("id", productId)
        .select("id")
        .single();
      if (error) throw error;
      productId = data.id;
    }

    const { data: existingVariants, error: existingVariantsError } = await client
      .from("product_variants")
      .select("id")
      .eq("product_id", productId);
    if (existingVariantsError) throw existingVariantsError;
    const existingVariantIds = new Set((existingVariants ?? []).map((variant) => variant.id));
    if (variants.some((variant) => variant.databaseId && !existingVariantIds.has(variant.databaseId))) {
      throw new Error("Salah satu pilihan produk tidak cocok. Muat ulang halaman lalu coba lagi.");
    }

    try {
      for (const variant of variants) {
        const variantValues = {
          product_id: productId,
          color_name: variant.colorName,
          color_hex: variant.colorHex,
          size: variant.size,
          price: variant.price,
        };
        if (variant.databaseId) {
          const { data, error } = await client
            .from("product_variants")
            .update({ ...variantValues, updated_at: new Date().toISOString() })
            .eq("product_id", productId)
            .eq("id", variant.databaseId)
            .select("id")
            .single();
          if (error) throw error;
          variantIds[variant.clientId] = data.id;
        } else {
          const { data, error } = await client
            .from("product_variants")
            .insert({ ...variantValues, stock: 0, created_by: userData.user.id })
            .select("id")
            .single();
          if (error) throw error;
          variantIds[variant.clientId] = data.id;
        }
      }

      const removedVariantIds = [...existingVariantIds].filter(
        (id) => !variants.some((variant) => variant.databaseId === id),
      );
      if (removedVariantIds.length) {
        const { error } = await client
          .from("product_variants")
          .delete()
          .eq("product_id", productId)
          .in("id", removedVariantIds);
        if (error) throw error;
      }

      const initialStockItems = isNewProduct
        ? variants.filter((variant) => variant.initialStock > 0)
        : [];
      if (initialStockItems.length) {
        const { data: storeSettings, error: settingsError } = await client
          .from("store_settings")
          .select("timezone")
          .eq("id", 1)
          .maybeSingle();
        if (settingsError) throw settingsError;
        const timeZone = storeSettings?.timezone ?? DEFAULT_STORE_TIME_ZONE;
        const transactionDate = new Date().toISOString();
        const referenceDate = getTransactionDateKey(transactionDate, timeZone);
        const referenceNo = `IN-${referenceDate.replaceAll("-", "")}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
        const { data: transaction, error: transactionError } = await client
          .from("stock_transactions")
          .insert({
            reference_no: referenceNo,
            type: "inbound",
            transaction_date: transactionDate,
            supplier_id: supplierId,
            notes: "Stok awal otomatis saat pembuatan produk.",
          })
          .select("id")
          .single();
        if (transactionError) throw transactionError;
        const { error: itemsError } = await client
          .from("stock_transaction_items")
          .insert(initialStockItems.map((variant) => {
            const variantId = variantIds[variant.clientId];
            if (!variantId) throw new Error("Varian stok awal tidak berhasil dibuat.");
            return {
              transaction_id: transaction.id,
              variant_id: variantId,
              qty: variant.initialStock,
              unit_price: null,
            };
          }));
        if (itemsError) {
          const { error: rollbackError } = await client
            .from("stock_transactions")
            .delete()
            .eq("id", transaction.id);
          if (rollbackError) {
            throw new Error(`Item stok awal gagal disimpan (${itemsError.message}); transaksi belum dapat dibatalkan (${rollbackError.message}).`);
          }
          throw itemsError;
        }
      }
    } catch (error) {
      if (isNewProduct) {
        const { error: cleanupError } = await client
          .from("products")
          .delete()
          .eq("id", productId);
        if (cleanupError) {
          throw new Error(
            `Pilihan produk gagal disimpan (${errorText(error, "kesalahan tidak diketahui")}) dan produk belum bisa dibatalkan (${cleanupError.message}).`,
          );
        }
        productId = "";
        for (const key of Object.keys(variantIds)) delete variantIds[key];
      }
      throw error;
    }

    revalidatePath("/admin/products");
    revalidatePath("/admin");
    revalidatePath("/admin/transaksi");
    revalidatePath("/admin/transaksi/inbound");
    revalidatePath("/admin/transaksi/outbound");
    revalidatePath("/admin/laporan");
    revalidatePath("/");
    revalidatePath("/katalog");
    revalidatePath("/produk/[slug]", "page");
    return { productId, slug, variantIds };
  } catch (error) {
    const message = errorText(error, "Produk belum berhasil disimpan.");
    const fieldErrors: Record<string, string> = {};
    if (message.includes("nama produk") || message.includes("Nama produk")) {
      fieldErrors.name = message;
    } else if (message.includes("harga grosir") || message.includes("minimal jumlah")) {
      fieldErrors.wholesale_price = message;
      fieldErrors.wholesale_min_qty = message;
    } else if (message.includes("Harga harus") || message.includes("harga dengan benar")) {
      fieldErrors.base_price = message;
    } else if (message.includes("warna dan ukuran") || message.includes("Pilihan ")) {
      fieldErrors.variants = message;
    }
    if (!(error instanceof Error)) {
      console.error("Failed to save product:", error);
    }
    return {
      productId: productId || undefined,
      slug: slug || undefined,
      variantIds,
      error: message,
      fieldErrors,
    };
  }
}

export async function saveProductImagesAction(
  productId: string,
  serializedImages: string,
  sizeChartAction: "keep" | "replace" | "delete",
  sizeChartUrl: string | null,
) {
  const client = await createClient();
  const warnings: string[] = [];

  try {
    if (!productId) throw new Error("Produk tidak ditemukan.");
    if (!["keep", "replace", "delete"].includes(sizeChartAction)) {
      throw new Error("Perintah size chart tidak valid.");
    }

    if (sizeChartAction === "replace" && (!sizeChartUrl || !imagePathForProduct(sizeChartUrl, productId))) {
      throw new Error("File size chart yang diunggah tidak valid.");
    }

    const gallery = readGalleryInput(serializedImages);
    const ids = gallery.map((image) => image.id);
    const clientIds = gallery.map((image) => image.clientId);
    if (
      new Set(ids).size !== ids.length ||
      new Set(clientIds).size !== clientIds.length
    ) {
      throw new Error("Daftar foto mengandung pilihan yang sama lebih dari sekali.");
    }

    const { data: product, error: productError } = await client
      .from("products")
      .select("id,size_chart_image")
      .eq("id", productId)
      .single();
    if (productError) throw productError;
    const { data: existingImages, error: existingImagesError } = await client
      .from("product_images")
      .select("id,image_url,thumbnail_url")
      .eq("product_id", productId);
    if (existingImagesError) throw existingImagesError;
    const existingById = new Map((existingImages ?? []).map((image) => [image.id, image]));

    const variantIds = [...new Set(gallery.flatMap((image) => image.variantId ? [image.variantId] : []))];
    if (variantIds.length) {
      const { data: validVariants, error } = await client
        .from("product_variants")
        .select("id")
        .eq("product_id", productId)
        .in("id", variantIds);
      if (error) throw error;
      if ((validVariants ?? []).length !== variantIds.length) {
        throw new Error("Salah satu tautan foto ke pilihan produk tidak valid.");
      }
    }

    const { data: userData, error: userError } = await client.auth.getUser();
    if (userError) throw userError;
    if (!userData.user) throw new Error("Sesi admin tidak ditemukan.");

    const normalizedRows = gallery.map((image, index) => {
      const existing = existingById.get(image.id);
      if (existing) {
        if (
          existing.image_url !== image.imageUrl ||
          (existing.thumbnail_url ?? existing.image_url) !== image.thumbnailUrl
        ) {
          throw new Error(`Foto ${index + 1} berubah. Muat ulang halaman lalu coba lagi.`);
        }
        return {
          ...image,
          imageUrl: existing.image_url,
          thumbnailUrl: existing.thumbnail_url ?? existing.image_url,
          sortOrder: index,
          isPrimary: index === 0,
          isNew: false,
        };
      }

      if (
        !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(image.id) ||
        !imagePathForProduct(image.imageUrl, productId) ||
        !imagePathForProduct(image.thumbnailUrl, productId)
      ) {
        throw new Error(`Foto baru ${index + 1} belum siap disimpan.`);
      }
      return {
        ...image,
        sortOrder: index,
        isPrimary: index === 0,
        isNew: true,
      };
    });

    for (const row of normalizedRows.filter((image) => !image.isNew)) {
      const { error } = await client
        .from("product_images")
        .update({
          variant_id: row.variantId,
          sort_order: row.sortOrder,
          is_primary: row.isPrimary,
        })
        .eq("product_id", productId)
        .eq("id", row.id);
      if (error) throw error;
    }

    const newRows = normalizedRows
      .filter((image) => image.isNew)
      .map((image) => ({
        id: image.id,
        product_id: productId,
        variant_id: image.variantId,
        image_url: image.imageUrl,
        thumbnail_url: image.thumbnailUrl,
        sort_order: image.sortOrder,
        is_primary: image.isPrimary,
        created_by: userData.user.id,
      }));
    if (newRows.length) {
      const { error } = await client.from("product_images").insert(newRows);
      if (error) throw error;
    }

    const retainedIds = new Set(ids);
    const removedImages = (existingImages ?? []).filter((image) => !retainedIds.has(image.id));
    if (removedImages.length) {
      const { error } = await client
        .from("product_images")
        .delete()
        .eq("product_id", productId)
        .in("id", removedImages.map((image) => image.id));
      if (error) {
        warnings.push(`Sebagian foto lama belum terhapus dari daftar: ${error.message}`);
      }
    }

    let savedSizeChartUrl = product.size_chart_image;
    const oldStoragePaths: string[] = [];
    if (sizeChartAction !== "keep") {
      const nextSizeChartUrl = sizeChartAction === "replace" ? sizeChartUrl : null;
      const { error } = await client
        .from("products")
        .update({
          size_chart_image: nextSizeChartUrl,
          updated_at: new Date().toISOString(),
        })
        .eq("id", productId);
      if (error) {
        warnings.push(`Size chart belum berhasil diperbarui: ${error.message}`);
        const unusedPath = sizeChartUrl ? imagePathForProduct(sizeChartUrl, productId) : null;
        if (unusedPath) {
          const { error: cleanupError } = await client.storage
            .from(PRODUCT_IMAGES_BUCKET)
            .remove([unusedPath]);
          if (cleanupError) {
            warnings.push(`File size chart sementara belum terhapus: ${cleanupError.message}`);
          }
        }
      } else {
        savedSizeChartUrl = nextSizeChartUrl;
        const oldPath = product.size_chart_image
          ? imagePathForProduct(product.size_chart_image, productId)
          : null;
        if (oldPath && oldPath !== imagePathForProduct(nextSizeChartUrl ?? "", productId)) {
          oldStoragePaths.push(oldPath);
        }
      }
    }

    if (!removedImages.length || warnings.every((warning) => !warning.startsWith("Sebagian foto lama"))) {
      oldStoragePaths.push(
        ...removedImages.flatMap((image) =>
          [image.image_url, image.thumbnail_url]
            .map((url) => (url ? imagePathForProduct(url, productId) : null))
            .filter((path): path is string => path !== null),
        ),
      );
    }
    const distinctOldPaths = [...new Set(oldStoragePaths)];
    if (distinctOldPaths.length) {
      const { error } = await client.storage
        .from(PRODUCT_IMAGES_BUCKET)
        .remove(distinctOldPaths);
      if (error) warnings.push(`Data tersimpan, tetapi sebagian file lama gagal dibersihkan: ${error.message}`);
    }

    try {
      revalidatePath("/admin/products");
      revalidatePath("/");
      revalidatePath("/katalog");
      revalidatePath("/produk/[slug]", "page");
    } catch (error) {
      warnings.push(`Foto tersimpan, tetapi cache halaman belum diperbarui: ${errorText(error, "kesalahan tidak diketahui")}`);
    }

    return {
      savedImages: normalizedRows.map((image) => ({
        clientId: image.clientId,
        id: image.id,
        imageUrl: image.imageUrl,
        thumbnailUrl: image.thumbnailUrl,
      })),
      sizeChartUrl: savedSizeChartUrl,
      warnings,
    };
  } catch (error) {
    if (!(error instanceof Error)) {
      console.error("Failed to save product images:", error);
    }
    return { error: errorText(error, "Foto produk belum berhasil disimpan.") };
  }
}

export async function deleteProductAction(id: string) {
  if (!id) return { error: "Produk tidak ditemukan." };
  const client = await createClient();
  const { data: product, error: productError } = await client
    .from("products")
    .select("size_chart_image")
    .eq("id", id)
    .maybeSingle();
  if (productError) return { error: productError.message };
  if (!product) return { error: "Produk tidak ditemukan atau sudah dihapus." };

  const { data: images, error: imagesError } = await client
    .from("product_images")
    .select("image_url,thumbnail_url")
    .eq("product_id", id);
  if (imagesError) return { error: imagesError.message };
  const { error: deleteError } = await client.from("products").delete().eq("id", id);
  if (deleteError) return { error: deleteError.message };

  try {
    revalidatePath("/admin/products");
    revalidatePath("/admin/inquiries");
    revalidatePath("/");
    revalidatePath("/katalog");
  } catch (error) {
    console.error("Failed to revalidate deleted product:", error);
  }

  const storagePaths = [
    ...(images ?? []).flatMap((image) =>
      [image.image_url, image.thumbnail_url]
        .map((url) => (url ? productImageStoragePath(url) : null))
        .filter((path): path is string => path !== null),
    ),
    product.size_chart_image
      ? productImageStoragePath(product.size_chart_image)
      : null,
  ].filter((path): path is string => path !== null);
  if (storagePaths.length) {
    const { error } = await client.storage
      .from(PRODUCT_IMAGES_BUCKET)
      .remove(storagePaths);
    if (error) {
      return {
        success: true,
        warning: `Produk berhasil dihapus, tetapi file gambarnya gagal dibersihkan: ${error.message}`,
      };
    }
  }
  return { success: true };
}
