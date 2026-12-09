import { notFound } from "next/navigation";
import { ProductDetail } from "@/components/catalog/product-detail";
import { getProductBySlug, getStoreSettings } from "@/lib/services/catalog.service";

type ProductModalProps = { params: Promise<{ slug: string }> };

export const instant = false;

export default async function ProductModal({ params }: ProductModalProps) {
  const { slug } = await params;
  const [product, settings] = await Promise.all([
    getProductBySlug(slug),
    getStoreSettings(),
  ]);
  if (!product) notFound();

  return (
    <ProductDetail
      product={product}
      whatsappNumber={settings?.whatsapp_number ?? null}
      isModal
    />
  );
}
