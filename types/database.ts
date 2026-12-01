export type StockStatus = "ready" | "preorder" | "out_of_stock";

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
  updated_at: string;
  created_by: string | null;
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
  stock_status: StockStatus;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  created_by: string | null;
};

export type ProductImage = {
  id: string;
  product_id: string;
  variant_id: string | null;
  image_url: string;
  is_primary: boolean;
  sort_order: number;
  created_at: string;
  created_by: string | null;
};

export type Inquiry = {
  id: string;
  product_id: string;
  variant_id: string | null;
  view_count: number;
  created_at: string;
  updated_at: string;
};
