import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ProductDetail } from "@/components/catalog/product-detail";
import { getProductBySlug, getStoreSettings } from "@/lib/services/catalog.service";

type ProductPageProps = { params: Promise<{ slug: string }> };

export const instant = false;

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  return product ? { title: product.name, description: product.description ?? undefined } : {};
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { slug } = await params;
  const [product, settings] = await Promise.all([
    getProductBySlug(slug),
    getStoreSettings(),
  ]);
  if (!product) notFound();
  return <ProductDetail product={product} whatsappNumber={settings?.whatsapp_number ?? null} />;
}
