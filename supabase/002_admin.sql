-- QivaReview admin panel. Run once after schema.sql (safe to re-run).

alter table public.businesses add column if not exists city text check (city is null or char_length(city) <= 80);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  amount numeric(10,2) not null check (amount > 0 and amount < 10000000),
  method text not null default 'UPI' check (method in ('UPI','Bank transfer','Razorpay','Cash','Card','Other')),
  reference text check (char_length(reference) <= 120),
  note text check (char_length(note) <= 500),
  paid_on date not null default current_date,
  recorded_by text not null,
  created_at timestamptz not null default now()
);
create index if not exists payments_business_idx on public.payments(business_id, paid_on desc);

create table if not exists public.admin_audit (
  id bigserial primary key,
  at timestamptz not null default now(),
  admin_email text not null,
  action text not null,
  business_id uuid references public.businesses(id) on delete set null,
  detail jsonb not null default '{}'
);
create index if not exists admin_audit_business_idx on public.admin_audit(business_id, at desc);

-- Admin data is server-only: no browser role can read or write it.
alter table public.payments enable row level security;
alter table public.admin_audit enable row level security;
revoke all on public.payments, public.admin_audit from anon, authenticated;
grant all on public.payments, public.admin_audit to service_role;
grant usage, select on sequence public.admin_audit_id_seq to service_role;

-- Per-business activity since a date, for the admin overview.
create or replace function public.admin_business_stats(since timestamptz)
returns table (business_id uuid, scans bigint, rated bigint, avg_rating numeric, google bigint, alerts bigint, saved bigint, last_at timestamptz)
language sql stable security definer set search_path = public as $$
  select f.business_id,
         count(*),
         count(*) filter (where f.rating > 0),
         round(avg(f.rating) filter (where f.rating > 0), 1),
         count(*) filter (where f.opened_google),
         count(*) filter (where f.alert is not null),
         count(*) filter (where f.alert = 'resolved'),
         max(f.created_at)
  from public.feedback f
  where f.created_at >= since
  group by f.business_id
$$;
revoke all on function public.admin_business_stats(timestamptz) from public, anon, authenticated;
grant execute on function public.admin_business_stats(timestamptz) to service_role;
