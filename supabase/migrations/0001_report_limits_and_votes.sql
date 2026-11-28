-- SpideyTracker — server-authoritative report lifetimes + community trust primitives.
--
-- STATUS: NOT YET APPLIED to the hosted project.
-- This migration is additive only. It creates two new tables, one function and one
-- trigger. It does not alter or drop any existing table, column, policy or RPC, and
-- it does not touch existing rows.
--
-- Apply with:  supabase db push
-- or paste into the Supabase dashboard SQL editor.
--
-- Why this is needed: `signals.expires_at` is currently supplied by the browser, so a
-- client can mint a report that stays visible indefinitely. The product requires
-- expiration to be server-authoritative and capped per category.

-- ---------------------------------------------------------------------------
-- 1. Per-category report lifetime caps
-- ---------------------------------------------------------------------------
create table if not exists public.report_category_limits (
  category text primary key,
  default_duration_minutes integer not null check (default_duration_minutes > 0),
  max_duration_minutes integer not null check (max_duration_minutes > 0)
);

insert into public.report_category_limits (category, default_duration_minutes, max_duration_minutes) values
  ('POLICE_CHECKPOINT',  30,  30),
  ('TRAFFIC_CONGESTION', 60,  120),
  ('ROAD_ACCIDENT',      60,  180),
  ('ROAD_CLOSURE',       120, 360),
  ('ROAD_HAZARD',        120, 360),
  ('WATERLOGGING',       120, 360),
  ('PUBLIC_EVENT',       120, 360),
  ('OTHER',              60,  120)
on conflict (category) do update
  set default_duration_minutes = excluded.default_duration_minutes,
      max_duration_minutes     = excluded.max_duration_minutes;

alter table public.report_category_limits enable row level security;

drop policy if exists "Anyone can read category limits" on public.report_category_limits;
create policy "Anyone can read category limits"
  on public.report_category_limits for select to anon, authenticated using (true);

-- ---------------------------------------------------------------------------
-- 2. Server-authoritative created_at / expires_at, plus per-owner rate limiting
-- ---------------------------------------------------------------------------
create or replace function public.enforce_report_limits()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  cap_minutes integer;
  recent_count integer;
begin
  -- Never trust a client-supplied creation time.
  new.created_at := now();

  select max_duration_minutes into cap_minutes
  from public.report_category_limits
  where category = new.category;

  -- Unknown categories get the most conservative cap.
  if cap_minutes is null then
    cap_minutes := 30;
  end if;

  if new.expires_at is null
     or new.expires_at > now() + make_interval(mins => cap_minutes) then
    new.expires_at := now() + make_interval(mins => cap_minutes);
  end if;

  if new.expires_at <= now() then
    new.expires_at := now() + make_interval(mins => 15);
  end if;

  -- Rate limit: at most 5 reports per owner per 10 minutes.
  if new.owner_id is not null then
    select count(*) into recent_count
    from public.signals
    where owner_id = new.owner_id
      and created_at > now() - make_interval(mins => 10);

    if recent_count >= 5 then
      raise exception 'RATE_LIMIT: too many reports submitted recently, please wait a few minutes'
        using errcode = 'check_violation';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_enforce_report_limits on public.signals;
create trigger trg_enforce_report_limits
  before insert on public.signals
  for each row execute function public.enforce_report_limits();

-- ---------------------------------------------------------------------------
-- 3. Community trust: one confirm/flag vote per user per report
-- ---------------------------------------------------------------------------
create table if not exists public.report_votes (
  id uuid primary key default gen_random_uuid(),
  signal_id uuid not null references public.signals(id) on delete cascade,
  voter_id uuid not null references auth.users(id) on delete cascade,
  vote text not null check (vote in ('CONFIRM', 'FLAG')),
  created_at timestamptz not null default now(),
  unique (signal_id, voter_id)
);

create index if not exists report_votes_signal_id_idx on public.report_votes (signal_id);

alter table public.report_votes enable row level security;

drop policy if exists "Anyone can read report votes" on public.report_votes;
create policy "Anyone can read report votes"
  on public.report_votes for select to anon, authenticated using (true);

drop policy if exists "Users can cast their own vote" on public.report_votes;
create policy "Users can cast their own vote"
  on public.report_votes for insert to authenticated
  with check ((select auth.uid()) = voter_id);

drop policy if exists "Users can change their own vote" on public.report_votes;
create policy "Users can change their own vote"
  on public.report_votes for update to authenticated
  using ((select auth.uid()) = voter_id)
  with check ((select auth.uid()) = voter_id);

drop policy if exists "Users can withdraw their own vote" on public.report_votes;
create policy "Users can withdraw their own vote"
  on public.report_votes for delete to authenticated
  using ((select auth.uid()) = voter_id);
