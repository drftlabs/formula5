-- ONE-TIME CLEANUP for a database that already holds sample content. It does NOT touch admin users, customers or orders.
-- Order: schema.sql, migrations 2 to 11, then THIS file (only if the tables are not empty), then seed.sql.
delete from public.products;
delete from public.slides;
delete from public.blocks;
delete from public.collections;
delete from public.tags;
delete from public.colors;
delete from public.site_settings where key = 'site';
delete from public.categories;
delete from public.concerns;
delete from public.reviews;
