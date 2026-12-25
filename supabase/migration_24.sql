-- Update 24: ad placement on every visit, and the cash on delivery charge of Rs 90.
alter table public.site_events add column if not exists placement text;
alter table public.site_events add column if not exists campaign text;
alter table public.site_events add column if not exists ad text;
update public.site_settings set value = value || jsonb_build_object('cod_fee', 90) where key = 'site';
