-- Update 20: "Notify me" requests for sold-out products.
create table if not exists public.notify_requests (
  id uuid primary key default gen_random_uuid(),
  product_slug text not null,
  contact text not null,
  kind text not null default 'phone',
  created_at timestamptz not null default now(),
  unique (product_slug, contact)
);
alter table public.notify_requests enable row level security;
-- no public policies: only the server (service role) reads or writes this table. See it in Supabase > Table editor.
