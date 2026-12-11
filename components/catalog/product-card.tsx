"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ProductImagePlaceholder } from "@/components/catalog/image-placeholder";
import { formatPrice } from "@/lib/format";
import type { Product } from "@/types/database";

export function ProductCard({ product }: { product: Product }) {
  const images = [...(product.images ?? [])].sort(
    (first, second) => first.sort_order - second.sort_order,
  );
  const [selectedImageId, setSelectedImageId] = useState<string | null>(
    images.find((image) => image.is_primary)?.id ?? images[0]?.id ?? null,
  );
  const activeVariants = product.variants?.filter((variant) => variant.is_active) ?? [];
  const colorOptions = Array.from(
    new Map(
      activeVariants
        .filter((variant) => variant.color_hex)
        .map((variant) => [variant.color_hex!, variant.color_name]),
    ).entries(),
  );
  const totalStock = activeVariants.reduce((total, variant) => total + variant.stock, 0);
  const normalizedBadge = product.badge_text?.toLocaleLowerCase("id") ?? "";
  const badgeTone = normalizedBadge.includes("promo") || normalizedBadge.includes("diskon")
    ? "bg-brand-pastel-gold text-brand-navy"
    : "bg-brand-cloud-blue text-brand-navy";
  const stockTone = !activeVariants.length
    ? "bg-brand-cream text-brand-slate"
    : "bg-brand-cloud-blue/65 text-brand-navy";
  const stockLabel = totalStock > 0
    ? `Stok: ${totalStock} pcs`
    : activeVariants.length ? "Habis" : "Stok belum tersedia";
  const selectedImage =
    images.find((image) => image.id === selectedImageId) ?? images[0];
  const selectedImageIndex = selectedImage
    ? images.findIndex((image) => image.id === selectedImage.id)
    : -1;

  return (
    <article className="group min-w-0 overflow-hidden rounded-xl border border-border bg-card transition-all duration-300 hover:-translate-y-1 hover:shadow-soft motion-reduce:transition-none motion-reduce:transform-none">
      <div className="relative aspect-[4/3] overflow-hidden bg-brand-cream">
        <Link
          href={`/produk/${product.slug}`}
          className="absolute inset-0 block"
          aria-label={`Lihat detail ${product.name}`}
        >
          {selectedImage ? (
            <Image
              key={selectedImage.id}
              src={selectedImage.thumbnail_url || selectedImage.image_url}
              alt={`${product.name}, foto ${selectedImageIndex + 1}`}
              fill
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
              className="object-cover transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:transform-none"
            />
          ) : (
            <ProductImagePlaceholder alt={`Gambar ${product.name} belum tersedia`} />
          )}
        </Link>
        {product.badge_text && (
          <span className={`absolute left-2 top-2 rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wide ${badgeTone}`}>
            {product.badge_text}
          </span>
        )}
        {images.length > 1 && (
          <span className="absolute right-2 top-2 rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-semibold text-brand-navy shadow-sm">
            {selectedImageIndex + 1}/{images.length}
          </span>
        )}
      </div>

      {images.length > 1 && (
        <div className="border-b border-border/70 px-3 py-2">
          <div className="flex items-center justify-between gap-2 text-[10px]">
            <span className="font-semibold text-brand-slate">Pilih foto produk</span>
            <span className="text-brand-slate/70">{images.length} foto</span>
          </div>
          <ul className="mt-2 flex gap-1.5 overflow-x-auto pb-1" aria-label={`Foto ${product.name}`}>
            {images.map((image, index) => (
              <li key={image.id} className="shrink-0">
                <button
                  type="button"
                  onClick={() => setSelectedImageId(image.id)}
                  aria-label={`Tampilkan foto ${index + 1} ${product.name}`}
                  aria-pressed={selectedImage?.id === image.id}
                  className={`relative size-11 overflow-hidden rounded-md border-2 bg-brand-cream transition-colors ${selectedImage?.id === image.id ? "border-brand-cornflower-blue" : "border-transparent"}`}
                >
                  <Image
                    src={image.thumbnail_url || image.image_url}
                    alt=""
                    fill
                    sizes="44px"
                    className="object-cover"
                  />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="p-4">
        <p className="text-[10px] font-semibold uppercase tracking-wide text-brand-slate/70">
          {product.category?.name}
        </p>
        <h2 className="mt-1 font-heading text-lg font-semibold uppercase text-brand-navy">
          {product.name}
        </h2>
        <p className="mt-2 text-sm font-semibold text-brand-navy">
          {formatPrice(product.base_price)}
        </p>
        <div className="mt-1 flex min-h-5 items-center justify-between gap-2">
          <p className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${stockTone}`}>{stockLabel}</p>
          {colorOptions.length > 0 && (
            <ul className="flex items-center gap-1" aria-label="Warna tersedia">
              {colorOptions.slice(0, 5).map(([colorHex, colorName]) => (
                <li key={colorHex}>
                  <span
                    className="block size-4 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(30,49,67,0.22)]"
                    style={{ backgroundColor: colorHex }}
                    title={colorName}
                    aria-label={colorName}
                  />
                </li>
              ))}
              {colorOptions.length > 5 && (
                <li className="text-[10px] text-brand-slate">+{colorOptions.length - 5}</li>
              )}
            </ul>
          )}
        </div>
        {product.wholesale_price != null && product.wholesale_min_qty != null && (
          <p className="mt-3 rounded-lg bg-brand-cream px-3 py-2 text-xs font-medium text-brand-navy">
            Grosir {formatPrice(product.wholesale_price)} · mulai {product.wholesale_min_qty} pcs
          </p>
        )}
        <Link
          href={`/produk/${product.slug}`}
          className="mt-4 flex min-h-10 items-center justify-center rounded-full bg-primary px-3 text-center text-xs font-bold text-primary-foreground transition-colors hover:bg-primary/90"
        >
          Lihat detail &amp; semua foto <span aria-hidden="true" className="ml-1">→</span>
        </Link>
      </div>
    </article>
  );
}
