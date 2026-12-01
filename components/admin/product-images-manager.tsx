"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { ProductImage } from "@/types/database";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { createClient } from "@/lib/supabase/client";
import {
  PRODUCT_IMAGES_BUCKET,
  productImageStoragePath,
  safeImagePath,
} from "@/lib/supabase/storage";

type ProductImagesManagerProps = {
  images: ProductImage[];
  productId: string;
  productName: string;
  saveSizeChart: (imageUrl: string | null) => Promise<void>;
  sizeChartImage: string | null;
};

const imageExtensions: Record<string, string> = {
  "image/avif": "avif",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};
const maxFileSize = 5 * 1024 * 1024;
const maxUploadCount = 8;

export function ProductImagesManager({
  images,
  productId,
  productName,
  saveSizeChart,
  sizeChartImage,
}: ProductImagesManagerProps) {
  const router = useRouter();
  const galleryInput = useRef<HTMLInputElement>(null);
  const sizeChartInput = useRef<HTMLInputElement>(null);
  const [sortValues, setSortValues] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const sortedImages = [...images].sort(
    (first, second) => first.sort_order - second.sort_order,
  );

  function validateImage(file: File) {
    if (!imageExtensions[file.type]) {
      throw new Error("Gunakan file JPG, PNG, WebP, atau AVIF.");
    }
    if (file.size > maxFileSize) {
      throw new Error("Ukuran setiap gambar maksimal 5 MB.");
    }
  }

  function clearFeedback() {
    setMessage(null);
    setErrorMessage(null);
  }

  async function uploadGallery(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    clearFeedback();
    const files = Array.from(galleryInput.current?.files ?? []);
    if (!files.length) {
      setErrorMessage("Pilih satu atau beberapa gambar terlebih dahulu.");
      return;
    }
    if (files.length > maxUploadCount) {
      setErrorMessage(`Maksimal ${maxUploadCount} gambar untuk setiap upload.`);
      return;
    }
    try {
      files.forEach(validateImage);
    } catch (validationError) {
      setErrorMessage(
        validationError instanceof Error ? validationError.message : "File gambar tidak valid.",
      );
      return;
    }

    setBusy(true);
    const supabase = createClient();
    const uploadedPaths: string[] = [];
    try {
      const { data: userData, error: userError } = await supabase.auth.getUser();
      if (userError) throw userError;
      if (!userData.user) throw new Error("Sesi admin tidak ditemukan.");

      const nextOrder = Math.max(-1, ...images.map((image) => image.sort_order)) + 1;
      const shouldSetPrimary = !images.some((image) => image.is_primary);
      const imageRows = [];
      for (const [index, file] of files.entries()) {
        const path = `${productId}/${safeImagePath(`product.${imageExtensions[file.type]}`)}`;
        const { error: uploadError } = await supabase.storage
          .from(PRODUCT_IMAGES_BUCKET)
          .upload(path, file, {
            cacheControl: "3600",
            contentType: file.type,
            upsert: false,
          });
        if (uploadError) throw uploadError;
        uploadedPaths.push(path);
        imageRows.push({
          product_id: productId,
          image_url: supabase.storage.from(PRODUCT_IMAGES_BUCKET).getPublicUrl(path).data.publicUrl,
          is_primary: shouldSetPrimary && index === 0,
          sort_order: nextOrder + index,
          created_by: userData.user.id,
        });
      }

      const { error: insertError } = await supabase
        .from("product_images")
        .insert(imageRows);
      if (insertError) throw insertError;

      setMessage(`${files.length} gambar berhasil diunggah.`);
      if (galleryInput.current) galleryInput.current.value = "";
      router.refresh();
    } catch (uploadError) {
      if (uploadedPaths.length) {
        const { error: cleanupError } = await supabase.storage
          .from(PRODUCT_IMAGES_BUCKET)
          .remove(uploadedPaths);
        if (cleanupError) {
          console.error("Failed to clean up uploaded product images:", cleanupError.message);
        }
      }
      setErrorMessage(
        uploadError instanceof Error ? uploadError.message : "Gagal mengunggah gambar.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function setPrimaryImage(imageId: string) {
    clearFeedback();
    setBusy(true);
    const supabase = createClient();
    try {
      const { error: setPrimaryError } = await supabase
        .from("product_images")
        .update({ is_primary: true })
        .eq("id", imageId);
      if (setPrimaryError) throw setPrimaryError;

      const { error: clearPrimaryError } = await supabase
        .from("product_images")
        .update({ is_primary: false })
        .eq("product_id", productId)
        .neq("id", imageId);
      if (clearPrimaryError) throw clearPrimaryError;

      setMessage("Gambar utama produk berhasil diperbarui.");
      router.refresh();
    } catch (updateError) {
      setErrorMessage(
        updateError instanceof Error ? updateError.message : "Gagal mengubah gambar utama.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function saveImageOrder(imageId: string) {
    clearFeedback();
    const value = Number(sortValues[imageId]);
    if (!Number.isSafeInteger(value)) {
      setErrorMessage("Urutan gambar harus berupa bilangan bulat.");
      return;
    }
    setBusy(true);
    const supabase = createClient();
    const { error: updateError } = await supabase
      .from("product_images")
      .update({ sort_order: value })
      .eq("id", imageId);
    if (updateError) {
      setErrorMessage(updateError.message);
    } else {
      setMessage("Urutan gambar berhasil diperbarui.");
      router.refresh();
    }
    setBusy(false);
  }

  async function deleteGalleryImage(image: ProductImage) {
    clearFeedback();
    setBusy(true);
    const supabase = createClient();
    const { error: deleteError } = await supabase
      .from("product_images")
      .delete()
      .eq("id", image.id);
    if (deleteError) {
      setErrorMessage(deleteError.message);
      setBusy(false);
      return;
    }

    const storagePath = productImageStoragePath(image.image_url);
    if (storagePath) {
      const { error: storageError } = await supabase.storage
        .from(PRODUCT_IMAGES_BUCKET)
        .remove([storagePath]);
      if (storageError) {
        console.error("Failed to delete product image from storage:", storageError.message);
        setErrorMessage(`Data gambar terhapus, tetapi file storage gagal dihapus: ${storageError.message}`);
      } else {
        setMessage("Gambar berhasil dihapus.");
      }
    } else {
      setMessage("Data gambar berhasil dihapus.");
    }
    router.refresh();
    setBusy(false);
  }

  async function uploadSizeChart(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    clearFeedback();
    const file = sizeChartInput.current?.files?.[0];
    if (!file) {
      setErrorMessage("Pilih file size chart terlebih dahulu.");
      return;
    }
    try {
      validateImage(file);
    } catch (validationError) {
      setErrorMessage(
        validationError instanceof Error ? validationError.message : "File size chart tidak valid.",
      );
      return;
    }

    setBusy(true);
    const supabase = createClient();
    const path = `${productId}/size-chart-${safeImagePath(`chart.${imageExtensions[file.type]}`)}`;
    try {
      const { error: uploadError } = await supabase.storage
        .from(PRODUCT_IMAGES_BUCKET)
        .upload(path, file, {
          cacheControl: "3600",
          contentType: file.type,
          upsert: false,
        });
      if (uploadError) throw uploadError;
      const imageUrl = supabase.storage.from(PRODUCT_IMAGES_BUCKET).getPublicUrl(path).data.publicUrl;
      try {
        await saveSizeChart(imageUrl);
      } catch (saveError) {
        const { error: cleanupError } = await supabase.storage
          .from(PRODUCT_IMAGES_BUCKET)
          .remove([path]);
        if (cleanupError) {
          console.error("Failed to clean up size chart upload:", cleanupError.message);
        }
        throw saveError;
      }
      setMessage("Size chart berhasil diunggah.");
      if (sizeChartInput.current) sizeChartInput.current.value = "";
      const previousPath = sizeChartImage
        ? productImageStoragePath(sizeChartImage)
        : null;
      if (previousPath) {
        const { error: cleanupError } = await supabase.storage
          .from(PRODUCT_IMAGES_BUCKET)
          .remove([previousPath]);
        if (cleanupError) {
          console.error("Failed to remove replaced size chart:", cleanupError.message);
          setErrorMessage(`Size chart baru tersimpan, tetapi file lama gagal dihapus: ${cleanupError.message}`);
        }
      }
      router.refresh();
    } catch (uploadError) {
      setErrorMessage(
        uploadError instanceof Error ? uploadError.message : "Gagal mengunggah size chart.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function deleteSizeChart() {
    clearFeedback();
    if (!sizeChartImage) return;
    setBusy(true);
    const supabase = createClient();
    try {
      await saveSizeChart(null);
      const storagePath = productImageStoragePath(sizeChartImage);
      if (storagePath) {
        const { error: storageError } = await supabase.storage
          .from(PRODUCT_IMAGES_BUCKET)
          .remove([storagePath]);
        if (storageError) {
          console.error("Failed to delete size chart from storage:", storageError.message);
          setErrorMessage(`Size chart dihapus dari produk, tetapi file storage gagal dihapus: ${storageError.message}`);
          router.refresh();
          return;
        }
      }
      setMessage("Size chart berhasil dihapus.");
      router.refresh();
    } catch (deleteError) {
      setErrorMessage(
        deleteError instanceof Error ? deleteError.message : "Gagal menghapus size chart.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="border-brand-soft-blue/70 shadow-sm">
      <CardHeader>
        <CardTitle className="text-xl text-brand-navy">Gambar produk</CardTitle>
        <CardDescription>
          Unggah beberapa gambar sekaligus. JPG, PNG, WebP, atau AVIF; maksimal 5 MB per file.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-7">
        <form onSubmit={uploadGallery} className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <label className="grid flex-1 gap-2 text-sm font-medium">
            Pilih gambar galeri
            <Input
              ref={galleryInput}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              multiple
              disabled={busy}
              className="h-auto min-h-10 file:mr-3 file:rounded-md file:border-0 file:bg-brand-cream file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-brand-navy"
            />
          </label>
          <Button type="submit" disabled={busy}>
            {busy ? "Memproses..." : "Unggah gambar"}
          </Button>
        </form>

        {message && <p role="status" className="text-sm font-medium text-brand-sage">{message}</p>}
        {errorMessage && <p role="alert" className="text-sm font-medium text-destructive">{errorMessage}</p>}

        {sortedImages.length ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {sortedImages.map((image) => (
              <article key={image.id} className="overflow-hidden rounded-xl border border-border bg-white">
                <div className="relative aspect-[4/3] bg-brand-cream">
                  <Image
                    src={image.image_url}
                    alt={`${productName} ${image.is_primary ? "gambar utama" : "gambar galeri"}`}
                    fill
                    unoptimized
                    sizes="(max-width: 640px) 100vw, 33vw"
                    className="object-cover"
                  />
                </div>
                <div className="space-y-3 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-xs text-muted-foreground">
                      {image.is_primary ? "Gambar utama" : "Gambar galeri"}
                    </p>
                    <span className="rounded-full bg-brand-cream px-2.5 py-1 text-xs font-semibold text-brand-navy">
                      Urutan {image.sort_order}
                    </span>
                  </div>
                  <div className="flex items-end gap-2">
                    <label className="grid flex-1 gap-1 text-xs font-medium">
                      Urutan tampil
                      <Input
                        type="number"
                        step={1}
                        value={sortValues[image.id] ?? String(image.sort_order)}
                        onChange={(event) =>
                          setSortValues((current) => ({
                            ...current,
                            [image.id]: event.target.value,
                          }))
                        }
                        className="h-8"
                      />
                    </label>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={busy}
                      onClick={() => void saveImageOrder(image.id)}
                    >
                      Simpan
                    </Button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {!image.is_primary && (
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        disabled={busy}
                        onClick={() => void setPrimaryImage(image.id)}
                      >
                        Jadikan utama
                      </Button>
                    )}
                    <Button
                      type="button"
                      size="sm"
                      variant="destructive"
                      disabled={busy}
                      onClick={() => void deleteGalleryImage(image)}
                    >
                      Hapus
                    </Button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <p className="rounded-lg bg-brand-cream px-4 py-8 text-center text-sm text-brand-slate">
            Belum ada gambar galeri untuk produk ini.
          </p>
        )}

        <section className="border-t border-border pt-6">
          <div className="grid gap-5 md:grid-cols-[1fr_auto] md:items-end">
            <div>
              <h3 className="font-semibold text-brand-navy">Size chart</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Gambar size chart disimpan pada kolom size chart produk.
              </p>
              {sizeChartImage && (
                <div className="relative mt-3 aspect-[4/3] max-w-xs overflow-hidden rounded-lg bg-brand-cream">
                  <Image
                    src={sizeChartImage}
                    alt={`Size chart ${productName}`}
                    fill
                    unoptimized
                    sizes="320px"
                    className="object-contain"
                  />
                </div>
              )}
            </div>
            <div className="space-y-2">
              <form onSubmit={uploadSizeChart} className="flex flex-wrap items-center gap-2">
                <Input
                  ref={sizeChartInput}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  disabled={busy}
                  className="h-auto min-h-9 w-full sm:max-w-xs file:mr-3 file:rounded-md file:border-0 file:bg-brand-cream file:px-3 file:py-1.5 file:text-xs file:font-semibold"
                  aria-label="Pilih gambar size chart"
                />
                <Button type="submit" size="sm" variant="outline" disabled={busy}>
                  Unggah size chart
                </Button>
              </form>
              {sizeChartImage && (
                <Button
                  type="button"
                  size="sm"
                  variant="destructive"
                  disabled={busy}
                  onClick={() => void deleteSizeChart()}
                >
                  Hapus size chart
                </Button>
              )}
            </div>
          </div>
        </section>
      </CardContent>
    </Card>
  );
}
