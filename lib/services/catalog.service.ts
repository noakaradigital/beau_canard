import { createClient } from "@/lib/supabase/server";
import type { Category, Product } from "@/types/database";

export async function getActiveCategories() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("categories")
    .select("id,name,slug,description,created_at,updated_at,created_by,products!inner(id)")
    .eq("products.is_active", true)
    .order("name");

  if (error) throw error;
  return (data ?? []) as Category[];
}

export async function getCatalogProducts(categorySlug?: string, search?: string) {
  const supabase = await createClient();
  let query = supabase
    .from("products")
    .select(
      "id,category_id,name,slug,description,material,base_price,size_chart_image,is_active,created_at,category:categories(id,name,slug,description,created_at,updated_at,created_by),variants:product_variants(*),images:product_images(*)",
    )
    .eq("is_active", true)
    .order("created_at", { ascending: false });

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

  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as unknown as Product[];
}

export async function getProductBySlug(slug: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("products")
    .select(
      "id,category_id,name,slug,description,material,base_price,size_chart_image,is_active,created_at,category:categories(id,name,slug,description,created_at,updated_at,created_by),variants:product_variants(*),images:product_images(*)",
    )
    .eq("slug", slug)
    .eq("is_active", true)
    .maybeSingle();

  if (error) throw error;
  return data as unknown as Product | null;
}
