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
