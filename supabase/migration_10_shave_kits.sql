-- Migration 10: the two shave kits as normal products (used by /shave-kit). Safe to run more than once.
-- Prices (₹1,999 / ₹3,499 and ₹1,499 / ₹2,499), stock and images are editable later in Admin -> Products.
-- Kit photos are in /public/kits (box, ritual line-up / lifestyle, travel flat lay). Replace them in Admin -> Products any time.
insert into public.products (name, slug, sku, price, compare_price, description, images, tags, sizes, packs, concerns, active, sort_order)
values
 ('Formula5 Premium Shave Kit', 'premium-shave-kit', 'F5KIT01', 1999, 3499, 'Safety razor, brush, 20 blades, Face Scrub, Pre-Shave Oil, Shaving Gel, After Shave Balm, travel pouch and how-to card.',
  array['/kits/premium-box.webp','/kits/premium-lineup.webp','/kits/premium-travel.webp'], '{}', '{"1": 50}'::jsonb, '[{"n":1,"price":1999,"mrp":3499,"sku":"F5KIT01"}]'::jsonb, '{}', true, 900),
 ('Formula5 Starter Shave Kit', 'starter-shave-kit', 'F5KIT02', 1499, 2499, 'Safety razor, brush, 10 blades, Shaving Gel, After Shave Balm, travel pouch and how-to card.',
  array['/kits/starter-box.webp','/kits/starter-lifestyle.webp','/kits/starter-travel.webp'], '{}', '{"1": 50}'::jsonb, '[{"n":1,"price":1499,"mrp":2499,"sku":"F5KIT02"}]'::jsonb, '{}', true, 901)
on conflict (slug) do nothing;

-- If you already ran the first version of this migration (placeholder .svg images), switch those rows to the real photos:
update public.products set images = array['/kits/premium-box.webp','/kits/premium-lineup.webp','/kits/premium-travel.webp'] where slug = 'premium-shave-kit' and images[1] like '/kits/%.svg';
update public.products set images = array['/kits/starter-box.webp','/kits/starter-lifestyle.webp','/kits/starter-travel.webp'] where slug = 'starter-shave-kit' and images[1] like '/kits/%.svg';
