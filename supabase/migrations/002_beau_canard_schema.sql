create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users(id)
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.categories(id) on delete set null,
  name text not null,
  slug text not null unique,
  description text,
  material text,
  base_price numeric(12,2) not null default 0,
  size_chart_image text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

do $$ begin
  create type public.stock_status as enum ('ready', 'pre_order', 'out_of_stock');
exception
  when duplicate_object then null;
end $$;

create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  color_name text not null,
  color_hex text,
  size text not null,
  variant_price numeric(12,2),
  stock_status public.stock_status not null default 'ready',
  is_active boolean not null default true,
  unique (product_id, color_name, size)
);

create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  variant_id uuid references public.product_variants(id) on delete set null,
  image_url text not null,
  alt_text text,
  is_primary boolean not null default false,
  sort_order integer not null default 0
);

create table if not exists public.inquiries (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  variant_id uuid references public.product_variants(id) on delete set null,
  interaction_type text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  role text
);

alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_variants enable row level security;
alter table public.product_images enable row level security;
alter table public.inquiries enable row level security;
alter table public.profiles enable row level security;

do $$ begin
  create policy "Public active categories" on public.categories for select using (true);
exception when duplicate_object then null; end $$;
do $$ begin
  create policy "Public active products" on public.products for select using (is_active = true);
exception when duplicate_object then null; end $$;
do $$ begin
  create policy "Public active variants" on public.product_variants for select using (is_active = true);
exception when duplicate_object then null; end $$;
do $$ begin
  create policy "Public product images" on public.product_images for select using (true);
exception when duplicate_object then null; end $$;
do $$ begin
  create policy "Public create inquiries" on public.inquiries for insert with check (true);
exception when duplicate_object then null; end $$;
do $$ begin
  create policy "Admins manage categories" on public.categories for all using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')) with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));
exception when duplicate_object then null; end $$;
do $$ begin
  create policy "Admins manage products" on public.products for all using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')) with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));
exception when duplicate_object then null; end $$;
do $$ begin
  create policy "Admins manage variants" on public.product_variants for all using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')) with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));
exception when duplicate_object then null; end $$;
do $$ begin
  create policy "Admins manage images" on public.product_images for all using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')) with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));
exception when duplicate_object then null; end $$;
do $$ begin
  create policy "Admins read inquiries" on public.inquiries for select using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));
exception when duplicate_object then null; end $$;
do $$ begin
  create policy "Users read own profile" on public.profiles for select using (id = auth.uid());
exception when duplicate_object then null; end $$;
do $$ begin
  create policy "Admins manage profiles" on public.profiles for all using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')) with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));
exception when duplicate_object then null; end $$;

insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do update set public = true;
