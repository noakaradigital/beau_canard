export type StockStatus = "ready" | "pre_order" | "out_of_stock";

export type Profile = {
  id: string;
  email: string | null;
  full_name: string | null;
  role: string | null;
};

export type Category = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  created_at: string;
  updated_at: string;
  created_by: string | null;
};

export type Product = {
  id: string;
  category_id: string | null;
  name: string;
  slug: string;
  description: string | null;
  material: string | null;
  base_price: number;
  size_chart_image: string | null;
  is_active: boolean;
  created_at: string;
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
  variant_price: number | null;
  stock_status: StockStatus;
  is_active: boolean;
};

export type ProductImage = {
  id: string;
  product_id: string;
  variant_id: string | null;
  image_url: string;
  alt_text: string | null;
  is_primary: boolean;
  sort_order: number;
};

export type Inquiry = {
  id: string;
  product_id: string;
  variant_id: string | null;
  interaction_type: string;
  created_at: string;
};
