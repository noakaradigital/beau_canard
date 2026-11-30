import Image from "next/image";
import Link from "next/link";
import type { Product } from "@/types/database";
import { formatPrice } from "@/lib/format";

export function ProductCard({ product }: { product: Product }) {
  const primaryImage = product.images?.find((image) => image.is_primary) ?? product.images?.[0];
  const minimumVariantPrice = product.variants?.length
    ? Math.min(...product.variants.map((variant) => variant.variant_price ?? product.base_price))
    : product.base_price;

  return (
    <article className="group min-w-0">
      <Link href={`/shop/${product.slug}`} className="block">
        <div className="relative aspect-[4/5] overflow-hidden rounded-lg bg-brand-cream">
          {primaryImage ? (
            <Image
              src={primaryImage.image_url}
              alt={primaryImage.alt_text ?? product.name}
              fill
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
              className="object-cover transition-transform duration-500 group-hover:scale-[1.02]"
            />
          ) : (
            <div className="grid h-full place-items-center text-brand-slate/60">No image</div>
          )}
        </div>
        <div className="pt-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-brand-slate/70">
            {product.category?.name}
          </p>
          <h2 className="mt-1 font-heading text-xl font-semibold uppercase text-brand-navy">
            {product.name}
          </h2>
          <p className="mt-1 font-body text-sm font-semibold">
            {formatPrice(minimumVariantPrice)}
          </p>
        </div>
      </Link>
    </article>
  );
}
