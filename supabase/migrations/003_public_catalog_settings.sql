alter table public.products
  add column if not exists updated_at timestamptz not null default now(),
  add column if not exists created_by uuid references auth.users(id),
  add column if not exists is_featured boolean not null default false,
  add column if not exists badge_text text,
  add column if not exists wholesale_price numeric(12,2),
  add column if not exists wholesale_min_qty integer;

alter table public.product_variants
  add column if not exists price numeric(12,2),
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now(),
  add column if not exists created_by uuid references auth.users(id);

do $$
begin
  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'product_variants'
      and column_name = 'variant_price'
  ) then
    execute 'update public.product_variants set price = variant_price where price is null';
  end if;
end $$;

alter type public.stock_status add value if not exists 'preorder';

alter table public.product_images
  add column if not exists thumbnail_url text,
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists created_by uuid references auth.users(id);

alter table public.inquiries
  add column if not exists view_count integer not null default 1,
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();

do $$
begin
  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'inquiries'
      and column_name = 'interaction_type'
  ) then
    alter table public.inquiries alter column interaction_type drop not null;
  end if;
end $$;

create table if not exists public.store_settings (
  id integer primary key default 1 check (id = 1),
  store_name text not null default 'Beau Canard',
  tagline text,
  hero_title text,
  hero_subtitle text,
  hero_image_url text,
  whatsapp_number text,
  whatsapp_wholesale_text text,
  instagram_url text,
  shopee_url text,
  tiktok_url text,
  address text
);

alter table public.store_settings enable row level security;

do $$
begin
  create policy "Public read store settings"
    on public.store_settings for select using (true);
exception when duplicate_object then null;
end $$;
