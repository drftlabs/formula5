-- =====================================================================
-- OOMPH STORE: database schema. Run ONCE in Supabase → SQL Editor.
-- Safe to re-run: uses IF NOT EXISTS / OR REPLACE where possible.
-- =====================================================================

create extension if not exists "pgcrypto";

-- ---------- helpers ----------
create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz default now()
);

create or replace function public.is_admin() returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

-- every auth user gets a customers row (used to link orders by email)
create table if not exists public.customers (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text unique not null,
  created_at timestamptz default now()
);
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.customers(user_id, email) values (new.id, lower(new.email)) on conflict do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- content ----------
create table if not exists public.site_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz default now()
);

create table if not exists public.tags (          -- labels like "New Drop", "Bestseller"
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text unique not null,
  bg text not null default '#D7262B',
  fg text not null default '#FFFFFF',
  sort_order int not null default 0
);

create table if not exists public.colors (        -- colour options for products
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text unique not null,
  hex text not null default '#0B0B0B',
  sort_order int not null default 0
);

create table if not exists public.collections (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text unique not null,
  kanji text default '',
  image text default '',
  position text default '50% 50%',
  show_home boolean not null default true,
  active boolean not null default true,
  sort_order int not null default 0
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text unique not null,
  price int not null check (price >= 0),            -- rupees
  compare_price int,                                -- optional strike-through price
  description text default '',
  details text default '',                          -- one bullet per line
  images text[] not null default '{}',              -- first = main transparent PNG
  colors text[] not null default '{}',              -- colour slugs
  tags text[] not null default '{}',                -- tag slugs
  sizes jsonb not null default '{}'::jsonb,         -- {"6": 10, "7": 0, ...} = stock per UK size
  collection_id uuid references public.collections(id) on delete set null,
  active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz default now()
);
create index if not exists products_collection_idx on public.products(collection_id);

create table if not exists public.slides (        -- hero slider
  id uuid primary key default gen_random_uuid(),
  kicker text default '',
  title text not null default '',                   -- use | for a line break
  cta_text text default 'Shop now',
  link text default '/collections/all',
  image text default '',
  image_mobile text default '',
  position text default '50% 50%',
  active boolean not null default true,
  sort_order int not null default 0
);

create table if not exists public.blocks (        -- homepage sections: order + on/off + content
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('hero','products','banner','collections','story','image')),
  title text not null default '',                   -- admin label
  enabled boolean not null default true,
  sort_order int not null default 0,
  config jsonb not null default '{}'::jsonb
);

create table if not exists public.pages (         -- editable legal/policy page overrides
  slug text primary key,
  title text not null,
  body text not null,
  updated_at timestamptz default now()
);

-- ---------- commerce ----------
create sequence if not exists public.order_seq start 1001;

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text unique not null default ('OM-' || nextval('public.order_seq')),
  user_id uuid references auth.users(id) on delete set null,
  email text not null,
  phone text,
  name text,
  shipping_address jsonb not null default '{}'::jsonb,
  items jsonb not null default '[]'::jsonb,         -- snapshot: id,name,size,qty,price,image
  subtotal int not null default 0,
  shipping int not null default 0,
  total int not null default 0,
  status text not null default 'pending_payment'
    check (status in ('pending_payment','paid','processing','shipped','delivered','cancelled','refunded')),
  razorpay_order_id text,
  razorpay_payment_id text,
  courier text,
  tracking_number text,
  tracking_url text,
  notes text,
  paid_at timestamptz,
  shipped_at timestamptz,
  delivered_at timestamptz,
  created_at timestamptz default now()
);
create index if not exists orders_user_idx on public.orders(user_id);
create index if not exists orders_email_idx on public.orders(lower(email));
create index if not exists orders_rzp_idx on public.orders(razorpay_order_id);

create table if not exists public.wishlist (
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz default now(),
  primary key (user_id, product_id)
);

create table if not exists public.messages (      -- contact + complaint forms
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('contact','complaint')),
  name text, email text, phone text,
  order_number text, category text, subject text,
  message text not null,
  status text not null default 'new' check (status in ('new','in_progress','resolved')),
  created_at timestamptz default now()
);

-- atomic stock decrement (called by the server after payment)
create or replace function public.decrement_stock(p_id uuid, p_size text, p_qty int) returns void
language plpgsql security definer set search_path = public as $$
begin
  update public.products
     set sizes = jsonb_set(sizes, array[p_size],
         to_jsonb(greatest(coalesce((sizes->>p_size)::int, 0) - p_qty, 0)))
   where id = p_id and sizes ? p_size;
end $$;
revoke all on function public.decrement_stock(uuid, text, int) from public, anon, authenticated;

-- ---------- Row Level Security ----------
alter table public.admins        enable row level security;
alter table public.customers     enable row level security;
alter table public.site_settings enable row level security;
alter table public.tags          enable row level security;
alter table public.colors        enable row level security;
alter table public.collections   enable row level security;
alter table public.products      enable row level security;
alter table public.slides        enable row level security;
alter table public.blocks        enable row level security;
alter table public.pages         enable row level security;
alter table public.orders        enable row level security;
alter table public.wishlist      enable row level security;
alter table public.messages      enable row level security;

-- public (storefront) can read content
drop policy if exists "public read settings"    on public.site_settings; create policy "public read settings"    on public.site_settings for select using (true);
drop policy if exists "public read tags"        on public.tags;          create policy "public read tags"        on public.tags          for select using (true);
drop policy if exists "public read colors"      on public.colors;        create policy "public read colors"      on public.colors        for select using (true);
drop policy if exists "public read collections" on public.collections;   create policy "public read collections" on public.collections   for select using (active);
drop policy if exists "public read products"    on public.products;      create policy "public read products"    on public.products      for select using (active);
drop policy if exists "public read slides"      on public.slides;        create policy "public read slides"      on public.slides        for select using (active);
drop policy if exists "public read blocks"      on public.blocks;        create policy "public read blocks"      on public.blocks        for select using (enabled);
drop policy if exists "public read pages"       on public.pages;         create policy "public read pages"       on public.pages         for select using (true);

