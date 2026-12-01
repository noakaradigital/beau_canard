export const PRODUCT_IMAGES_BUCKET = "product-images";

export function safeImagePath(fileName: string) {
  const extension = fileName.split(".").pop()?.toLowerCase() ?? "jpg";
  const baseName = fileName
    .replace(/\.[^/.]+$/, "")
    .normalize("NFKD")
    .replace(/[^a-zA-Z0-9-_]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);

  return `${baseName || "product"}-${crypto.randomUUID()}.${extension}`;
}

export function productImageStoragePath(imageUrl: string) {
  const projectUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "");
  const prefix = `${projectUrl}/storage/v1/object/public/${PRODUCT_IMAGES_BUCKET}/`;
  if (!projectUrl || !imageUrl.startsWith(prefix)) return null;
  return decodeURIComponent(imageUrl.slice(prefix.length));
}
