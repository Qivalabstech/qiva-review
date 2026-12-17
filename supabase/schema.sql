-- QivaReview database schema. Run once in Supabase: SQL Editor > New query > paste > Run.

create extension if not exists pgcrypto;

create table if not exists public.businesses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  slug text not null unique check (slug ~ '^[a-z0-9-]{3,60}$'),
  type text not null default 'Restaurant',
  google_review_url text not null check (google_review_url like 'https://%'),
  tables int not null default 6 check (tables between 0 and 100),
  manager_whatsapp text,
  plan text not null default 'trial' check (plan in ('trial','active','paused')),
  trial_ends_at timestamptz not null default now() + interval '14 days',
  created_at timestamptz not null default now()
);
create index if not exists businesses_owner_idx on public.businesses(owner_id);

create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  table_no int check (table_no between 1 and 100),
  rating int not null default 0 check (rating between 0 and 5),
  tags text[] not null default '{}',
  text text not null default '' check (char_length(text) <= 2000),
  tidied boolean not null default false,
  opened_google boolean not null default false,
  private boolean not null default false,
  alert text check (alert in ('open','resolved')),
  alert_at timestamptz,
  resolved_at timestamptz,
  edit_token uuid not null default gen_random_uuid(),
  ip_hash text,
  tidy_count int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.feedback add column if not exists tidy_count int not null default 0;
alter table public.feedback add column if not exists updated_at timestamptz not null default now();
create index if not exists feedback_business_idx on public.feedback(business_id, created_at desc);
create index if not exists feedback_updated_idx on public.feedback(business_id, updated_at desc);
create index if not exists feedback_ip_idx on public.feedback(ip_hash, created_at desc);

alter table public.businesses enable row level security;
alter table public.feedback enable row level security;

-- Owners manage only their own businesses.
drop policy if exists "owner reads businesses" on public.businesses;
create policy "owner reads businesses" on public.businesses for select using (owner_id = auth.uid());
drop policy if exists "owner inserts businesses" on public.businesses;
create policy "owner inserts businesses" on public.businesses for insert with check (owner_id = auth.uid());
drop policy if exists "owner updates businesses" on public.businesses;
create policy "owner updates businesses" on public.businesses for update using (owner_id = auth.uid()) with check (owner_id = auth.uid());
drop policy if exists "owner deletes businesses" on public.businesses;
create policy "owner deletes businesses" on public.businesses for delete using (owner_id = auth.uid());

-- Owners read and resolve feedback for their businesses. Guests never touch the table
-- directly: guest writes go through the server API with the service role key.
drop policy if exists "owner reads feedback" on public.feedback;
create policy "owner reads feedback" on public.feedback for select
  using (exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = auth.uid()));
drop policy if exists "owner updates feedback" on public.feedback;
create policy "owner updates feedback" on public.feedback for update
  using (exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = auth.uid()));

-- Plan changes happen only from the server (service role), never from the browser.
create or replace function public.protect_plan() returns trigger language plpgsql as $$
begin
  -- Browser requests carry a user id; the SQL editor and service role do not, so admins can change plans there.
  if auth.uid() is not null and coalesce(auth.role(), '') <> 'service_role' then
    if tg_op = 'INSERT' then
      new.plan := 'trial';
      new.trial_ends_at := now() + interval '14 days';
    else
      new.plan := old.plan;
      new.trial_ends_at := old.trial_ends_at;
      new.owner_id := old.owner_id;
    end if;
  end if;
  return new;
end $$;
drop trigger if exists protect_plan on public.businesses;
create trigger protect_plan before insert or update on public.businesses for each row execute function public.protect_plan();

-- updated_at drives the dashboard's live polling.
create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;
drop trigger if exists touch_feedback on public.feedback;
create trigger touch_feedback before update on public.feedback for each row execute function public.touch_updated_at();

-- Column-level permissions. Logged-out visitors (anon) get nothing: guests go through the server API.
-- Owners can't read guests' edit tokens or IP hashes, and can change only these columns.
revoke all on public.businesses, public.feedback from anon;
revoke all on public.businesses, public.feedback from authenticated;
grant select, delete on public.businesses to authenticated;
grant insert (owner_id, name, slug, type, google_review_url, tables, manager_whatsapp) on public.businesses to authenticated;
grant update (name, type, google_review_url, tables, manager_whatsapp) on public.businesses to authenticated;
grant select (id, business_id, table_no, rating, tags, text, tidied, opened_google, private, alert, alert_at, resolved_at, created_at, updated_at) on public.feedback to authenticated;
grant update (alert, resolved_at) on public.feedback to authenticated;
-- The server (service role) needs full access for guest writes and plan changes.
grant usage on schema public to service_role, authenticated;
grant all on public.businesses, public.feedback to service_role;

-- The protect_plan trigger runs with the caller's rights; make sure it can't be skipped by search_path tricks.
alter function public.protect_plan() set search_path = public;
alter function public.touch_updated_at() set search_path = public;

-- ===== Admin panel (also in 002_admin.sql) =====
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