-- admins can do everything on content (the admin panel also checks this server-side)
do $$ declare t text; begin
  foreach t in array array['site_settings','tags','colors','collections','products','slides','blocks','pages','orders','messages','customers'] loop
    execute format('drop policy if exists "admin all %1$s" on public.%1$s', t);
    execute format('create policy "admin all %1$s" on public.%1$s for all using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
end $$;

-- a user can see their own admin row (needed for the admin check) and own data
drop policy if exists "self admin row" on public.admins;
create policy "self admin row" on public.admins for select using (user_id = auth.uid());
drop policy if exists "own customer row" on public.customers;
create policy "own customer row" on public.customers for select using (user_id = auth.uid());
drop policy if exists "own orders" on public.orders;
create policy "own orders" on public.orders for select using (user_id = auth.uid());
drop policy if exists "own wishlist" on public.wishlist;
create policy "own wishlist" on public.wishlist for all using (user_id = auth.uid()) with check (user_id = auth.uid());
-- NOTE: orders and messages are only ever written by the server (service role key), never by the browser.

-- ---------- Storage (product / banner images) ----------
insert into storage.buckets (id, name, public) values ('media', 'media', true) on conflict (id) do nothing;
drop policy if exists "media public read" on storage.objects;
create policy "media public read" on storage.objects for select using (bucket_id = 'media');
drop policy if exists "media admin write" on storage.objects;
create policy "media admin write" on storage.objects for insert with check (bucket_id = 'media' and public.is_admin());
drop policy if exists "media admin update" on storage.objects;
create policy "media admin update" on storage.objects for update using (bucket_id = 'media' and public.is_admin());
drop policy if exists "media admin delete" on storage.objects;
create policy "media admin delete" on storage.objects for delete using (bucket_id = 'media' and public.is_admin());

-- ================= migration 2 (also in migration_2.sql) =================

-- ---- products: more fields ----
alter table public.products
  add column if not exists sku text,
  add column if not exists barcode text,
  add column if not exists vendor text default 'OOMPH',
  add column if not exists product_type text default '',
  add column if not exists cost_price int,
  add column if not exists weight_g int,
  add column if not exists seo_title text default '',
  add column if not exists seo_description text default '',
  add column if not exists long_description text default '',   -- story section; supports ![alt](image-url)
  add column if not exists low_stock int not null default 3,
  add column if not exists featured boolean not null default false,
  add column if not exists collection_ids uuid[] not null default '{}';  -- a product can sit in many collections
create index if not exists products_collection_ids_idx on public.products using gin (collection_ids);
update public.products set collection_ids = array[collection_id] where collection_id is not null and collection_ids = '{}';

-- ---- orders: COD + discounts ----
alter table public.orders
  add column if not exists payment_method text not null default 'online',   -- 'online' | 'cod'
  add column if not exists amount_paid int not null default 0,              -- collected online
  add column if not exists amount_due int not null default 0,               -- cash to collect on delivery (COD)
  add column if not exists discount int not null default 0,
  add column if not exists discount_code text;

-- ---- discount codes ----
create table if not exists public.discounts (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  type text not null default 'percent' check (type in ('percent','flat')),
  value int not null default 10,
  min_order int not null default 0,
  max_uses int,                       -- empty = unlimited
  used int not null default 0,
  expires_at timestamptz,
  active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz default now()
);
alter table public.discounts enable row level security;   -- server (service role) only

-- admin policy on the new table
drop policy if exists "admin all discounts" on public.discounts;
create policy "admin all discounts" on public.discounts for all using (public.is_admin()) with check (public.is_admin());

-- bump a discount's use counter (called by the server after payment)
create or replace function public.use_discount(p_code text) returns void
language sql security definer set search_path = public as $$
  update public.discounts set used = used + 1 where code = upper(p_code);
$$;
revoke all on function public.use_discount(text) from public, anon, authenticated;

-- welcome code to try out (delete or edit in Admin -> Discount codes)
insert into public.discounts (code, type, value, min_order) values ('WELCOME10','percent',10,0) on conflict (code) do nothing;

-- migration 3
alter table public.products add column if not exists extra_images text[] not null default '{}';
-- Migration 4: free shipping above Rs 1,499 and delivery in 3-4 working days. Safe to run more than once.
insert into public.site_settings(key,value) values
 ('free_shipping_min','1499'::jsonb),
 ('delivery_days','"3–4 business days"'::jsonb),
 ('ticker','["Free shipping above ₹1,499", "Drop 01 is live", "Make your mark", "街 Street series 001"]'::jsonb)
on conflict (key) do update set value=excluded.value, updated_at=now();

-- Migration 5: "Large image" homepage block (placed right after the products row). Safe to run more than once.
alter table public.blocks drop constraint if exists blocks_type_check;
alter table public.blocks add constraint blocks_type_check check (type in ('hero','products','banner','collections','story','image'));
insert into public.blocks(type, title, enabled, sort_order, config)
select 'image','Large image',true,25,'{"image":"","image_mobile":"","fit":"contain","caption":"","link":"","alt":""}'::jsonb
where not exists (select 1 from public.blocks where type='image');

-- Migration 2: Shopify-style catalogue, COD, discount codes.
-- Safe to run more than once. Run it in Supabase -> SQL Editor.

-- ---- products: more fields ----
alter table public.products
  add column if not exists sku text,
  add column if not exists barcode text,
  add column if not exists vendor text default 'OOMPH',
  add column if not exists product_type text default '',
  add column if not exists cost_price int,
  add column if not exists weight_g int,
  add column if not exists seo_title text default '',
  add column if not exists seo_description text default '',
  add column if not exists long_description text default '',   -- story section; supports ![alt](image-url)
  add column if not exists low_stock int not null default 3,
  add column if not exists featured boolean not null default false,
  add column if not exists collection_ids uuid[] not null default '{}';  -- a product can sit in many collections
create index if not exists products_collection_ids_idx on public.products using gin (collection_ids);
update public.products set collection_ids = array[collection_id] where collection_id is not null and collection_ids = '{}';

-- ---- orders: COD + discounts ----
alter table public.orders
  add column if not exists payment_method text not null default 'online',   -- 'online' | 'cod'
  add column if not exists amount_paid int not null default 0,              -- collected online
  add column if not exists amount_due int not null default 0,               -- cash to collect on delivery (COD)
  add column if not exists discount int not null default 0,
  add column if not exists discount_code text;

-- ---- discount codes ----
create table if not exists public.discounts (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  type text not null default 'percent' check (type in ('percent','flat')),
  value int not null default 10,
  min_order int not null default 0,
  max_uses int,                       -- empty = unlimited
  used int not null default 0,
  expires_at timestamptz,
  active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz default now()
);
alter table public.discounts enable row level security;   -- server (service role) only

-- admin policy on the new table
drop policy if exists "admin all discounts" on public.discounts;
create policy "admin all discounts" on public.discounts for all using (public.is_admin()) with check (public.is_admin());

-- bump a discount's use counter (called by the server after payment)
create or replace function public.use_discount(p_code text) returns void
language sql security definer set search_path = public as $$
  update public.discounts set used = used + 1 where code = upper(p_code);
$$;
revoke all on function public.use_discount(text) from public, anon, authenticated;

-- welcome code to try out (delete or edit in Admin -> Discount codes)
insert into public.discounts (code, type, value, min_order) values ('WELCOME10','percent',10,0) on conflict (code) do nothing;

-- Migration 3: separate "extra photos" block on product pages. Safe to run more than once.
alter table public.products add column if not exists extra_images text[] not null default '{}';

-- Migration 4: free shipping above Rs 1,499 and delivery in 3-4 working days. Safe to run more than once.
insert into public.site_settings(key,value) values
 ('free_shipping_min','1499'::jsonb),
 ('delivery_days','"3–4 business days"'::jsonb),
 ('ticker','["Free shipping above ₹1,499", "Drop 01 is live", "Make your mark", "街 Street series 001"]'::jsonb)
on conflict (key) do update set value=excluded.value, updated_at=now();

-- Migration 5: "Large image" homepage block (placed right after the products row). Safe to run more than once.
alter table public.blocks drop constraint if exists blocks_type_check;
alter table public.blocks add constraint blocks_type_check check (type in ('hero','products','banner','collections','story','image'));
insert into public.blocks(type, title, enabled, sort_order, config)
select 'image','Large image',true,25,'{"image":"","image_mobile":"","fit":"contain","caption":"","link":"","alt":""}'::jsonb
where not exists (select 1 from public.blocks where type='image');

-- Migration 7: admin overhaul (traffic analytics, abandoned carts, order cancellation, team users & roles).
-- Safe to run more than once. Run in Supabase -> SQL Editor.

-- 1) Website traffic events (page views, add-to-cart, checkout). No IP addresses are stored, only city/region.
create table if not exists public.site_events (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  sid text, vid text,
  type text not null,                       -- view | cart | checkout
  path text, ref text, source text,
  city text, region text, country text, device text,
  duration int not null default 0           -- seconds spent on the page
);
create index if not exists site_events_created_idx on public.site_events(created_at desc);
create index if not exists site_events_sid_idx on public.site_events(sid);
alter table public.site_events enable row level security;      -- only the server (service role) reads/writes

