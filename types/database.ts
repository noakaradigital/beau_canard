export type StockStatus = "ready" | "preorder" | "pre_order" | "out_of_stock";

export type StoreSettings = {
  id: number;
  store_name: string;
  logo_url: string | null;
  tagline: string | null;
  hero_title: string | null;
  hero_subtitle: string | null;
  hero_image_url: string | null;
  whatsapp_number: string | null;
  whatsapp_wholesale_text: string | null;
  instagram_url: string | null;
  shopee_url: string | null;
  tiktok_url: string | null;
  address: string | null;
  timezone?: string | null;
  created_at?: string;
  updated_at?: string;
  updated_by?: string | null;
};

export type Profile = {
  id: string;
  name: string;
  username: string | null;
  created_at: string;
};

export type Category = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  created_at?: string;
  updated_at?: string;
  created_by?: string | null;
};

export type Product = {
  id: string;
  category_id: string | null;
  supplier_id?: string | null;
  name: string;
  slug: string;
  description: string | null;
  material: string | null;
  base_price: number;
  size_chart_image: string | null;
  is_featured?: boolean;
  badge_text?: string | null;
  wholesale_price?: number | null;
  wholesale_min_qty?: number | null;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
  created_by?: string | null;
  category?: Category | null;
  variants?: ProductVariant[];
  images?: ProductImage[];
};

export type ProductVariant = {
  id: string;
  product_id: string;
  color_name: string;
  color_hex: string | null;
  size: string;
  price: number | null;
  stock: number;
  stock_status: StockStatus;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
  created_by?: string | null;
};

export type Supplier = {
  id: string;
  name: string;
  phone: string | null;
  address: string | null;
  notes?: string | null;
};

export type Customer = {
  id: string;
  name: string;
  phone: string | null;
  address: string | null;
  notes?: string | null;
};

export type ProductImage = {
  id: string;
  product_id: string;
  variant_id: string | null;
  image_url: string;
  thumbnail_url?: string | null;
  is_primary: boolean;
  sort_order: number;
  created_at?: string;
  created_by?: string | null;
};

export type Inquiry = {
  id: string;
  product_id: string;
  variant_id: string | null;
  view_count: number;
  created_at?: string;
  updated_at?: string;
};
