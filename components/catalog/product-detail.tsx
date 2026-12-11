"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type { Product, ProductImage, StockStatus } from "@/types/database";
import { formatPrice } from "@/lib/format";
import { createClient } from "@/lib/supabase/client";
import { ProductImagePlaceholder } from "@/components/catalog/image-placeholder";
import { SocialIcon } from "@/components/ui/social-icon";

function isPreorder(status: StockStatus) {
  return status === "preorder" || status === "pre_order";
}

function stockLabel(status: StockStatus, stock: number) {
  if (stock <= 0 || status === "out_of_stock") return "Habis";
  return isPreorder(status) ? `Pre-Order · Stok: ${stock} pcs` : `Stok: ${stock} pcs`;
}

export function ProductDetail({
  product,
  whatsappNumber,
  isModal = false,
}: {
  product: Product;
  whatsappNumber: string | null;
  isModal?: boolean;
}) {
  const router = useRouter();
  const variants = useMemo(
    () => product.variants?.filter((variant) => variant.is_active) ?? [],
    [product.variants],
  );
  const initialVariant =
    variants.find((variant) => variant.stock > 0 && variant.stock_status !== "out_of_stock") ?? variants[0];
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(
    initialVariant?.id ?? null,
  );
  const [selectedImageId, setSelectedImageId] = useState<string | null>(null);
  const [sizeChartOpen, setSizeChartOpen] = useState(false);
  const [inquiryError, setInquiryError] = useState<string | null>(null);
  const selectedVariant = variants.find((variant) => variant.id === selectedVariantId);
  const selectedStockTone = "bg-brand-cloud-blue/65 text-brand-navy";
  const selectedColorName = selectedVariant?.color_name;
  const normalizedBadge = product.badge_text?.toLocaleLowerCase("id") ?? "";
  const badgeTone = normalizedBadge.includes("promo") || normalizedBadge.includes("diskon")
    ? "bg-brand-pastel-gold text-brand-navy"
    : "bg-brand-cloud-blue text-brand-navy";
  const colorOptions = useMemo(
    () =>
      Array.from(
        new Map(
          variants.map((variant) => [
            variant.color_name,
              { name: variant.color_name, hex: variant.color_hex },
          ]),
        ).values(),
      ),
    [variants],
  );
  const sizesForColor = variants.filter(
    (variant) => variant.color_name === selectedColorName,
  );
  const galleryImages: ProductImage[] = [...(product.images ?? [])].sort(
    (first, second) => first.sort_order - second.sort_order,
  );
  const selectedImage =
    galleryImages.find((image) => image.id === selectedImageId) ?? galleryImages[0];
  const selectedImageIndex = selectedImage
    ? galleryImages.findIndex((image) => image.id === selectedImage.id)
    : -1;
  const normalizedWhatsappNumber = whatsappNumber?.replace(/\D/g, "");
  const canOrder =
    (!variants.length || !!selectedVariant) &&
    (!variants.length || (selectedVariant?.stock ?? 0) > 0) &&
    selectedVariant?.stock_status !== "out_of_stock" &&
    !!normalizedWhatsappNumber;

  useEffect(() => {
    if (!isModal) return;
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      if (sizeChartOpen) {
        setSizeChartOpen(false);
        return;
      }
      router.back();
    }
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [isModal, router, sizeChartOpen]);

  function imageForVariant(variantId: string) {
    const variant = variants.find((item) => item.id === variantId);
    if (!variant) return undefined;
    const colorVariantIds = new Set(
      variants
        .filter((item) => item.color_name === variant.color_name)
        .map((item) => item.id),
    );
    return (
      galleryImages.find((image) => image.variant_id === variant.id) ??
      galleryImages.find((image) => image.variant_id && colorVariantIds.has(image.variant_id)) ??
      galleryImages.find((image) => image.variant_id === null)
    );
  }

  function chooseVariant(variantId: string) {
    setSelectedVariantId(variantId);
    const matchingImage = imageForVariant(variantId);
    if (matchingImage) setSelectedImageId(matchingImage.id);
  }

  function chooseImage(image: ProductImage) {
    setSelectedImageId(image.id);
    if (image.variant_id && variants.some((variant) => variant.id === image.variant_id)) {
      setSelectedVariantId(image.variant_id);
    }
  }

  function chooseColor(colorName: string) {
    const colorVariants = variants.filter((variant) => variant.color_name === colorName);
    const nextVariant =
      colorVariants.find((variant) => variant.stock > 0 && variant.stock_status === "ready") ??
      colorVariants.find((variant) => variant.stock > 0 && variant.stock_status !== "out_of_stock") ??
      colorVariants[0];
    if (nextVariant) chooseVariant(nextVariant.id);
  }

  function moveGalleryImage(direction: -1 | 1) {
    if (galleryImages.length < 2) return;
    const nextIndex =
      (selectedImageIndex + direction + galleryImages.length) % galleryImages.length;
    chooseImage(galleryImages[nextIndex]);
  }

  async function recordInquiry(variantId: string | null) {
    const supabase = createClient();
    const { error } = await supabase.from("inquiries").insert({
      product_id: product.id,
      variant_id: variantId,
      view_count: 1,
    });
    if (error) {
      console.error("Failed to record product inquiry:", error.message);
      setInquiryError("Minat belum berhasil dicatat. Anda tetap dapat melanjutkan pemesanan.");
    } else {
      setInquiryError(null);
    }
  }

  function orderOnWhatsApp() {
    if (!canOrder || !normalizedWhatsappNumber) return;
    const variantDetails = selectedVariant
      ? `\nWarna: ${selectedVariant.color_name}\nUkuran: ${selectedVariant.size}`
      : "";
    const message = `Halo, saya ingin memesan:\nProduk: ${product.name}${variantDetails}\nLink: ${window.location.href}`;
    window.open(
      `https://wa.me/${normalizedWhatsappNumber}?text=${encodeURIComponent(message)}`,
      "_blank",
      "noopener,noreferrer",
    );
    void recordInquiry(selectedVariant?.id ?? null);
  }

  return (
    <section
      className={
        isModal
          ? "fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-brand-navy/70 p-3 sm:p-6 md:items-center"
          : "container py-12 md:py-16"
      }
      role={isModal ? "dialog" : undefined}
      aria-modal={isModal || undefined}
      aria-label={isModal ? `Detail ${product.name}` : undefined}
      tabIndex={isModal ? -1 : undefined}
      onMouseDown={(event) => {
        if (isModal && event.target === event.currentTarget) router.back();
      }}
    >
      <div
        className={
          isModal
            ? "relative grid w-full max-w-6xl gap-6 rounded-2xl bg-card p-4 shadow-soft sm:p-6 md:max-h-[calc(100vh-3rem)] md:grid-cols-[1.15fr_.85fr] md:overflow-y-auto"
            : "grid gap-10 md:grid-cols-[1.15fr_.85fr]"
        }
      >
        {isModal ? (
          <button
            type="button"
            aria-label="Tutup detail produk"
            onClick={() => router.back()}
            className="absolute right-3 top-3 z-20 grid size-10 place-items-center rounded-full border border-border bg-card text-brand-navy transition-colors hover:bg-muted"
          >
            <X className="size-5" />
          </button>
        ) : (
          <Link
            href="/katalog"
            className="text-sm font-semibold text-brand-navy underline underline-offset-4 md:col-span-2"
          >
            Kembali ke katalog
          </Link>
        )}

        <div className="min-w-0">
          <div className="relative aspect-[4/3] overflow-hidden rounded-lg bg-brand-cream">
            {selectedImage ? (
              <Image
                key={selectedImage.id}
                src={selectedImage.image_url}
                alt={`${product.name}${selectedVariant ? ` - ${selectedVariant.color_name}` : ""}`}
                fill
                priority
                sizes="(max-width: 768px) 100vw, 55vw"
                className={`${isModal ? "object-contain" : "object-cover"} motion-safe:animate-in motion-safe:fade-in motion-safe:duration-300`}
              />
            ) : (
              <ProductImagePlaceholder alt={`Gambar ${product.name} belum tersedia`} />
            )}
            {galleryImages.length > 1 && (
              <>
                <span className="absolute right-3 top-3 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-brand-navy shadow-sm">
                  {selectedImageIndex + 1}/{galleryImages.length}
                </span>
                <button
                  type="button"
                  onClick={() => moveGalleryImage(-1)}
                  aria-label="Foto sebelumnya"
                  className="absolute left-3 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-card/90 text-brand-navy shadow-soft transition-transform hover:scale-105 motion-reduce:transform-none"
                >
                  <ChevronLeft className="size-5" />
                </button>
                <button
                  type="button"
                  onClick={() => moveGalleryImage(1)}
                  aria-label="Foto berikutnya"
                  className="absolute right-3 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-card/90 text-brand-navy shadow-soft transition-transform hover:scale-105 motion-reduce:transform-none"
                >
                  <ChevronRight className="size-5" />
                </button>
              </>
            )}
          </div>
          {galleryImages.length > 1 && (
            <div className="mt-3">
              <div className="flex items-center justify-between gap-3 text-xs">
                <p className="font-semibold text-brand-navy">Pilih foto produk</p>
                <p className="text-brand-slate">{galleryImages.length} foto</p>
              </div>
              <ul className="mt-2 flex gap-2 overflow-x-auto pb-2" aria-label={`Foto ${product.name}`}>
                {galleryImages.map((image, index) => (
                  <li key={image.id} className="shrink-0">
                    <button
                      type="button"
                      onClick={() => chooseImage(image)}
                      aria-label={`Tampilkan foto ${index + 1} ${product.name}`}
                      aria-pressed={selectedImage?.id === image.id}
                      className={`relative size-16 overflow-hidden rounded-lg border-2 bg-brand-cream sm:size-20 ${selectedImage?.id === image.id ? "border-brand-cornflower-blue" : "border-transparent"}`}
                    >
                      <Image
                        src={image.thumbnail_url || image.image_url}
                        alt=""
                        fill
                        sizes="80px"
                        className="object-cover"
                      />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className={isModal ? "min-w-0 md:overflow-y-auto md:pr-2" : "min-w-0 md:sticky md:top-24 md:self-start"}>
          <p className="text-xs font-semibold uppercase tracking-wide text-brand-slate/70">
            {product.category?.name}
          </p>
          <h1 className="mt-2 pr-10 font-heading text-3xl font-semibold uppercase text-brand-navy sm:text-4xl">
            {product.name}
          </h1>
          {product.badge_text && (
            <span className={`mt-3 inline-block rounded-full px-3 py-2 text-xs font-bold uppercase tracking-wide ${badgeTone}`}>
              {product.badge_text}
            </span>
          )}
          <p className="mt-4 text-2xl font-semibold text-brand-navy">
            {formatPrice(selectedVariant?.price ?? product.base_price)}
          </p>
          {product.material && (
            <p className="mt-3 text-sm text-brand-slate">
              <strong className="text-brand-navy">Material:</strong> {product.material}
            </p>
          )}

          {variants.length > 0 && (
            <fieldset className="mt-6">
              <legend className="mb-3 text-sm font-semibold text-brand-navy">Warna</legend>
              <div className="flex flex-wrap gap-2">
                {colorOptions.map((color) => (
                  <button
                    key={color.name}
                    type="button"
                    onClick={() => chooseColor(color.name)}
                    aria-pressed={selectedColorName === color.name}
                    className={`inline-flex items-center gap-2 rounded-full border px-3 py-2 text-sm transition-colors ${selectedColorName === color.name ? "border-brand-cornflower-blue bg-brand-cornflower-blue/20" : "border-border bg-card hover:bg-brand-cream"}`}
                  >
                    <span
                      aria-hidden="true"
                      className="size-4 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(30,49,67,0.22)]"
                      style={{ backgroundColor: color.hex ?? "#FFFFFF" }}
                    />
                    {color.name}
                  </button>
                ))}
              </div>

              <div className="mt-5">
                <p className="mb-3 text-sm font-semibold text-brand-navy">Ukuran</p>
                <div className="flex flex-wrap gap-2">
                  {sizesForColor.map((variant) => (
                    <button
                      key={variant.id}
                      type="button"
                      onClick={() => chooseVariant(variant.id)}
                      aria-pressed={selectedVariantId === variant.id}
                      className={`rounded-full border px-3 py-2 text-sm transition-colors ${selectedVariantId === variant.id ? "border-brand-cornflower-blue bg-brand-cornflower-blue/25 text-brand-navy" : "border-border bg-card text-brand-navy hover:bg-brand-cream"}`}
                    >
                      {variant.size}
                      <span className="ml-2 text-xs opacity-80">{stockLabel(variant.stock_status, variant.stock)}</span>
                    </button>
                  ))}
                </div>
              </div>
            </fieldset>
          )}

          {selectedVariant && (
            <p className={`mt-4 inline-flex rounded-full px-3 py-1.5 text-sm font-bold ${selectedStockTone}`}>
              {stockLabel(selectedVariant.stock_status, selectedVariant.stock)}
            </p>
          )}
          {product.description && (
            <p className="mt-4 leading-7 text-brand-slate">{product.description}</p>
          )}
          {product.wholesale_price != null && product.wholesale_min_qty != null && (
            <div className="mt-5 rounded-xl bg-brand-cream px-4 py-3 text-sm text-brand-navy">
              Harga grosir <strong>{formatPrice(product.wholesale_price)}</strong> mulai{" "}
              <strong>{product.wholesale_min_qty} pcs</strong>.
            </div>
          )}
          {product.size_chart_image && (
            <>
              <button
                type="button"
                onClick={() => setSizeChartOpen(true)}
                className="mt-5 text-sm font-semibold text-brand-navy underline underline-offset-4"
              >
                Lihat Size Chart
              </button>
              {sizeChartOpen && (
                <div
                  className="fixed inset-0 z-[60] grid place-items-center bg-brand-navy/70 p-4"
                  role="dialog"
                  aria-modal="true"
                  aria-label={`Size chart ${product.name}`}
                >
                  <button
                    type="button"
                    aria-label="Tutup size chart"
                    className="absolute inset-0 cursor-default"
                    onClick={() => setSizeChartOpen(false)}
                  />
                  <div className="relative z-10 w-full max-w-3xl rounded-2xl bg-card p-4 shadow-soft">
                    <div className="mb-3 flex items-center justify-between gap-4">
                      <h2 className="text-lg font-semibold text-brand-navy">Size Chart</h2>
                      <button
                        type="button"
                        onClick={() => setSizeChartOpen(false)}
                        className="rounded-full px-3 py-1 text-sm font-semibold text-brand-navy hover:bg-muted"
                      >
                        Tutup
                      </button>
                    </div>
                    <div className="relative aspect-[4/3] max-h-[75vh] overflow-hidden rounded-lg bg-brand-cream">
                      <Image
                        src={product.size_chart_image}
                        alt={`Panduan ukuran ${product.name}`}
                        fill
                        sizes="(max-width: 768px) 100vw, 768px"
                        className="object-contain"
                      />
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          <button
            type="button"
            onClick={orderOnWhatsApp}
            disabled={!canOrder}
            className="mt-6 inline-flex min-h-11 w-full items-center justify-center rounded-full bg-[#25D366] px-6 text-sm font-bold text-brand-navy transition-colors hover:bg-[#20C45A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-navy focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <SocialIcon name="whatsapp" className="mr-2 size-5" />
            Pesan via WhatsApp
          </button>
          {!normalizedWhatsappNumber && (
            <p className="mt-2 text-sm text-brand-slate">Kontak WhatsApp toko belum tersedia.</p>
          )}
          {inquiryError && <p role="status" className="mt-3 text-sm text-destructive">{inquiryError}</p>}
        </div>
      </div>
    </section>
  );
}