-- 2) Checkouts in progress (for abandoned-cart follow-up)
create table if not exists public.checkouts (
  sid text primary key,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  email text, name text, phone text,
  city text, state text, pin text,
  items jsonb not null default '[]'::jsonb,
  total int not null default 0,
  reminded_at timestamptz,
  reminder_count int not null default 0
);
create index if not exists checkouts_updated_idx on public.checkouts(updated_at desc);
alter table public.checkouts enable row level security;

-- 3) Order cancellation details
alter table public.orders add column if not exists cancelled_at timestamptz;
alter table public.orders add column if not exists cancel_reason text;

-- put stock back when an order is cancelled
create or replace function public.increment_stock(p_id uuid, p_size text, p_qty int) returns void
language plpgsql security definer set search_path = public as $$
begin
  update public.products
     set sizes = jsonb_set(sizes, array[p_size], to_jsonb(coalesce((sizes->>p_size)::int, 0) + p_qty))
   where id = p_id and sizes ? p_size;
end $$;
revoke all on function public.increment_stock(uuid, text, int) from public, anon, authenticated;

-- 4) Team: staff users (sign in with a User ID + password) and roles (which admin tabs they can open)
create table if not exists public.admin_roles (
  id uuid primary key default gen_random_uuid(),
  name text unique not null,
  permissions text[] not null default '{}',
  created_at timestamptz default now()
);
alter table public.admin_roles enable row level security;

alter table public.admins add column if not exists username text unique;
alter table public.admins add column if not exists display_name text;
alter table public.admins add column if not exists role_id uuid;
alter table public.admins add column if not exists permissions text[] not null default '{}';
alter table public.admins add column if not exists is_owner boolean not null default false;
alter table public.admins add column if not exists active boolean not null default true;
-- everyone who is an admin today keeps full access (owner)
update public.admins set is_owner = true where username is null;

-- Migration 8: OOMPH catalogue (packs, categories, concerns, reviews, subscribers). Safe to run more than once.
-- Run in Supabase SQL Editor AFTER schema.sql and migrations 2-7, then run seed.sql.

alter table public.products
  add column if not exists packs jsonb not null default '[]'::jsonb,         -- [{n:1,price:240,mrp:299,sku:"F50001"}]
  add column if not exists category text,
  add column if not exists concerns text[] not null default '{}',
  add column if not exists tagline text default '',
  add column if not exists top_ingredients text[] not null default '{}',
  add column if not exists how_to_use text default '',
  add column if not exists ingredients_raw text default '',
  add column if not exists usp text default '',
  add column if not exists benefits text default '',
  add column if not exists captions text[] not null default '{}',
  add column if not exists accent text;
-- sizes now means stock per PACK: {"1": 50, "2": 50, "3": 50}

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null, slug text unique not null, description text default '', accent text default '#E5CC85',
  image text default '', banner text default '', banner_mobile text default '',
  active boolean not null default true, sort_order int not null default 0
);
create table if not exists public.concerns (
  id uuid primary key default gen_random_uuid(),
  name text not null, slug text unique not null, icon text default 'glow', accent text default '#E5CC85',
  image text default '', active boolean not null default true, sort_order int not null default 0
);
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  product_slug text not null, name text not null default '', rating int not null default 5 check (rating between 1 and 5),
  title text default '', body text not null default '', verified boolean not null default false,
  approved boolean not null default false, featured boolean not null default false,
  sort_order int not null default 0, created_at timestamptz default now()
);
create index if not exists reviews_product_idx on public.reviews(product_slug);
create table if not exists public.subscribers (
  id uuid primary key default gen_random_uuid(), email text unique not null, created_at timestamptz default now()
);

alter table public.slides
  add column if not exists subtext text default '', add column if not exists cta2_text text default '',
  add column if not exists cta2_link text default '', add column if not exists accent text, add column if not exists art text;

alter table public.blocks drop constraint if exists blocks_type_check;
alter table public.blocks add constraint blocks_type_check check (type in
  ('hero','products','banner','collections','story','image','categories','concerns','routine','editorial','promos','why','testimonials','newsletter'));

alter table public.orders alter column order_number set default ('OM-' || nextval('public.order_seq'));

