-- Demo (test) reviews can be removed in one click from Admin > Reviews.
alter table public.reviews add column if not exists demo boolean not null default false;
alter table public.reviews add column if not exists review_date date;
alter table public.reviews add column if not exists reply text default '';
