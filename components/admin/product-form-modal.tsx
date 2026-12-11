"use client";

import Image from "next/image";
import { ChevronLeft, ChevronRight, Plus, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { Product, ProductImage, ProductVariant, StockStatus } from "@/types/database";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LoadingIndicator } from "@/components/ui/loading-indicator";
import { CurrencyInput } from "@/components/ui/currency-input";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { QuickAddSelect } from "@/components/admin/quick-add-select";
import { useAdminToast, useAdminToastAfterNavigation } from "@/components/admin/admin-toast-provider";
import { createClient } from "@/lib/supabase/client";
import {
  PRODUCT_IMAGES_BUCKET,
  safeImagePath,
} from "@/lib/supabase/storage";

type CategoryOption = {
  id: string;
  name: string;
};
type SupplierOption = {
  id: string;
  name: string;
};

type VariantDraft = {
  clientId: string;
  databaseId: string | null;
  colorName: string;
  colorHex: string;
  size: string;
  price: string;
  initialStock: string;
  stockStatus: StockStatus;
};

type GalleryDraft = {
  clientId: string;
  databaseId: string | null;
  imageUrl: string;
  thumbnailUrl: string;
  previewUrl: string;
  file?: File;
  variantClientId: string | null;
};

export type ProductSaveResult = {
  productId?: string;
  slug?: string;
  variantIds?: Record<string, string>;
  error?: string;
  fieldErrors?: Record<string, string>;
};

export type ProductImagesSaveResult = {
  warnings?: string[];
  error?: string;
  savedImages?: {
    clientId: string;
    id: string;
    imageUrl: string;
    thumbnailUrl: string;
  }[];
  sizeChartUrl?: string | null;
};

type ProductFormModalProps = {
  initialData: Product | null;
  categories: CategoryOption[];
  suppliers: SupplierOption[];
  variants: ProductVariant[];
  images: ProductImage[];
  saveProduct: (formData: FormData) => Promise<ProductSaveResult>;
  saveProductImages: (
    productId: string,
    images: string,
    sizeChartAction: "keep" | "replace" | "delete",
    sizeChartUrl: string | null,
  ) => Promise<ProductImagesSaveResult>;
};

const acceptedImageTypes = new Set([
  "image/avif",
  "image/jpeg",
  "image/png",
  "image/webp",
]);

function createEmptyVariant(clientId: string): VariantDraft {
  return {
    clientId,
    databaseId: null,
    colorName: "",
    colorHex: "",
    size: "",
    price: "",
    initialStock: "",
    stockStatus: "ready",
  };
}

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

function webpFile(blob: File, prefix: string) {
  const baseName = blob.name.replace(/\.[^.]+$/, "") || "product-image";
  return new File([blob], `${prefix}_${baseName}.webp`, { type: "image/webp" });
}