do $$ declare t text; begin
  foreach t in array array['categories','concerns','reviews','subscribers'] loop
    execute format('alter table public.%1$s enable row level security', t);
    execute format('drop policy if exists "admin all %1$s" on public.%1$s', t);
    execute format('create policy "admin all %1$s" on public.%1$s for all using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
end $$;
drop policy if exists "public read categories" on public.categories; create policy "public read categories" on public.categories for select using (active);
drop policy if exists "public read concerns" on public.concerns;     create policy "public read concerns" on public.concerns for select using (active);
drop policy if exists "public read reviews" on public.reviews;       create policy "public read reviews" on public.reviews for select using (approved);

-- Migration 9: WhatsApp order confirmation codes. Safe to run more than once.
create table if not exists public.wa_otps (
  phone text primary key,
  code_hash text,
  expires_at timestamptz,
  attempts int not null default 0,
  sent_at timestamptz,
  verified_until timestamptz
);
alter table public.wa_otps enable row level security;   -- no policies: only the server (service role) can read or write

-- Migration 10: review date + store reply. Safe to run more than once.
alter table public.reviews add column if not exists review_date date;
alter table public.reviews add column if not exists reply text default '';
alter table public.products add column if not exists best_for text default '';

-- Migration 11 (OOMPH): new product fields. Safe to run more than once. Run after migrations 2 to 10, before seed.sql.
alter table public.products
  add column if not exists old_sku text default '',
  add column if not exists subtitle text default '',
  add column if not exists tagline text default '',
  add column if not exists ideal_customer text default '',
  add column if not exists careful text default '',
  add column if not exists for_chips text[] not null default '{}',
  add column if not exists pairs_with text default '',
  add column if not exists check_before_sale text default '',   -- private note, shown only in Admin
  add column if not exists image_alt text[] not null default '{}',
  add column if not exists net_quantity text default '',
  add column if not exists seo_title text default '',
  add column if not exists seo_description text default '',
  add column if not exists range text default '';
alter table public.concerns add column if not exists icon text default 'eyes';

-- migration_12: payment plans, idempotent orders, COD risk (staff only). Safe to run more than once.
alter table public.orders add column if not exists pay_plan text;             -- 'online' | 'p1' | 'p2' | 'full' (full = everything on delivery)
alter table public.orders add column if not exists idem_key text;             -- stops a double click from creating two orders
create unique index if not exists orders_idem_key_uq on public.orders (idem_key) where idem_key is not null;

-- Risk data lives here, NOT on orders. RLS is on and there are NO policies, so only the service role (admin) can read it.
create table if not exists public.order_risk (
  order_id   uuid primary key references public.orders(id) on delete cascade,
  flags      text[] not null default '{}',          -- rule codes that fired
  marked     boolean not null default false,        -- "Call to check" for staff
  token      int not null default 0,                -- online token the customer was asked to pay (rupees)
  refund_due boolean not null default false,        -- token paid on an order that was then cancelled
  ip_hash    text,                                  -- salted hash only, never the raw address
  created_at timestamptz not null default now()
);
alter table public.order_risk enable row level security;

create table if not exists public.risk_rules (
  id int primary key default 1 check (id = 1),
  rules jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.risk_rules enable row level security;
insert into public.risk_rules (id, rules) values (1, '{}'::jsonb) on conflict (id) do nothing;

-- OOMPH starter content. Run AFTER schema.sql and migrations 2 to 11. Re-running is safe (it reloads the catalogue).
-- Stock is 0 for every pack on purpose: fill it in Admin > Products before you sell.

insert into public.site_settings(key, value) values ('site', '{"business_name": "OOMPH", "legal_name": "", "address": "", "contact_email": "", "contact_phone": "", "gst_number": "", "instagram": "", "ticker": ["Pick a pack of 3 and save 15%"], "free_shipping_min": 999, "shipping_fee": 49, "dispatch_days": "1–2 business days", "delivery_days": "3–5 business days", "refund_days": 7, "jurisdiction": "", "grievance_name": "", "cod_enabled": true, "cod_fee": 99, "online_disc_type": "none", "online_disc_value": 0, "online_disc_cap": 0, "online_ship_mode": "min", "p1_pct": 5, "p1_save": 99, "p1_free_ship": true, "p1_waive_cod": true, "p2_pct": 10, "p2_save": 200, "p2_free_ship": true, "p2_waive_cod": true, "cod_full_enabled": true, "chat_enabled": false, "whatsapp": "", "manufacturer": ""}'::jsonb) on conflict (key) do nothing;

insert into public.categories(name,slug,description,accent,sort_order) values
  ('Body','body','Skin with a bit of oomph.','#FF6A2C',0),
  ('Hair','hair','Hair that behaves.','#D6A6FF',10),
  ('Face and teeth','face','Face things.','#FFD95E',20),
  ('Beard','beard','Less scratch.','#BEDB72',30),
  ('Hands, feet, lips','feet','The far ends.','#FF9BBC',40)
on conflict (slug) do update set name=excluded.name, description=excluded.description, accent=excluded.accent, sort_order=excluded.sort_order;

insert into public.concerns(name,slug,icon,accent,sort_order) values
  ('My thighs rub','my-thighs-rub','eyes','#FF6A2C',0),
  ('My back sweats','my-back-sweats','eyes','#FF6A2C',10),
  ('My hair hates rain','my-hair-hates-rain','eyes','#FF6A2C',20),
  ('My beard scratches','my-beard-scratches','eyes','#FF6A2C',30),
  ('My heels snag the bedsheet','my-heels-snag','eyes','#FF6A2C',40),
  ('My nose shines','my-nose-shines','eyes','#FF6A2C',50),
  ('Helmet ruined my hair','helmet-ruined-my-hair','eyes','#FF6A2C',60),
  ('Chai stained my teeth','chai-stained-my-teeth','eyes','#FF6A2C',70)
on conflict (slug) do update set name=excluded.name, sort_order=excluded.sort_order;

insert into public.products(name,slug,sku,old_sku,price,compare_price,subtitle,tagline,description,benefits,for_chips,ideal_customer,how_to_use,careful,top_ingredients,ingredients_raw,net_quantity,packs,sizes,pairs_with,images,image_alt,seo_title,seo_description,check_before_sale,category,concerns,accent,tags,active,sort_order) values
  ('Back Facial','back-facial','OM-50015-01','F50015',595,665,'Back and chest mask','For the bit you can''t see.','A charcoal mask for the bits you cannot see. Lifts off oil and grime, leaves skin feeling clean.','Charcoal mask made for backs and chests
Lifts off sweat, oil and grime
Rinses off in 10 minutes',array['Sweaty backs','Gym days','Backless plans']::text[],'Sweaty, clogged-feeling backs after gym','Spread a thin layer on a damp back. Leave 10 minutes. Rinse. Twice a week.','For external use only. Avoid the eyes. Patch-test first. Can stain towels.',array['10% activated charcoal','8% aloe extract','7% sodium hyaluronate','5% panthenol','5% trehalose']::text[],'','100 g','[{"n": 1, "price": 595, "mrp": 665, "sku": "OM-50015-01"}, {"n": 2, "price": 1075, "mrp": 1330, "sku": "OM-50015-01-P2"}, {"n": 3, "price": 1515, "mrp": 1995, "sku": "OM-50015-01-P3"}]'::jsonb,'{"1":0,"2":0,"3":0}'::jsonb,'back-sweat-off',array['/products/back-facial/1.jpg','/products/back-facial/2.jpg']::text[],array['OOMPH Back Facial, back and chest mask, 100 g, on an off-white background','OOMPH Back Facial on a tangerine orange set']::text[],'Back Facial: Back and chest mask | OOMPH','A charcoal mask for the bits you cannot see. Lifts off oil and grime, leaves skin feeling clean. 100 g, ₹595.','','body','{}'::text[],'#FF6A2C','{}'::text[],true,1),
  ('Chafe Off','chafe-off','OM-50008-02','F50008',495,555,'Anti-chafe lotion','Rub less. Walk more.','A silky lotion that helps skin slide instead of rub. Dries to a soft, dry finish.','Helps skin slide instead of rub
Dries to a soft, dry finish
Skirts, shorts, gym, long walks',array['Rubbing thighs','Hot days','Runners']::text[],'Thighs that rub: skirts, shorts, gym, long walks','Smooth onto clean, dry skin before you head out. Top up when needed.','For external use only. Do not use on broken skin.',array['30% cyclopentasiloxane','25% dimethicone crosspolymer','20% vinyl dimethicone crosspolymer','15% corn starch','10% skin conditioners']::text[],'','100 ml','[{"n": 1, "price": 495, "mrp": 555, "sku": "OM-50008-02"}, {"n": 2, "price": 895, "mrp": 1110, "sku": "OM-50008-02-P2"}, {"n": 3, "price": 1265, "mrp": 1665, "sku": "OM-50008-02-P3"}]'::jsonb,'{"1":0,"2":0,"3":0}'::jsonb,'soft-heels',array['/products/chafe-off/1.jpg','/products/chafe-off/2.jpg']::text[],array['OOMPH Chafe Off, anti-chafe lotion, 100 ml, on an off-white background','OOMPH Chafe Off on a tangerine orange set']::text[],'Chafe Off: Anti-chafe lotion | OOMPH','A silky lotion that helps skin slide instead of rub. Dries to a soft, dry finish. 100 ml, ₹495.','','body',array['my-thighs-rub']::text[],'#FF6A2C','{}'::text[],true,2),
  ('Body Buff','body-buff','OM-50011-03','F50011',545,605,'Body scrub','Smooth out the rough bits.','Coffee scrub that smooths rough patches and leaves skin soft before you shave or show some leg.','Coffee scrub for arms and legs
Smooths rough, bumpy-feeling patches
Leaves skin soft before a shave or a short skirt',array['Rough arms','Bumpy legs','Pre-shave']::text[],'Rough, bumpy arms and strawberry-look legs','Massage onto wet skin for a minute. Rinse. Two or three times a week.','For external use only. Not for the face or broken skin. Do not use right after shaving.',array['15% coffee extract','10% aloe extract','8% jojoba oil','6% vitamin E','5% activated charcoal']::text[],'','100 g','[{"n": 1, "price": 545, "mrp": 605, "sku": "OM-50011-03"}, {"n": 2, "price": 985, "mrp": 1210, "sku": "OM-50011-03-P2"}, {"n": 3, "price": 1385, "mrp": 1815, "sku": "OM-50011-03-P3"}]'::jsonb,'{"1":0,"2":0,"3":0}'::jsonb,'soft-after-wax',array['/products/body-buff/1.jpg','/products/body-buff/2.jpg']::text[],array['OOMPH Body Buff, body scrub, 100 g, on an off-white background','OOMPH Body Buff on a tangerine orange set']::text[],'Body Buff: Body scrub | OOMPH','Coffee scrub that smooths rough patches and leaves skin soft before you shave or show some leg. 100 g, ₹545.','','body','{}'::text[],'#FF6A2C','{}'::text[],true,3),
  ('Happy Curls','happy-curls','OM-50012-04','F50012',475,525,'Curl and wave serum','Curls that listen.','Smooths frizz and adds shine so waves and curls look defined, not puffy.','Adds shape and shine to waves and curls
Smooths frizz
Scrunch in, no brushing',array['Wavy hair','Curly hair','Frizz']::text[],'Wavy and curly hair that frizzes','Two or three pumps through damp ends. Scrunch. Do not brush.','For external use only. Contains silicones and almond. Avoid the scalp.',array['20% cyclomethicone','15% dimethiconol','10% vitamin E','10% almond oil','8% octyl methoxycinnamate']::text[],'','100 ml','[{"n": 1, "price": 475, "mrp": 525, "sku": "OM-50012-04"}, {"n": 2, "price": 855, "mrp": 1050, "sku": "OM-50012-04-P2"}, {"n": 3, "price": 1215, "mrp": 1575, "sku": "OM-50012-04-P3"}]'::jsonb,'{"1":0,"2":0,"3":0}'::jsonb,'colour-crush-shampoo',array['/products/happy-curls/1.jpg','/products/happy-curls/2.jpg']::text[],array['OOMPH Happy Curls, curl and wave serum, 100 ml, on an off-white background','OOMPH Happy Curls on a orchid purple set']::text[],'Happy Curls: Curl and wave serum | OOMPH','Smooths frizz and adds shine so waves and curls look defined, not puffy. 100 ml, ₹475.','','hair','{}'::text[],'#D6A6FF','{}'::text[],true,4),
  ('Pore Blur','pore-blur','OM-50008-05','F50008',445,495,'Blurring face primer','Blur first. Post later.','A silky primer that blurs the look of pores and takes down shine. Wear it under makeup or alone.','Blurs the look of pores
Takes down shine
Under makeup or alone',array['Shiny T-zone','Visible pores','Makeup days']::text[],'Shiny T-zones and visible pores, with or without makeup','Press a pea-size amount over the T-zone after moisturiser.','For external use only. Avoid the eyes. Remove with a cleanser at night.',array['30% cyclopentasiloxane','25% dimethicone crosspolymer','20% vinyl dimethicone crosspolymer','15% corn starch','10% skin conditioners']::text[],'','30 ml','[{"n": 1, "price": 445, "mrp": 495, "sku": "OM-50008-05"}, {"n": 2, "price": 805, "mrp": 990, "sku": "OM-50008-05-P2"}, {"n": 3, "price": 1135, "mrp": 1485, "sku": "OM-50008-05-P3"}]'::jsonb,'{"1":0,"2":0,"3":0}'::jsonb,'t-zone-mask',array['/products/pore-blur/1.jpg','/products/pore-blur/2.jpg']::text[],array['OOMPH Pore Blur, blurring face primer, 30 ml, on an off-white background','OOMPH Pore Blur on a butter yellow set']::text[],'Pore Blur: Blurring face primer | OOMPH','A silky primer that blurs the look of pores and takes down shine. Wear it under makeup or alone. 30 ml, ₹445.','','face',array['my-nose-shines']::text[],'#FFD95E','{}'::text[],true,5),
  ('Slick Bun Oil','slick-bun-oil','OM-50018-06','F50018',435,485,'Slick bun oil','Bun on. Flyaways off.','A light argan oil that smooths flyaways and gives a wet-look shine.','Smooths flyaways and baby hairs
Wet-look shine for sleek buns
Two drops do it',array['Sleek buns','Flyaways','Festive hair']::text[],'Sleek buns, flyaways and baby hairs','Two drops on palms, smooth over a tied bun.','For external use only. Avoid the eyes.',array['8% argan oil','5% vitamin E','5% vitamin C','4% diphenyl dimethicone','3% cyclopentasiloxane']::text[],'','30 ml','[{"n": 1, "price": 435, "mrp": 485, "sku": "OM-50018-06"}, {"n": 2, "price": 785, "mrp": 970, "sku": "OM-50018-06-P2"}, {"n": 3, "price": 1105, "mrp": 1455, "sku": "OM-50018-06-P3"}]'::jsonb,'{"1":0,"2":0,"3":0}'::jsonb,'scalp-champi-oil',array['/products/slick-bun-oil/1.jpg','/products/slick-bun-oil/2.jpg']::text[],array['OOMPH Slick Bun Oil, slick bun oil, 30 ml, on an off-white background','OOMPH Slick Bun Oil on a orchid purple set']::text[],'Slick Bun Oil: Slick bun oil | OOMPH','A light argan oil that smooths flyaways and gives a wet-look shine. 30 ml, ₹435.','','hair','{}'::text[],'#D6A6FF','{}'::text[],true,6),
  ('Soft Pits','soft-pits','OM-50016-07','F50016',445,495,'Underarm softening cream','Arms up. No fuss.','A plain, rich cream that softens shaved or waxed underarms.','Rich, plain cream for dry underarms
Softens skin that is shaved or waxed often
Not a deodorant, wear yours as usual',array['Dry underarms','After shaving','Sleeveless days']::text[],'Dry, rough underarms after shaving or waxing','Apply at night on clean, dry underarms.','For external use only. Wait 24 hours after shaving or waxing. Not a deodorant.',array['10% glycerin','8% liquid paraffin','7% cetearyl alcohol','5% cetyl alcohol','5% glyceryl stearate SE']::text[],'','50 g','[{"n": 1, "price": 445, "mrp": 495, "sku": "OM-50016-07"}, {"n": 2, "price": 805, "mrp": 990, "sku": "OM-50016-07-P2"}, {"n": 3, "price": 1135, "mrp": 1485, "sku": "OM-50016-07-P3"}]'::jsonb,'{"1":0,"2":0,"3":0}'::jsonb,'soft-after-wax',array['/products/soft-pits/1.jpg','/products/soft-pits/2.jpg']::text[],array['OOMPH Soft Pits, underarm softening cream, 50 g, on an off-white background','OOMPH Soft Pits on a tangerine orange set']::text[],'Soft Pits: Underarm softening cream | OOMPH','A plain, rich cream that softens shaved or waxed underarms. 50 g, ₹445.','','body','{}'::text[],'#FF6A2C','{}'::text[],true,7),
  ('Helmet Hair Fix','helmet-hair-fix','OM-50012-08','F50012',395,435,'Post-ride smoothing serum','Ride first. Fix later.','Take off the helmet, one pump, done. Tames flat, fuzzy hair on the go.','One pump after the ride
Tames flat, fuzzy hair
Small enough for a helmet bag',array['Riders','Flat hair','Office commutes']::text[],'Two-wheeler riders','One pump on palms, run through dry hair.','For external use only. Contains almond. Wash hands before riding again.',array['20% cyclomethicone','15% dimethiconol','10% vitamin E','10% almond oil','8% octyl methoxycinnamate']::text[],'','30 ml','[{"n": 1, "price": 395, "mrp": 435, "sku": "OM-50012-08"}, {"n": 2, "price": 715, "mrp": 870, "sku": "OM-50012-08-P2"}, {"n": 3, "price": 1005, "mrp": 1305, "sku": "OM-50012-08-P3"}]'::jsonb,'{"1":0,"2":0,"3":0}'::jsonb,'frizz-off',array['/products/helmet-hair-fix/1.jpg','/products/helmet-hair-fix/2.jpg']::text[],array['OOMPH Helmet Hair Fix, post-ride smoothing serum, 30 ml, on an off-white background','OOMPH Helmet Hair Fix on a orchid purple set']::text[],'Helmet Hair Fix: Post-ride smoothing serum | OOMPH','Take off the helmet, one pump, done. Tames flat, fuzzy hair on the go. 30 ml, ₹395.','','hair',array['helmet-ruined-my-hair']::text[],'#D6A6FF','{}'::text[],true,8),
  ('Soft Beard','soft-beard','OM-50004-09','F50004',445,495,'Beard and mooch oil','Less scratch. Same attitude.','Castor, sesame and bhringraj oil in a face-friendly size. Softens a scratchy beard and adds shine.','Castor, sesame and bhringraj oils
Softens a scratchy beard and mooch
Adds shine',array['Scratchy beards','Dry skin under beard','Mooch']::text[],'Dry, itchy, scratchy beards','Three drops after a shower. Work through beard to skin.','For external use only. Avoid the eyes. Test the scent first.',array['10% caprylic/capric triglyceride','10% sesame oil','10% castor oil','8% onion extract','5% bhringraj extract']::text[],'','30 ml','[{"n": 1, "price": 445, "mrp": 495, "sku": "OM-50004-09"}, {"n": 2, "price": 805, "mrp": 990, "sku": "OM-50004-09-P2"}, {"n": 3, "price": 1135, "mrp": 1485, "sku": "OM-50004-09-P3"}]'::jsonb,'{"1":0,"2":0,"3":0}'::jsonb,'helmet-hair-fix',array['/products/soft-beard/1.jpg','/products/soft-beard/2.jpg']::text[],array['OOMPH Soft Beard, beard and mooch oil, 30 ml, on an off-white background','OOMPH Soft Beard on a matcha green set']::text[],'Soft Beard: Beard and mooch oil | OOMPH','Castor, sesame and bhringraj oil in a face-friendly size. Softens a scratchy beard and adds shine. 30 ml, ₹445.','','beard',array['my-beard-scratches']::text[],'#BEDB72','{}'::text[],true,9),
  ('Soft Heels','soft-heels','OM-50014-10','F50014',495,555,'Heel and foot cream','Heels that don''t snag.','A thick, simple cream for heels that catch on the bedsheet.','Thick cream for dry, catchy heels
Made for the night, pull on socks
Simple enough for every night',array['Dry heels','Cracked-looking heels','Bedtime']::text[],'Dry, cracked-looking heels','Apply at night on clean feet. Pull on socks.','For external use only. Not for deep or bleeding cracks. People with diabetes should ask a doctor first.',array['10% glycerin','8% liquid paraffin','7% cetearyl alcohol','5% cetyl alcohol','5% glyceryl stearate SE']::text[],'','100 g','[{"n": 1, "price": 495, "mrp": 555, "sku": "OM-50014-10"}, {"n": 2, "price": 895, "mrp": 1110, "sku": "OM-50014-10-P2"}, {"n": 3, "price": 1265, "mrp": 1665, "sku": "OM-50014-10-P3"}]'::jsonb,'{"1":0,"2":0,"3":0}'::jsonb,'soft-elbows',array['/products/soft-heels/1.jpg','/products/soft-heels/2.jpg']::text[],array['OOMPH Soft Heels, heel and foot cream, 100 g, on an off-white background','OOMPH Soft Heels on a rose pink set']::text[],'Soft Heels: Heel and foot cream | OOMPH','A thick, simple cream for heels that catch on the bedsheet. 100 g, ₹495.','','feet',array['my-heels-snag']::text[],'#FF9BBC','{}'::text[],true,10),
  ('Tattoo Shine','tattoo-shine','OM-50006-11','F50006',525,585,'Tattoo shine lotion','Old ink, fresh shine.','Cocoa butter lotion that moisturises dry inked skin so the design looks fresh again.','Cocoa butter lotion for healed tattoos
Moisturises dry inked skin
Design looks fresh again',array['Healed tattoos','Dry skin','Dull-looking ink']::text[],'Healed tattoos that look dull','Massage in daily once the tattoo has fully healed.','For external use only. Healed tattoos only. Never on new ink.',array['20% cocoa butter','15% vitamin E','10% honey extract','10% glycerin','8% geranium oil']::text[],'','100 ml','[{"n": 1, "price": 525, "mrp": 585, "sku": "OM-50006-11"}, {"n": 2, "price": 945, "mrp": 1170, "sku": "OM-50006-11-P2"}, {"n": 3, "price": 1335, "mrp": 1755, "sku": "OM-50006-11-P3"}]'::jsonb,'{"1":0,"2":0,"3":0}'::jsonb,'soft-elbows',array['/products/tattoo-shine/1.jpg','/products/tattoo-shine/2.jpg']::text[],array['OOMPH Tattoo Shine, tattoo shine lotion, 100 ml, on an off-white background','OOMPH Tattoo Shine on a tangerine orange set']::text[],'Tattoo Shine: Tattoo shine lotion | OOMPH','Cocoa butter lotion that moisturises dry inked skin so the design looks fresh again. 100 ml, ₹525.','8% geranium oil: needs a skin-safety check before sale','body','{}'::text[],'#FF6A2C','{}'::text[],true,11),
  ('T-Zone Mask','t-zone-mask','OM-50015-12','F50015',445,495,'T-zone mask','Nose, chin, forehead. Done.','A charcoal mask made for the T-zone, not the whole face.','Charcoal mask for nose, chin and forehead
Lifts oil where you get oily
Done in 10 minutes',array['Oily nose','Oily forehead','Combination skin']::text[],'Oily nose, chin and forehead','Thin layer on nose, chin and forehead. Ten minutes. Rinse.','For external use only. Avoid the eyes. Patch-test first.',array['10% activated charcoal','8% aloe extract','7% sodium hyaluronate','5% panthenol','5% trehalose']::text[],'','50 g','[{"n": 1, "price": 445, "mrp": 495, "sku": "OM-50015-12"}, {"n": 2, "price": 805, "mrp": 990, "sku": "OM-50015-12-P2"}, {"n": 3, "price": 1135, "mrp": 1485, "sku": "OM-50015-12-P3"}]'::jsonb,'{"1":0,"2":0,"3":0}'::jsonb,'pore-blur',array['/products/t-zone-mask/1.jpg','/products/t-zone-mask/2.jpg']::text[],array['OOMPH T-Zone Mask, t-zone mask, 50 g, on an off-white background','OOMPH T-Zone Mask on a butter yellow set']::text[],'T-Zone Mask: T-zone mask | OOMPH','A charcoal mask made for the T-zone, not the whole face. 50 g, ₹445.','','face','{}'::text[],'#FFD95E','{}'::text[],true,12),
  ('Back Sweat Off','back-sweat-off','OM-50020-13','F50020',465,515,'Back and chest shower gel','Your back wants a word.','A minty tea tree gel for the post-gym shower. Your back will feel properly clean.','Minty tea tree shower gel
For backs and chests after the gym
Big 200 ml pump',array['Gym days','Sweaty backs','Summer']::text[],'Sweaty backs, gym-goers','Lather on wet skin with a long brush. Rinse well.','For external use only. Avoid the eyes. Patch-test first. Not for intimate areas or children.',array['10% aloe juice','8% tea tree oil','7% peppermint oil','5% coconut oil','5% jojoba oil']::text[],'','200 ml','[{"n": 1, "price": 465, "mrp": 515, "sku": "OM-50020-13"}, {"n": 2, "price": 835, "mrp": 1030, "sku": "OM-50020-13-P2"}, {"n": 3, "price": 1185, "mrp": 1545, "sku": "OM-50020-13-P3"}]'::jsonb,'{"1":0,"2":0,"3":0}'::jsonb,'back-facial',array['/products/back-sweat-off/1.jpg','/products/back-sweat-off/2.jpg']::text[],array['OOMPH Back Sweat Off, back and chest shower gel, 200 ml, on an off-white background','OOMPH Back Sweat Off on a tangerine orange set']::text[],'Back Sweat Off: Back and chest shower gel | OOMPH','A minty tea tree gel for the post-gym shower. Your back will feel properly clean. 200 ml, ₹465.','tea tree and peppermint level: needs a skin-safety check before sale','body',array['my-back-sweats']::text[],'#FF6A2C','{}'::text[],true,13),
  ('Scalp Champi Oil','scalp-champi-oil','OM-50004-14','F50004',545,605,'Pre-wash scalp oil','Sunday, sorted.','Sesame, castor, onion and bhringraj oil for a proper Sunday champi.','Sesame, castor, onion and bhringraj oils
For a proper Sunday champi
Leave 30 to 60 minutes, then shampoo',array['Dry scalp','Sunday oiling','Long hair']::text[],'Sunday oiling, dry scalp','Massage into scalp. Leave 30 to 60 minutes. Shampoo out.','For external use only. Avoid the eyes. Patch-test first. Has an onion scent.',array['10% caprylic/capric triglyceride','10% sesame oil','10% castor oil','8% onion extract','5% bhringraj extract']::text[],'','100 ml','[{"n": 1, "price": 545, "mrp": 605, "sku": "OM-50004-14"}, {"n": 2, "price": 985, "mrp": 1210, "sku": "OM-50004-14-P2"}, {"n": 3, "price": 1385, "mrp": 1815, "sku": "OM-50004-14-P3"}]'::jsonb,'{"1":0,"2":0,"3":0}'::jsonb,'colour-crush-shampoo',array['/products/scalp-champi-oil/1.jpg','/products/scalp-champi-oil/2.jpg']::text[],array['OOMPH Scalp Champi Oil, pre-wash scalp oil, 100 ml, on an off-white background','OOMPH Scalp Champi Oil on a orchid purple set']::text[],'Scalp Champi Oil: Pre-wash scalp oil | OOMPH','Sesame, castor, onion and bhringraj oil for a proper Sunday champi. 100 ml, ₹545.','','hair','{}'::text[],'#D6A6FF','{}'::text[],true,14),
  ('Vitamin C Glow','vitamin-c-glow','OM-50002-15','F50002',525,585,'Vitamin C serum','Good lighting, bottled.','Vitamin C, vitamin E and caffeine for fresher-looking skin.','10% vitamin C with vitamin E
For fresher-looking skin
Follow with sunscreen',array['Dull-looking skin','Mornings','Layering']::text[],'Dull-looking skin','Three pumps on dry skin in the morning, then sunscreen.','For external use only. Avoid the eyes. Use sunscreen. Store away from sunlight.',array['10% vitamin C (L-ascorbic acid)','5% vitamin E','5% glycerin','3% caffeine','2% sodium hyaluronate']::text[],'','30 ml','[{"n": 1, "price": 525, "mrp": 585, "sku": "OM-50002-15"}, {"n": 2, "price": 945, "mrp": 1170, "sku": "OM-50002-15-P2"}, {"n": 3, "price": 1335, "mrp": 1755, "sku": "OM-50002-15-P3"}]'::jsonb,'{"1":0,"2":0,"3":0}'::jsonb,'pore-blur',array['/products/vitamin-c-glow/1.jpg','/products/vitamin-c-glow/2.jpg']::text[],array['OOMPH Vitamin C Glow, vitamin c serum, 30 ml, on an off-white background','OOMPH Vitamin C Glow on a butter yellow set']::text[],'Vitamin C Glow: Vitamin C serum | OOMPH','Vitamin C, vitamin E and caffeine for fresher-looking skin. 30 ml, ₹525.','needs a stability report','face','{}'::text[],'#FFD95E','{}'::text[],true,15),
  ('Charcoal Smile','charcoal-smile','OM-50017-16','F50017',395,435,'Charcoal tooth powder','Chai happens.','A minty charcoal powder that polishes away surface stains from chai, coffee and paan.','Polishes away surface stains
For chai, coffee and paan people
Twice a week, not daily',array['Chai drinkers','Coffee drinkers','Smiles']::text[],'Chai, coffee and paan stains','Wet brush, dip, brush gently for a minute. Twice a week, not daily.','No fluoride listed: keep using your normal toothpaste. Not for sensitive teeth.',array['15% activated charcoal','10% calcium carbonate','8% sorbitol','5% spearmint flavour','5% stevia']::text[],'','50 g','[{"n": 1, "price": 395, "mrp": 435, "sku": "OM-50017-16"}, {"n": 2, "price": 715, "mrp": 870, "sku": "OM-50017-16-P2"}, {"n": 3, "price": 1005, "mrp": 1305, "sku": "OM-50017-16-P3"}]'::jsonb,'{"1":0,"2":0,"3":0}'::jsonb,'t-zone-mask',array['/products/charcoal-smile/1.jpg','/products/charcoal-smile/2.jpg']::text[],array['OOMPH Charcoal Smile, charcoal tooth powder, 50 g, on an off-white background','OOMPH Charcoal Smile on a butter yellow set']::text[],'Charcoal Smile: Charcoal tooth powder | OOMPH','A minty charcoal powder that polishes away surface stains from chai, coffee and paan. 50 g, ₹395.','needs an abrasiveness test; never say whitening','face',array['chai-stained-my-teeth']::text[],'#FFD95E','{}'::text[],true,16),
  ('Frizz Off','frizz-off','OM-50012-17','F50012',475,525,'Monsoon frizz serum','Monsoon who?','A light serum for the day the weather picks a fight with your hair.','Light serum for humid days
Smooths frizz on damp or dry hair
Big 100 ml bottle',array['Monsoon','Humidity','Frizz']::text[],'Humidity, monsoon hair','Two pumps on damp or dry lengths.','For external use only. Contains almond. Avoid the scalp.',array['20% cyclomethicone','15% dimethiconol','10% vitamin E','10% almond oil','8% octyl methoxycinnamate']::text[],'','100 ml','[{"n": 1, "price": 475, "mrp": 525, "sku": "OM-50012-17"}, {"n": 2, "price": 855, "mrp": 1050, "sku": "OM-50012-17-P2"}, {"n": 3, "price": 1215, "mrp": 1575, "sku": "OM-50012-17-P3"}]'::jsonb,'{"1":0,"2":0,"3":0}'::jsonb,'happy-curls',array['/products/frizz-off/1.jpg','/products/frizz-off/2.jpg']::text[],array['OOMPH Frizz Off, monsoon frizz serum, 100 ml, on an off-white background','OOMPH Frizz Off on a orchid purple set']::text[],'Frizz Off: Monsoon frizz serum | OOMPH','A light serum for the day the weather picks a fight with your hair. 100 ml, ₹475.','','hair',array['my-hair-hates-rain']::text[],'#D6A6FF','{}'::text[],true,17),
  ('Soft Elbows','soft-elbows','OM-50009-18','F50009',445,495,'Elbow and knee cream','Elbows, meet smooth.','An overnight AHA cream that smooths thick, rough patches.','Overnight AHA cream for elbows and knees
Smooths thick, rough patches
Start with twice a week',array['Rough elbows','Rough knees','Dry patches']::text[],'Rough elbows, knees and heels','Thin layer at night, twice a week to start.','For external use only. Use sunscreen by day. Not with other acids or on broken skin.',array['10% glycolic acid','8% green tea extract','7% avocado oil','5% algae extract','5% hyaluronic acid']::text[],'','50 g','[{"n": 1, "price": 445, "mrp": 495, "sku": "OM-50009-18"}, {"n": 2, "price": 805, "mrp": 990, "sku": "OM-50009-18-P2"}, {"n": 3, "price": 1135, "mrp": 1485, "sku": "OM-50009-18-P3"}]'::jsonb,'{"1":0,"2":0,"3":0}'::jsonb,'body-buff',array['/products/soft-elbows/1.jpg','/products/soft-elbows/2.jpg']::text[],array['OOMPH Soft Elbows, elbow and knee cream, 50 g, on an off-white background','OOMPH Soft Elbows on a tangerine orange set']::text[],'Soft Elbows: Elbow and knee cream | OOMPH','An overnight AHA cream that smooths thick, rough patches. 50 g, ₹445.','10% glycolic acid: needs pH and patch-test report','body','{}'::text[],'#FF6A2C','{}'::text[],true,18),
  ('Soft After Wax','soft-after-wax','OM-50014-19','F50014',445,495,'After-wax cream','Day-after softness.','A simple cream for the day after waxing, when skin feels tight.','For the day after waxing
Moisturises tight-feeling skin
Plain and simple',array['After waxing','Tight skin','Legs and arms']::text[],'Tight, dry skin after waxing','Smooth on 24 hours after waxing, then daily.','For external use only. Not for broken or burning skin.',array['10% glycerin','8% liquid paraffin','7% cetearyl alcohol','5% cetyl alcohol','5% glyceryl stearate SE']::text[],'','50 g','[{"n": 1, "price": 445, "mrp": 495, "sku": "OM-50014-19"}, {"n": 2, "price": 805, "mrp": 990, "sku": "OM-50014-19-P2"}, {"n": 3, "price": 1135, "mrp": 1485, "sku": "OM-50014-19-P3"}]'::jsonb,'{"1":0,"2":0,"3":0}'::jsonb,'body-buff',array['/products/soft-after-wax/1.jpg','/products/soft-after-wax/2.jpg']::text[],array['OOMPH Soft After Wax, after-wax cream, 50 g, on an off-white background','OOMPH Soft After Wax on a tangerine orange set']::text[],'Soft After Wax: After-wax cream | OOMPH','A simple cream for the day after waxing, when skin feels tight. 50 g, ₹445.','','body','{}'::text[],'#FF6A2C','{}'::text[],true,19),
  ('Colour Crush Shampoo','colour-crush-shampoo','OM-50013-20','F50013',465,515,'Shampoo for coloured hair','For hair with a history.','A softening keratin shampoo for hair that has been dyed, bleached and loved.','Softening shampoo with 10% keratin
For dyed, bleached and highlighted hair
Not a purple toning shampoo',array['Coloured hair','Highlights','Bleached hair']::text[],'Coloured, highlighted and bleached hair','Wash two or three times a week in cool water.','For external use only. Avoid the eyes. Not a purple toning shampoo.',array['10% hydrolysed keratin','5% lanolin derivative','5% polyquaternium-7','5% argan oil','3% sodium benzoate']::text[],'','200 ml','[{"n": 1, "price": 465, "mrp": 515, "sku": "OM-50013-20"}, {"n": 2, "price": 835, "mrp": 1030, "sku": "OM-50013-20-P2"}, {"n": 3, "price": 1185, "mrp": 1545, "sku": "OM-50013-20-P3"}]'::jsonb,'{"1":0,"2":0,"3":0}'::jsonb,'happy-curls',array['/products/colour-crush-shampoo/1.jpg','/products/colour-crush-shampoo/2.jpg']::text[],array['OOMPH Colour Crush Shampoo, for coloured hair, 200 ml, on an off-white background','OOMPH Colour Crush Shampoo on a orchid purple set']::text[],'Colour Crush Shampoo: Shampoo for coloured hair | OOMPH','A softening keratin shampoo for hair that has been dyed, bleached and loved. 200 ml, ₹465.','3% sodium benzoate: maker must confirm it is within the limit','hair','{}'::text[],'#D6A6FF','{}'::text[],true,20)
on conflict (slug) do update set name=excluded.name, sku=excluded.sku, old_sku=excluded.old_sku, price=excluded.price, compare_price=excluded.compare_price, subtitle=excluded.subtitle, tagline=excluded.tagline, description=excluded.description, benefits=excluded.benefits, for_chips=excluded.for_chips, ideal_customer=excluded.ideal_customer, how_to_use=excluded.how_to_use, careful=excluded.careful, top_ingredients=excluded.top_ingredients, ingredients_raw=excluded.ingredients_raw, net_quantity=excluded.net_quantity, packs=excluded.packs, pairs_with=excluded.pairs_with, images=excluded.images, image_alt=excluded.image_alt, seo_title=excluded.seo_title, seo_description=excluded.seo_description, check_before_sale=excluded.check_before_sale, category=excluded.category, concerns=excluded.concerns, accent=excluded.accent, sort_order=excluded.sort_order;

-- No reviews are loaded. Reviews appear only after real customers write them and you approve them.
update public.products set range = category where range is null or range = '';

-- Demo (test) reviews can be removed in one click from Admin > Reviews.
alter table public.reviews add column if not exists demo boolean not null default false;
alter table public.reviews add column if not exists review_date date;
alter table public.reviews add column if not exists reply text default '';
