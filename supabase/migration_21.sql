-- Update 21: "New" or "Bestseller" tag on product cards (set per product in Admin > Products).
alter table public.products add column if not exists badge text not null default '';
