"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Product } from "@/types/database";
import { formatPrice } from "@/lib/format";
import { createClient } from "@/lib/supabase/client";

export function ProductDetail({ product }: { product: Product }) {
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(null);
  const trackedProductId = useRef<string | null>(null);
  const variants = product.variants?.filter((variant) => variant.is_active) ?? [];
  const selectedVariant = variants.find((variant) => variant.id === selectedVariantId);
  const images = product.images
    ?.filter((image) => !selectedVariantId || image.variant_id === selectedVariantId)
    .sort((a, b) => a.sort_order - b.sort_order) ?? [];
  const displayedImages = images.length ? images : product.images?.sort((a, b) => a.sort_order - b.sort_order) ?? [];

  const trackInquiry = useCallback(async (variantId: string | null) => {
    const supabase = createClient();
    const { error } = await supabase.from("inquiries").insert({
      product_id: product.id,
      variant_id: variantId,
    });
    if (error) console.error("Failed to record product inquiry:", error.message);
  }, [product.id]);

  useEffect(() => {
    if (trackedProductId.current === product.id) return;
    trackedProductId.current = product.id;
    void trackInquiry(null);
  }, [product.id, trackInquiry]);

  return (
    <section className="container grid gap-10 py-12 md:grid-cols-[1.15fr_.85fr] md:py-16">
      <div className="grid gap-3">
        {displayedImages.map((image) => (
          <div key={image.id} className="relative aspect-[4/5] overflow-hidden rounded-lg bg-brand-cream">
            <Image src={image.image_url} alt={product.name} fill sizes="(max-width: 768px) 100vw, 55vw" className="object-cover" />
          </div>
        ))}
        {!displayedImages.length && <div className="aspect-[4/5] rounded-lg bg-brand-cream" />}
      </div>

      <div className="md:sticky md:top-24 md:self-start">
        <p className="text-sm font-semibold uppercase tracking-wide text-brand-slate/70">{product.category?.name}</p>
        <h1 className="mt-2 text-5xl font-semibold uppercase text-brand-navy">{product.name}</h1>
        <p className="mt-4 text-xl font-semibold">{formatPrice(selectedVariant?.price ?? product.base_price)}</p>
        {product.description && <p className="mt-6 leading-7 text-brand-slate">{product.description}</p>}
        {product.material && <p className="mt-4 text-sm"><strong>Material:</strong> {product.material}</p>}

        {variants.length > 0 && (
          <fieldset className="mt-8">
            <legend className="mb-3 text-sm font-semibold">Pilih warna dan ukuran</legend>
            <div className="flex flex-wrap gap-2">
              {variants.map((variant) => (
                <button
                  key={variant.id}
                  type="button"
                  onClick={() => { setSelectedVariantId(variant.id); void trackInquiry(variant.id); }}
                  className={`rounded-full border px-4 py-2 text-sm ${selectedVariantId === variant.id ? "border-brand-navy bg-brand-navy text-white" : "border-border bg-card"}`}
                >
                  <span className="mr-2 inline-block size-3 rounded-full border" style={{ backgroundColor: variant.color_hex ?? undefined }} />
                  {variant.color_name} / {variant.size}
                </button>
              ))}
            </div>
          </fieldset>
        )}

        {selectedVariant && (
          <p className="mt-5 text-sm font-semibold capitalize">
            Status: {selectedVariant.stock_status === "preorder" ? "Pre-order" : selectedVariant.stock_status === "out_of_stock" ? "Out of stock" : "Ready"}
          </p>
        )}
        {product.size_chart_image && (
          <div className="mt-8">
            <h2 className="text-lg font-semibold">Size chart</h2>
            <div className="relative mt-3 aspect-[4/3] overflow-hidden rounded-lg bg-brand-cream">
              <Image
                src={product.size_chart_image}
                alt={`Size chart untuk ${product.name}`}
                fill
                sizes="(max-width: 768px) 100vw, 40vw"
                className="object-contain"
              />
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
