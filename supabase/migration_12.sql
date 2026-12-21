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
