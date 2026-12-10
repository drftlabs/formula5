-- Migration 10: the two shave kits as normal products (used by /shave-kit). Safe to run more than once.
-- Prices (₹1,999 / ₹3,499 and ₹1,499 / ₹2,499), stock and images are editable later in Admin -> Products.
-- Upload the real kit photos in Admin and put them in this order: what's in the box, the ritual line-up, the travel flat lay.
insert into public.products (name, slug, sku, price, compare_price, description, images, tags, sizes, packs, concerns, active, sort_order)
values
 ('Formula5 Premium Shave Kit', 'premium-shave-kit', 'F5KIT01', 1999, 3499, 'Safety razor, brush, 20 blades, Face Scrub, Pre-Shave Oil, Shaving Gel, After Shave Balm, travel pouch and how-to card.',
  array['/kits/premium-box.svg','/kits/premium-ritual.svg','/kits/premium-travel.svg'], '{}', '{"1": 50}'::jsonb, '[{"n":1,"price":1999,"mrp":3499,"sku":"F5KIT01"}]'::jsonb, '{}', true, 900),
 ('Formula5 Starter Shave Kit', 'starter-shave-kit', 'F5KIT02', 1499, 2499, 'Safety razor, brush, 10 blades, Shaving Gel, After Shave Balm, travel pouch and how-to card.',
  array['/kits/starter-box.svg','/kits/starter-ritual.svg','/kits/starter-travel.svg'], '{}', '{"1": 50}'::jsonb, '[{"n":1,"price":1499,"mrp":2499,"sku":"F5KIT02"}]'::jsonb, '{}', true, 901)
on conflict (slug) do nothing;
