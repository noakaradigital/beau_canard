import { createClient } from "@/lib/supabase/server";
import type { Category, Product, StoreSettings } from "@/types/database";

const productSelection =
  "id,category_id,name,slug,description,material,base_price,size_chart_image,is_active,is_featured,badge_text,wholesale_price,wholesale_min_qty,created_at,category:categories(id,name,slug,description),variants:product_variants(id,product_id,color_name,color_hex,size,price,stock,stock_status,is_active),images:product_images(id,product_id,variant_id,image_url,thumbnail_url,is_primary,sort_order)";

const storeSettingsSelection =
  "id,store_name,logo_url,tagline,hero_title,hero_subtitle,hero_image_url,whatsapp_number,whatsapp_wholesale_text,instagram_url,shopee_url,tiktok_url,address,timezone,created_at";

export async function getStoreSettings() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("store_settings")
    .select(storeSettingsSelection)
    .eq("id", 1)
    .maybeSingle();

  if (error) throw error;
  return data as StoreSettings | null;
}

export async function getActiveCategories() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("categories")
    .select("id,name,slug,description")
    .order("name");

  if (error) throw error;
  return (data ?? []) as Category[];
}

export async function getCatalogProducts(
  categorySlug?: string,
  search?: string,
  stockStatus?: string,
  minPrice?: number,
  maxPrice?: number,
  sort?: string,
  limit?: number,
) {
  const supabase = await createClient();
  const sortColumn =
    sort === "price-asc" || sort === "price-desc"
      ? "base_price"
      : sort === "name"
        ? "name"
        : "created_at";
  let query = supabase
    .from("products")
    .select(productSelection)
    .eq("is_active", true)
    .order(sortColumn, { ascending: sort === "price-asc" || sort === "name" });

  if (search?.trim()) {
    query = query.ilike("name", `%${search.trim()}%`);
  }
  if (categorySlug) {
    const { data: category, error: categoryError } = await supabase
      .from("categories")
      .select("id")
      .eq("slug", categorySlug)
      .maybeSingle();
    if (categoryError) throw categoryError;
    if (!category) return [];
    query = query.eq("category_id", category.id);
  }
  if (minPrice !== undefined) query = query.gte("base_price", minPrice);
  if (maxPrice !== undefined) query = query.lte("base_price", maxPrice);
  if (limit) query = query.limit(limit);

  const { data, error } = await query;
  if (error) throw error;
  const products = (data ?? []) as unknown as Product[];
  if (!stockStatus) return products;
  return products.filter((product) =>
    product.variants?.some(
      (variant) =>
        variant.is_active &&
        (stockStatus === "preorder"
          ? variant.stock_status === "preorder" || variant.stock_status === "pre_order"
          : variant.stock_status === stockStatus),
    ),
  );
}

export async function getLandingProducts(limit = 4) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("products")
    .select(productSelection)
    .eq("is_active", true)
    .eq("is_featured", true)
    .order("name")
    .limit(limit);

  if (error) throw error;
  return (data ?? []) as unknown as Product[];
}

export async function getProductBySlug(slug: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("products")
    .select(productSelection)
    .eq("slug", slug)
    .eq("is_active", true)
    .maybeSingle();

  if (error) throw error;
  return data as unknown as Product | null;
}
