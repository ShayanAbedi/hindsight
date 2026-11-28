-- Recap store: what the server keeps about a session (docs/adr/0001-no-user-records.md).
-- No tokens, no identity, no raw transactions. Service-role access only.

create table if not exists public.recap_summaries (
  session_id text primary key,
  summary    jsonb not null,
  created_at timestamptz not null default now(),
  -- Seven days after the summary was written. Enforced on read by the app
  -- (`expires_at > now()`); the cleanup below removes expired rows.
  expires_at timestamptz not null
);

create index if not exists recap_summaries_expires_at_idx on public.recap_summaries (expires_at);

create table if not exists public.share_cards (
  -- Short public id used in /s/<id>.
  id         text primary key,
  -- One card per session; kept until the person deletes their data.
  session_id text not null unique,
  card       jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Row level security on, with no policies: anon and authenticated roles see
-- nothing. The service role bypasses RLS.
alter table public.recap_summaries enable row level security;
alter table public.share_cards enable row level security;

revoke all on table public.recap_summaries from anon, authenticated;
revoke all on table public.share_cards from anon, authenticated;

-- Cleanup of expired summaries. Run on a schedule (pg_cron below, or any cron
-- calling `select public.delete_expired_recap_summaries();`).
create or replace function public.delete_expired_recap_summaries()
returns integer
language sql
security definer
set search_path = public
as $$
  with gone as (
    delete from public.recap_summaries where expires_at <= now() returning 1
  )
  select count(*)::integer from gone;
$$;

revoke all on function public.delete_expired_recap_summaries() from public, anon, authenticated;

-- With the pg_cron extension enabled on the project:
-- select cron.schedule('delete-expired-recap-summaries', '17 * * * *',
--   $$select public.delete_expired_recap_summaries()$$);