export function ProductFormModal({
  initialData,
  categories,
  suppliers,
  variants: initialVariants,
  images: initialImages,
  saveProduct,
  saveProductImages,
}: ProductFormModalProps) {
  const router = useRouter();
  const showToast = useAdminToast();
  const showToastAfterNavigation = useAdminToastAfterNavigation();
  const formRef = useRef<HTMLFormElement>(null);
  const galleryRef = useRef<GalleryDraft[]>([]);
  const [variants, setVariants] = useState<VariantDraft[]>(() =>
    initialVariants.length
      ? initialVariants.map((variant) => ({
          clientId: variant.id,
          databaseId: variant.id,
          colorName: variant.color_name,
          colorHex: variant.color_hex ?? "",
          size: variant.size,
          price: variant.price === null ? "" : String(variant.price),
          initialStock: "",
          stockStatus: variant.stock_status === "pre_order" ? "preorder" : variant.stock_status,
        }))
      : [createEmptyVariant("initial-variant")],
  );
  const [gallery, setGallery] = useState<GalleryDraft[]>(() =>
    [...initialImages]
      .sort((first, second) => first.sort_order - second.sort_order)
      .map((image) => ({
        clientId: image.id,
        databaseId: image.id,
        imageUrl: image.image_url,
        thumbnailUrl: image.thumbnail_url ?? image.image_url,
        previewUrl: image.thumbnail_url ?? image.image_url,
        variantClientId: image.variant_id,
      })),
  );
  const [sizeChartFile, setSizeChartFile] = useState<File | null>(null);
  const [sizeChartPreview, setSizeChartPreview] = useState<string | null>(
    initialData?.size_chart_image ?? null,
  );
  const [sizeChartRemoved, setSizeChartRemoved] = useState(false);
  const [savedProductId, setSavedProductId] = useState(initialData?.id ?? "");
  const [savedSlug, setSavedSlug] = useState(initialData?.slug ?? "");
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [warningMessage, setWarningMessage] = useState<string | null>(null);

  galleryRef.current = gallery;

  useEffect(
    () => () => {
      for (const image of galleryRef.current) {
        if (image.file && image.previewUrl.startsWith("blob:")) {
          URL.revokeObjectURL(image.previewUrl);
        }
      }
    },
    [],
  );

  useEffect(() => {
    if (!sizeChartPreview?.startsWith("blob:")) return;
    return () => URL.revokeObjectURL(sizeChartPreview);
  }, [sizeChartPreview]);

  function updateVariant(clientId: string, changes: Partial<VariantDraft>) {
    setVariants((current) =>
      current.map((variant) =>
        variant.clientId === clientId ? { ...variant, ...changes } : variant,
      ),
    );
  }

  function addVariant() {
    setVariants((current) => [...current, createEmptyVariant(crypto.randomUUID())]);
  }

  function removeVariant(clientId: string) {
    setVariants((current) => {
      const remaining = current.filter((variant) => variant.clientId !== clientId);
      return remaining.length ? remaining : [createEmptyVariant(crypto.randomUUID())];
    });
    setGallery((current) =>
      current.map((image) =>
        image.variantClientId === clientId
          ? { ...image, variantClientId: null }
          : image,
      ),
    );
  }

  function addImages(files: FileList | null) {
    if (!files?.length) return;
    const selectedFiles = Array.from(files);
    const invalidFile = selectedFiles.find((file) => !acceptedImageTypes.has(file.type));
    if (invalidFile) {
      setErrorMessage("Gunakan file JPG, PNG, WebP, atau AVIF.");
      showToast("error", "Gunakan file JPG, PNG, WebP, atau AVIF.");
      return;
    }

    setErrorMessage(null);
    setGallery((current) => [
      ...current,
      ...selectedFiles.map((file) => ({
        clientId: crypto.randomUUID(),
        databaseId: crypto.randomUUID(),
        imageUrl: "",
        thumbnailUrl: "",
        previewUrl: URL.createObjectURL(file),
        file,
        variantClientId: null,
      })),
    ]);
  }

  function removeImage(clientId: string) {
    const image = gallery.find((item) => item.clientId === clientId);
    if (image?.file && image.previewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(image.previewUrl);
    }
    setGallery((current) => current.filter((item) => item.clientId !== clientId));
  }

  function moveImage(index: number, direction: -1 | 1) {
    setGallery((current) => {
      const nextIndex = index + direction;
      if (nextIndex < 0 || nextIndex >= current.length) return current;
      const reordered = [...current];
      [reordered[index], reordered[nextIndex]] = [reordered[nextIndex], reordered[index]];
      return reordered;
    });
  }

  function setSizeChart(file?: File) {
    setSizeChartFile(file ?? null);
    setSizeChartRemoved(false);
    setSizeChartPreview(file ? URL.createObjectURL(file) : initialData?.size_chart_image ?? null);
  }

  function applySavedVariantIds(ids: Record<string, string> | undefined) {
    if (!ids) return;
    setVariants((current) =>
      current.map((variant) => ({
        ...variant,
        databaseId: ids[variant.clientId] ?? variant.databaseId,
      })),
    );
  }

  async function uploadCompressedImage(
    supabase: ReturnType<typeof createClient>,
    productId: string,
    file: File,
    prefix: string,
    maxWidthOrHeight: number,
    uploadedPaths: string[],
  ) {
    const { default: imageCompression } = await import("browser-image-compression");
    const compressed = await imageCompression(file, {
      fileType: "image/webp",
      initialQuality: 0.82,
      maxSizeMB: maxWidthOrHeight === 1200 ? 1.5 : 0.35,
      maxWidthOrHeight,
      useWebWorker: true,
    });
    const uploadFile = webpFile(compressed, prefix);
    const path = `${productId}/${safeImagePath(uploadFile.name)}`;
    const { error } = await supabase.storage
      .from(PRODUCT_IMAGES_BUCKET)
      .upload(path, uploadFile, {
        cacheControl: "3600",
        contentType: "image/webp",
        upsert: false,
      });
    if (error) throw error;
    uploadedPaths.push(path);
    return supabase.storage.from(PRODUCT_IMAGES_BUCKET).getPublicUrl(path).data.publicUrl;
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setErrorMessage(null);
    setFieldErrors({});
    setWarningMessage(null);
    setProgress("Menyimpan informasi produk dan pilihan...");

    const formData = new FormData(event.currentTarget);
    if (savedProductId) formData.set("id", savedProductId);
    if (savedSlug) formData.set("slug", savedSlug);
    let saveResult: ProductSaveResult;
    try {
      saveResult = await saveProduct(formData);
    } catch (error) {
      const message = getErrorMessage(error, "Produk belum berhasil disimpan.");
      setErrorMessage(message);
      showToast("error", message);
      setProgress(null);
      setBusy(false);
      return;
    }

    applySavedVariantIds(saveResult.variantIds);
    if (saveResult.productId) setSavedProductId(saveResult.productId);
    if (saveResult.slug) setSavedSlug(saveResult.slug);
    if (saveResult.error || !saveResult.productId) {
      const message = saveResult.error ?? "Produk belum berhasil disimpan.";
      setFieldErrors(saveResult.fieldErrors ?? {});
      setErrorMessage(message);
      showToast("error", message);
      setProgress(null);
      setBusy(false);
      return;
    }

    const productId = saveResult.productId;
    const variantIds = saveResult.variantIds ?? {};
    const uploadedPaths: string[] = [];

    try {
      const supabase = createClient();
      const { data: userData, error: userError } = await supabase.auth.getUser();
      if (userError) throw userError;
      if (!userData.user) throw new Error("Sesi admin tidak ditemukan.");

      setProgress("Mengompres dan mengunggah foto...");
      const galleryRows = [];
      for (const image of gallery) {
        const variantId = image.variantClientId
          ? variantIds[image.variantClientId]
          : null;
        if (image.variantClientId && !variantId) {
          throw new Error("Tautan foto ke varian tidak valid. Pilih ulang variannya.");
        }

        if (image.file) {
          if (!image.databaseId) {
            throw new Error("Foto baru belum memiliki identitas. Pilih ulang foto tersebut.");
          }
          const imageUrl = await uploadCompressedImage(
            supabase,
            productId,
            image.file,
            "full",
            1200,
            uploadedPaths,
          );
          const thumbnailUrl = await uploadCompressedImage(
            supabase,
            productId,
            image.file,
            "thumb",
            400,
            uploadedPaths,
          );
          galleryRows.push({
            clientId: image.clientId,
            id: image.databaseId,
            image_url: imageUrl,
            thumbnail_url: thumbnailUrl,
            variant_id: variantId,
          });
        } else if (image.databaseId) {
          galleryRows.push({
            clientId: image.clientId,
            id: image.databaseId,
            image_url: image.imageUrl,
            thumbnail_url: image.thumbnailUrl,
            variant_id: variantId,
          });
        }
      }

      let sizeChartUrl: string | null = null;
      const sizeChartAction = sizeChartRemoved
        ? "delete"
        : sizeChartFile
          ? "replace"
          : "keep";
      if (sizeChartFile) {
        setProgress("Mengompres dan mengunggah size chart...");
        sizeChartUrl = await uploadCompressedImage(
          supabase,
          productId,
          sizeChartFile,
          "size-chart",
          1200,
          uploadedPaths,
        );
      }

      setProgress("Menyimpan urutan dan tautan foto...");
      const imagesResult = await saveProductImages(
        productId,
        JSON.stringify(galleryRows),
        sizeChartAction,
        sizeChartUrl,
      );
      if (imagesResult.error) throw new Error(imagesResult.error);

      if (imagesResult.savedImages) {
        for (const image of gallery) {
          if (image.file && image.previewUrl.startsWith("blob:")) {
            URL.revokeObjectURL(image.previewUrl);
          }
        }
        setGallery(
          imagesResult.savedImages.map((image) => {
            const previousImage = gallery.find((item) => item.clientId === image.clientId);
            return {
              clientId: image.clientId,
              databaseId: image.id,
              imageUrl: image.imageUrl,
              thumbnailUrl: image.thumbnailUrl,
              previewUrl: image.thumbnailUrl || image.imageUrl,
              variantClientId: previousImage?.variantClientId ?? null,
            };
          }),
        );
      }
      if (imagesResult.sizeChartUrl !== undefined) {
        setSizeChartPreview(imagesResult.sizeChartUrl);
        setSizeChartFile(null);
        setSizeChartRemoved(false);
      }
      if (imagesResult.warnings?.length) {
        setWarningMessage(imagesResult.warnings.join(" "));
      }
      setProgress(null);
      setBusy(false);
      showToastAfterNavigation(
        "/admin/products",
        imagesResult.warnings?.length ? "warning" : "success",
        imagesResult.warnings?.filter(Boolean).join(" ") || (initialData ? "Produk berhasil diperbarui." : "Produk berhasil ditambahkan."),
      );
      router.replace("/admin/products");
    } catch (error) {
      let cleanupMessage = "";
      if (uploadedPaths.length) {
        const supabase = createClient();
        const { error: cleanupError } = await supabase.storage
          .from(PRODUCT_IMAGES_BUCKET)
          .remove(uploadedPaths);
        if (cleanupError) {
          console.error("Failed to clean up unfinished product image uploads:", cleanupError.message);
          cleanupMessage = ` File sementara juga gagal dibersihkan: ${cleanupError.message}`;
        }
      }
      setErrorMessage(
        `${getErrorMessage(error, "Foto produk belum berhasil disimpan.")}${cleanupMessage}`,
      );
      showToast(
        "error",
        `${getErrorMessage(error, "Foto produk belum berhasil disimpan.")}${cleanupMessage}`,
      );
      setProgress(null);
      setBusy(false);
    }
  }

  function handleInvalid(event: React.FormEvent<HTMLFormElement>) {
    const target = event.target;
    if (!(target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement)) return;
    const message = target.validationMessage || "Periksa kembali kolom ini.";
    const fieldName = target.dataset.fieldName || target.name;
    if (fieldName) {
      setFieldErrors((current) => ({ ...current, [fieldName]: message }));
    }
    showToast("error", message);
  }

  const validVariantOptions = variants
    .filter((variant) => variant.colorName.trim() && variant.size.trim())
    .map((variant) => ({
      value: variant.clientId,
      label: `${variant.colorName} · ${variant.size}`,
    }));

  return (
    <form ref={formRef} onSubmit={handleSubmit} onInvalidCapture={handleInvalid} className="space-y-6">
      {initialData && <input type="hidden" name="id" value={initialData.id} />}
      {initialData && <input type="hidden" name="slug" value={initialData.slug} />}

      <fieldset disabled={busy} className="min-w-0 space-y-6 border-0 p-0">
      <section className="space-y-4">
        <div>
          <h3 className="font-semibold text-brand-navy">1. Informasi produk</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Link produk dibuat otomatis dari nama produk.
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <label className="grid gap-2 text-sm font-medium">
            Nama produk
            <Input
              name="name"
              required
              maxLength={200}
              defaultValue={initialData?.name ?? ""}
              placeholder="Contoh: Kemeja linen"
              aria-invalid={Boolean(fieldErrors.name)}
            />
            {fieldErrors.name && <FieldError message={fieldErrors.name} />}
          </label>

          <div className="grid gap-2 text-sm font-medium">
            <label htmlFor="product-category">Kategori (opsional)</label>
            <QuickAddSelect
              id="product-category"
              name="category_id"
              kind="category"
              label="Kategori"
              placeholder="Tanpa kategori"
              searchPlaceholder="Cari kategori..."
              options={[
                ...categories.map((category) => ({
                  value: category.id,
                  label: category.name,
                })),
              ]}
              value={initialData?.category_id ?? ""}
              emptyLabel="Tanpa kategori"
            />
          </div>

          <div className="grid gap-2 text-sm font-medium">
            <label htmlFor="product-supplier">Supplier utama (opsional)</label>
            <QuickAddSelect
              id="product-supplier"
              name="supplier_id"
              kind="supplier"
              label="Supplier"
              placeholder="Tanpa supplier"
              searchPlaceholder="Cari supplier..."
              value={initialData?.supplier_id ?? ""}
              emptyLabel="Tanpa supplier"
              options={suppliers.map((supplier) => ({
                value: supplier.id,
                label: supplier.name,
              }))}
            />
          </div>

          <label className="grid gap-2 text-sm font-medium">
            Harga produk
            <CurrencyInput
              name="base_price"
              required
              defaultValue={initialData?.base_price ?? ""}
              placeholder="Contoh: 150.000"
              aria-invalid={Boolean(fieldErrors.base_price)}
            />
            {fieldErrors.base_price && <FieldError message={fieldErrors.base_price} />}
          </label>

          <label className="grid gap-2 text-sm font-medium">
            Harga grosir (opsional)
            <CurrencyInput
              name="wholesale_price"
              defaultValue={initialData?.wholesale_price ?? ""}
              placeholder="Kosongkan jika tidak ada"
              aria-invalid={Boolean(fieldErrors.wholesale_price)}
            />
            {fieldErrors.wholesale_price && <FieldError message={fieldErrors.wholesale_price} />}
          </label>

          <label className="grid gap-2 text-sm font-medium">
            Minimal jumlah grosir (opsional)
            <Input
              name="wholesale_min_qty"
              type="number"
              min={1}
              step={1}
              defaultValue={initialData?.wholesale_min_qty ?? ""}
              placeholder="Contoh: 12 pcs"
              aria-invalid={Boolean(fieldErrors.wholesale_min_qty)}
            />
            {fieldErrors.wholesale_min_qty && <FieldError message={fieldErrors.wholesale_min_qty} />}
          </label>

          <label className="grid gap-2 text-sm font-medium">
            Bahan (opsional)
            <Input
              name="material"
              maxLength={100}
              defaultValue={initialData?.material ?? ""}
              placeholder="Contoh: Katun"
            />
          </label>

          <label className="grid gap-2 text-sm font-medium md:col-span-2">
            Deskripsi singkat (opsional)
            <textarea
              name="description"
              defaultValue={initialData?.description ?? ""}
              placeholder="Ceritakan bahan, model, atau keunggulan produk."
              className="min-h-24 rounded-md border border-brand-slate/40 bg-card px-3 py-2 text-sm text-brand-navy placeholder:text-brand-slate/70 outline-none focus-visible:ring-2 focus-visible:ring-brand-navy/40"
            />
          </label>

          <div className="grid gap-2 text-sm font-medium md:col-span-2">
            <span>Size chart (opsional)</span>
            {sizeChartPreview ? (
              <div className="flex flex-col gap-3 rounded-lg border border-border p-3 sm:flex-row sm:items-center">
                <div className="relative aspect-[4/3] w-full overflow-hidden rounded-md bg-brand-cream sm:w-44">
                  <Image
                    src={sizeChartPreview}
                    alt={`Preview size chart ${initialData?.name ?? "produk"}`}
                    fill
                    unoptimized
                    sizes="176px"
                    className="object-contain"
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  <label className="inline-flex min-h-9 cursor-pointer items-center rounded-md border border-border px-3 text-sm font-semibold text-brand-navy hover:bg-brand-cream">
                    Ganti gambar
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/avif"
                      className="sr-only"
                      onChange={(event) => {
                        setSizeChart(event.currentTarget.files?.[0]);
                        event.currentTarget.value = "";
                      }}
                    />
                  </label>
                  <Button
                    type="button"
                    size="sm"
                    variant="destructive"
                    onClick={() => {
                      setSizeChartFile(null);
                      setSizeChartPreview(null);
                      setSizeChartRemoved(true);
                    }}
                  >
                    Hapus size chart
                  </Button>
                </div>
              </div>
            ) : (
              <label className="flex min-h-11 cursor-pointer items-center rounded-md border border-dashed border-border px-3 text-sm font-normal text-muted-foreground hover:bg-brand-cream/50">
                Pilih gambar size chart
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  className="sr-only"
                  onChange={(event) => {
                    setSizeChart(event.currentTarget.files?.[0]);
                    event.currentTarget.value = "";
                  }}
                />
              </label>
            )}
            <p className="text-xs font-normal text-muted-foreground">
              Gambar akan dikompres ke WebP sebelum disimpan.
            </p>
          </div>
        </div>
      </section>

      <section className="space-y-4 border-t border-border pt-5">
        <div>
          <h3 className="font-semibold text-brand-navy">2. Pilihan warna dan ukuran</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Satu baris adalah satu kombinasi, misalnya Hitam ukuran M. Baris kosong akan dilewati.
          </p>
          {fieldErrors.variants && <FieldError message={fieldErrors.variants} />}
        </div>

        <div className="space-y-3">
          {variants.map((variant, index) => (
            <div
              key={variant.clientId}
              className="grid gap-3 rounded-lg bg-brand-cream/60 p-3 sm:grid-cols-2 lg:grid-cols-3"
            >
              <div className="flex items-center justify-between gap-3 sm:col-span-2 lg:col-span-3">
                <p className="text-sm font-semibold text-brand-navy">Pilihan {index + 1}</p>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  aria-label={`Hapus pilihan ${index + 1}`}
                  onClick={() => removeVariant(variant.clientId)}
                >
                  <Trash2 className="mr-1 size-4" />
                  Hapus
                </Button>
              </div>

              <input type="hidden" name="variant_client_id" value={variant.clientId} />
              <input type="hidden" name="variant_id" value={variant.databaseId ?? ""} />
              <label className="grid gap-2 text-sm font-medium">
                Warna
                <Input
                  name="variant_color_name"
                  maxLength={50}
                  value={variant.colorName}
                  onChange={(event) =>
                    updateVariant(variant.clientId, { colorName: event.target.value })
                  }
                  placeholder="Contoh: Hitam"
                />
              </label>
              <label className="grid gap-2 text-sm font-medium">
                Ukuran
                <Input
                  name="variant_size"
                  maxLength={20}
                  value={variant.size}
                  onChange={(event) =>
                    updateVariant(variant.clientId, { size: event.target.value })
                  }
                  placeholder="Contoh: M"
                />
              </label>
              <label className="grid gap-2 text-sm font-medium">
                Kode warna (opsional)
                <span className="flex items-center gap-2">
                  <input
                    type="color"
                    aria-label={`Pilih kode warna untuk pilihan ${index + 1}`}
                    value={/^#[\da-f]{6}$/i.test(variant.colorHex) ? variant.colorHex : "#ffffff"}
                    onChange={(event) =>
                      updateVariant(variant.clientId, { colorHex: event.target.value })
                    }
                    className="size-10 shrink-0 cursor-pointer rounded-md border border-brand-slate/40 bg-card p-1"
                  />
                  <Input
                    name="variant_color_hex"
                    maxLength={7}
                    value={variant.colorHex}
                    onChange={(event) =>
                      updateVariant(variant.clientId, { colorHex: event.target.value })
                    }
                    placeholder="#FFFFFF"
                  />
                </span>
              </label>
              <label className="grid gap-2 text-sm font-medium">
                Harga khusus (opsional)
                <CurrencyInput
                  name="variant_price"
                  value={variant.price}
                  onValueChange={(value) =>
                    updateVariant(variant.clientId, { price: value })
                  }
                  placeholder="Pakai harga produk"
                />
              </label>
              <input type="hidden" name="variant_initial_stock" value={initialData ? "0" : variant.initialStock} />
              <div className="grid content-start gap-2 text-sm font-medium">
                {initialData ? "Stok saat ini" : "Stok awal (opsional)"}
                {initialData ? (
                  <span className="inline-flex w-fit rounded-full bg-brand-sage/20 px-3 py-1 text-xs font-semibold text-brand-navy">
                    {variant.databaseId
                      ? `${initialVariants.find((item) => item.id === variant.databaseId)?.stock ?? 0} pcs`
                      : "0 pcs"}
                  </span>
                ) : (
                  <Input
                    type="number"
                    name={`initial-stock-${variant.clientId}`}
                    min={0}
                    max={2147483647}
                    step={1}
                    value={variant.initialStock}
                    onChange={(event) => updateVariant(variant.clientId, { initialStock: event.target.value })}
                    placeholder="0"
                  />
                )}
              </div>
            </div>
          ))}
        </div>

        <Button type="button" variant="outline" onClick={addVariant}>
          <Plus className="mr-2 size-4" />
          Tambah pilihan warna/ukuran
        </Button>
        <p className="text-xs text-muted-foreground">
          Stok yang sudah ada dikelola melalui menu Barang Masuk atau Barang Keluar. Stok awal saat membuat produk dicatat sebagai inbound otomatis.
        </p>
      </section>

      <section className="space-y-4 border-t border-border pt-5">
        <div>
          <h3 className="font-semibold text-brand-navy">3. Foto produk</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Foto pertama menjadi foto utama. Urutkan dan tautkan foto ke pilihan yang sesuai.
          </p>
        </div>
        <label className="flex min-h-12 cursor-pointer items-center justify-center rounded-lg border border-dashed border-border px-4 text-center text-sm font-semibold text-brand-navy transition-colors hover:bg-brand-cream/60">
          Pilih satu atau beberapa foto
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            multiple
            className="sr-only"
            onChange={(event) => {
              addImages(event.currentTarget.files);
              event.currentTarget.value = "";
            }}
          />
        </label>

        {gallery.length ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {gallery.map((image, index) => (
              <article
                key={image.clientId}
                className="overflow-hidden rounded-xl border border-border bg-background"
              >
                <div className="relative aspect-[4/3] bg-brand-cream">
                  <Image
                    src={image.previewUrl}
                    alt={`${initialData?.name ?? "Produk"} foto ${index + 1}`}
                    fill
                    unoptimized
                    sizes="(max-width: 640px) 100vw, 33vw"
                    className="object-contain"
                  />
                  {index === 0 && (
                    <span className="absolute left-2 top-2 rounded-full bg-brand-navy px-2.5 py-1 text-xs font-semibold text-white">
                      Utama
                    </span>
                  )}
                  <span className="absolute right-2 top-2 rounded-full bg-card/90 px-2.5 py-1 text-xs font-semibold text-brand-navy">
                    Foto {index + 1}
                  </span>
                </div>
                <div className="space-y-3 p-3">
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={index === 0}
                      aria-label={`Geser foto ${index + 1} ke kiri`}
                      onClick={() => moveImage(index, -1)}
                    >
                      <ChevronLeft className="size-4" />
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={index === gallery.length - 1}
                      aria-label={`Geser foto ${index + 1} ke kanan`}
                      onClick={() => moveImage(index, 1)}
                    >
                      <ChevronRight className="size-4" />
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="destructive"
                      className="ml-auto"
                      aria-label={`Hapus foto ${index + 1}`}
                      onClick={() => removeImage(image.clientId)}
                    >
                      <Trash2 className="mr-1 size-4" />
                      Hapus
                    </Button>
                  </div>

                  <div className="grid gap-2 text-sm font-medium">
                    <label htmlFor={`image-variant-${image.clientId}`}>
                      Tautkan ke pilihan (opsional)
                    </label>
                    <SearchableSelect
                      id={`image-variant-${image.clientId}`}
                      ariaLabel={`Tautkan foto ${index + 1} ke pilihan`}
                      placeholder="Umum / Semua pilihan"
                      searchPlaceholder="Cari warna atau ukuran..."
                      value={image.variantClientId ?? ""}
                      onValueChange={(value) =>
                        setGallery((current) =>
                          current.map((item) =>
                            item.clientId === image.clientId
                              ? { ...item, variantClientId: value || null }
                              : item,
                          ),
                        )
                      }
                      options={[
                        { value: "", label: "Umum / Semua pilihan" },
                        ...validVariantOptions,
                      ]}
                    />
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <p className="rounded-lg bg-brand-cream px-4 py-8 text-center text-sm text-brand-slate">
            Belum ada foto produk. Tambahkan foto agar produk tampil lebih menarik.
          </p>
        )}
        <p className="text-xs text-muted-foreground">
          Foto akan dikompres ke WebP (foto utama maksimal 1200 px, thumbnail 400 px).
        </p>
      </section>

      <section className="space-y-4 border-t border-border pt-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:gap-6">
          <label className="flex items-center gap-2 text-sm font-medium">
            <input
              name="is_active"
              type="checkbox"
              defaultChecked={initialData?.is_active ?? true}
              className="size-4 accent-brand-navy"
            />
            Tampilkan di katalog dan beranda
          </label>
          <label className="flex items-center gap-2 text-sm font-medium">
            <input
              name="is_featured"
              type="checkbox"
              defaultChecked={initialData?.is_featured ?? false}
              className="size-4 accent-brand-navy"
            />
            Jadikan produk unggulan
          </label>
        </div>
      </section>
      </fieldset>

      {progress && <p role="status" className="text-sm font-medium text-brand-slate">{progress}</p>}
      {errorMessage && <p role="alert" className="text-sm font-medium text-destructive">{errorMessage}</p>}
      {warningMessage && <p role="status" className="text-sm font-medium text-brand-plum">{warningMessage}</p>}

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button
          type="button"
          variant="outline"
          disabled={busy}
          onClick={() => router.replace("/admin/products")}
        >
          Batal
        </Button>
        <Button type="submit" disabled={busy}>
          {busy
            ? <LoadingIndicator label="Menyimpan..." />
            : initialData || savedProductId
              ? "Simpan perubahan"
              : "Simpan produk"}
        </Button>
      </div>
    </form>
  );
}

function FieldError({ message }: { message: string }) {
  return <span role="alert" className="text-xs font-medium text-destructive">{message}</span>;
}
